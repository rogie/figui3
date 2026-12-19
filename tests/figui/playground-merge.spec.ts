import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { figui3Sections } from "../../playground/src/data/figui3Sections";
import { propskitSections } from "../../playground/src/data/propskitSections";
import {
  INSTALL_COMMAND,
  INSTALL_PROMPT,
} from "../../playground/src/lib/installPrompt";

test("installation prompt points agents to MIT core skills", () => {
  expect(INSTALL_COMMAND).toBe("npm i @rogieking/figui3");
  expect(INSTALL_PROMPT).toContain(
    "node_modules/@rogieking/figui3/.cursor/skills/",
  );
  for (const skill of ["figui3", "propskit"]) {
    expect(INSTALL_PROMPT).toContain(`${skill}/SKILL.md`);
  }
  expect(INSTALL_PROMPT).not.toContain("fig-lab");
});

test("core playground section ids stay unique", () => {
  const sections = [...propskitSections, ...figui3Sections];
  const sectionIds = sections.map((section) => section.id);
  expect(new Set(sectionIds).size).toBe(sectionIds.length);
  for (const section of sections) {
    const exampleIds = section.examples.map((example) => example.id);
    expect(new Set(exampleIds).size).toBe(exampleIds.length);
  }
});

async function availablePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Could not allocate a playground port"));
        return;
      }
      server.close((error) =>
        error ? reject(error) : resolve(address.port),
      );
    });
  });
}

async function waitForServer(url: string, child: ChildProcess) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error("Playground server exited early");
    }
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Timed out starting playground server");
}

test.describe.serial("core playground package split", () => {
  let child: ChildProcess;
  let url = "";

  test.beforeAll(async () => {
    const port = await availablePort();
    url = `http://127.0.0.1:${port}`;
    child = spawn(
      process.execPath,
      [
        path.resolve("playground/node_modules/vite/bin/vite.js"),
        "--host",
        "127.0.0.1",
        "--port",
        String(port),
        "--strictPort",
      ],
      { cwd: path.resolve("playground"), stdio: "ignore" },
    );
    await waitForServer(url, child);
  });

  test.afterAll(() => {
    if (child?.exitCode === null) child.kill("SIGTERM");
  });

  test("redirects the removed Lab route to PropsKit", async ({ page }) => {
    await page.goto(`${url}/propskit/lab`);
    await expect(page).toHaveURL(`${url}/propskit`);
  });

  test("popup tests expose 100 unique live cases and all placements", async ({ page }) => {
    await page.goto(`${url}/popups`);
    const links = page.locator(".popup-list a");
    await expect(links).toHaveCount(100);
    const hashes = await links.evaluateAll(nodes => nodes.map(node => node.getAttribute("href")));
    expect(new Set(hashes).size).toBe(100);
    expect(hashes).not.toContain("#tooltips-center");
    expect(hashes).not.toContain("#tooltips-center-center");
    for (const group of ["placement", "popovers", "tooltips"]) {
      expect(hashes.filter(hash => hash?.startsWith(`#${group}-`))).toHaveLength(14);
    }
    const popup = page.locator("#test-popup");
    await expect(popup).toBeVisible();
    await expect(popup.locator("fig-property")).toHaveCount(4);
    await page.getByRole("button", { name: "Next case" }).click();
    await expect(page).toHaveURL(/#examples-draggable-anchor$/);
    await expect(popup).toHaveAttribute("closedby", "none");
    await page.locator(".popup-cases input").fill("960");
    await expect(links).toHaveCount(1);
    await links.first().click();
    await expect(popup).toHaveCSS("width", "960px");
    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();
    await page.getByRole("button", { name: "Reset case" }).click();
    await expect(popup).toBeVisible();
  });

  test("popup corner examples demonstrate default alignment even for narrow tooltips", async ({ page }) => {
    await page.goto(`${url}/popups`);
    for (const group of ["placement", "popovers", "tooltips"]) {
      for (const vertical of ["top", "bottom"]) {
        for (const horizontal of ["left", "right"]) {
          await page.locator(`.popup-list a[href="#${group}-${vertical}-${horizontal}"]`).click();
          const popup = page.locator("#test-popup[open]");
          await expect(popup).toHaveAttribute("position", `${vertical} ${horizontal}`);
          expect(await popup.getAttribute("offset")).toBeNull();
          await expect(page.locator(".popup-stats")).toContainText("Offset 0 8");
          await expect.poll(() => popup.evaluate((el, [v, h]) => {
            const a = document.querySelector("#test-anchor")!.getBoundingClientRect();
            const r = el.getBoundingClientRect();
            return [
              Math.abs(Math.round(h === "left" ? r.left - a.left : a.right - r.right)),
              Math.round(v === "top" ? a.top - r.bottom : r.top - a.bottom),
            ];
          }, [vertical, horizontal])).toEqual([0, 8]);
        }
      }
    }
  });

  test("popup canvas zoom scales the anchor while preserving popup size, pan and drag", async ({ page }) => {
    await page.goto(`${url}/popups#anchors-separate-opener`);
    const popup = page.locator("#test-popup[open]");
    const anchor = page.locator("#test-anchor");
    const controls = page.getByRole("group", { name: "Canvas zoom" });
    await expect(popup).toBeVisible();
    const original = (await anchor.boundingBox())!;
    const width = (await popup.boundingBox())!.width;
    const alignment = () => popup.evaluate(el => {
      const a = document.querySelector("#test-anchor")!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return [Math.abs(r.left - a.left), Math.round(r.top - a.bottom), r.width];
    });
    for (let i = 0; i < 3; i++) await controls.getByLabel("Zoom in").click();
    await expect(controls).toContainText("200%");
    const scaled = (await anchor.boundingBox())!;
    expect(scaled.width).toBe(original.width * 2);
    expect(scaled.x + scaled.width / 2).toBeCloseTo(original.x + original.width / 2, 0);
    await expect.poll(alignment).toEqual([0, 8, width]);
    await page.mouse.move(440, 250);
    await page.mouse.wheel(45, 80);
    await expect.poll(async () => (await anchor.boundingBox())!.y).toBe(scaled.y - 80);
    const panned = (await anchor.boundingBox())!;
    await page.mouse.move(panned.x + 20, panned.y + 15);
    await page.mouse.down();
    await page.mouse.move(panned.x + 80, panned.y + 45, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => (await anchor.boundingBox())!.x).toBe(panned.x + 60);
    await expect.poll(alignment).toEqual([0, 8, width]);
    await expect(page.locator(".popup-stats strong")).toHaveText("CSS anchor");
    await controls.getByLabel("Reset zoom to 100%").click();
    await expect(controls).toContainText("100%");
    await expect.poll(alignment).toEqual([0, 8, width]);
  });

  test("popup size and alignment recover after 400% zoom on a narrow canvas", async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 680 });
    await page.goto(`${url}/popups#anchors-element-reference`);
    const popup = page.locator("#test-popup[open]");
    await expect(popup).toBeVisible();
    const geometry = () => popup.evaluate(el => {
      const r = el.getBoundingClientRect();
      const a = document.querySelector("#test-anchor")!.getBoundingClientRect();
      return [r.width, r.height, r.left - a.right, r.top + r.height / 2 - a.top - a.height / 2].map(Math.round);
    });
    await expect.poll(async () => (await geometry()).slice(2)).toEqual([12, 0]);
    const original = await geometry();
    const canvas = page.locator(".popup-scroll");
    for (let i = 0; i < 5; i++) await canvas.press("=");
    await expect(page.locator(".popup-zoom")).toContainText("400%");
    await expect.poll(async () => (await geometry()).slice(0, 2)).toEqual(original.slice(0, 2));
    await canvas.press("0");
    await expect.poll(geometry).toEqual(original);
  });

  test("modified wheel zooms around the pointer and keeps dismissed popups closed", async ({ page }) => {
    await page.goto(`${url}/popups#anchors-flush-alignment`);
    const anchor = page.locator("#test-anchor");
    const popup = page.locator("#test-popup");
    await expect(popup).toBeVisible();
    const before = (await anchor.boundingBox())!;
    const x = before.x + 100;
    await page.mouse.move(x, before.y + 10);
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -100);
    await page.keyboard.up("Control");
    await expect.poll(async () => (await anchor.boundingBox())!.width).toBeGreaterThan(before.width);
    const after = (await anchor.boundingBox())!;
    expect(Math.abs(after.x - (x + (before.x - x) * after.width / before.width))).toBeLessThan(1);
    await expect.poll(() => popup.evaluate(el => Math.abs(el.getBoundingClientRect().top -
      document.querySelector("#test-anchor")!.getBoundingClientRect().bottom))).toBeLessThan(1);
    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();
    await page.getByLabel("Zoom out").click();
    await page.locator(".popup-scroll").press("0");
    await expect(page.locator(".popup-zoom")).toContainText("100%");
    await expect(popup).toBeHidden();
  });

  test("bottom-left popover paints against the right edge and points at the moving anchor", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${url}/popups#popovers-bottom-left`);
    const popup = page.locator("#test-popup[open]");
    await expect(popup).toHaveAttribute("data-beak-side", "top");
    await page.addStyleTag({ content: `
      #test-popup { background: red !important; }
      #test-popup::after { background: lime !important; }
    ` });
    const anchor = page.locator("#test-anchor");
    const start = (await anchor.boundingBox())!;
    const width = (await popup.boundingBox())!.width;
    await page.mouse.move(440, 300);
    let pan = 0;
    for (const dx of [-286, -110, 60, 336]) {
      await page.mouse.wheel(dx, 0);
      pan -= dx;
      await expect.poll(async () => (await anchor.boundingBox())!.x).toBe(start.x + pan);
      const left = Math.min(start.x + pan, 1280 - 8 - width);
      await expect.poll(async () => (await popup.boundingBox())!.x).toBe(left);
      // Chromium can report correct layout rectangles while painting the
      // popup with a stale scroll translation. Check the rendered pixels.
      const shot = await page.screenshot({ clip: {
        x: left, y: Math.round(start.y + start.height), width, height: 32,
      } });
      const pixels = await page.evaluate(async base64 => {
        const image = new Image();
        image.src = "data:image/png;base64," + base64;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        const data = ctx.getImageData(0, 0, image.width, image.height).data;
        const tip: number[] = [];
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] === 0 && data[i + 1] === 255 && data[i + 2] === 0) {
            tip.push((i / 4) % image.width);
          }
        }
        return {
          edge: Array.from(ctx.getImageData(3, 24, 1, 1).data),
          center: (Math.min(...tip) + Math.max(...tip) + 1) / 2,
        };
      }, shot.toString("base64"));
      expect(pixels.edge).toEqual([255, 0, 0, 255]);
      expect(Math.abs(left + pixels.center - (start.x + pan + start.width / 2))).toBeLessThan(1);
    }
  });

  test("bottom tooltip stays painted when the trigger leaves the canvas after a flip", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${url}/popups#tooltips-bottom`);
    const popup = page.locator("#test-popup[open]");
    await expect(popup).toHaveAttribute("data-beak-side", "top");
    const original = await popup.evaluateHandle(el => [el, el.firstElementChild]);
    await page.addStyleTag({ content: "#test-popup { background: red !important; }" });
    await page.mouse.move(530, 310);
    await page.mouse.wheel(0, -309);
    await expect(popup).toHaveAttribute("data-beak-side", "bottom");
    await page.mouse.wheel(0, -32);
    await expect(popup).toHaveAttribute("data-anchor-clipped", "");
    // Native anchor visibility can suppress paint without changing computed
    // visibility, opacity, or the bounding rectangle.
    const clip = (await popup.boundingBox())!;
    const shot = await page.screenshot({ clip });
    const painted = await page.evaluate(async base64 => {
      const image = new Image();
      image.src = "data:image/png;base64," + base64;
      await image.decode();
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return Array.from(ctx.getImageData(5, 20, 1, 1).data);
    }, shot.toString("base64"));
    expect(painted).toEqual([255, 0, 0, 255]);
    await page.mouse.wheel(0, 341);
    await expect(popup).toHaveAttribute("data-beak-side", "top");
    await expect(popup).not.toHaveAttribute("data-anchor-clipped");
    expect(await popup.evaluate((el, nodes) =>
      el === nodes[0] && el.firstElementChild === nodes[1], original)).toBe(true);
    await original.dispose();
  });

  for (const example of [
    "tooltips-top-left", "tooltips-top-center", "tooltips-without-pointer",
    "tooltips-right", "appearance-brand-tooltip", "interaction-escape-only",
  ]) {
    test(`popup stays onscreen through a fast pan past the canvas edge (${example})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`${url}/popups#${example}`);
      const popup = page.locator("#test-popup[open]");
      const anchored = () => popup.evaluate(el => el.style.top.includes("anchor("));
      await expect.poll(anchored).toBe(true);
      const original = await popup.evaluateHandle(el => [el, el.firstChild]);
      const samples = await popup.evaluate(async el => {
        const canvas = document.querySelector(".popup-scroll")!;
        const anchor = document.querySelector("#test-anchor")!;
        const start = canvas.scrollTop;
        const distance = anchor.getBoundingClientRect().top + 32;
        const frames = [];
        // The trigger leaves the canvas one frame before crossing the viewport.
        // Waiting for settled geometry here would miss the disappearing frame.
        for (let i = 1; i <= 5; i++) {
          canvas.scrollTop = start + distance * i / 5;
          await new Promise(resolve => requestAnimationFrame(resolve));
          frames.push(el.getBoundingClientRect().bottom);
        }
        return { frames, start, triggerBottom: anchor.getBoundingClientRect().bottom };
      });
      expect(samples.triggerBottom).toBeLessThan(0);
      expect(Math.min(...samples.frames)).toBeGreaterThan(0);
      await expect(popup).toHaveAttribute("data-anchor-clipped", "");
      await expect.poll(anchored).toBe(false);
      await page.locator(".popup-scroll").evaluate((el, top) => el.scrollTop = top, samples.start);
      await expect.poll(anchored).toBe(true);
      await expect(popup).not.toHaveAttribute("data-anchor-clipped");
      expect(await popup.evaluate((el, nodes) =>
        el === nodes[0] && el.firstChild === nodes[1], original)).toBe(true);
      await original.dispose();
    });
  }

  test("bottom-center popover loses only its beak when panning beyond reach", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${url}/popups#popovers-bottom-center`);
    const popup = page.locator("#test-popup[open]");
    const anchor = page.locator("#test-anchor");
    const content = () => popup.evaluate(el => getComputedStyle(el, "::after").content);
    await expect.poll(content).toBe('""');
    const start = (await anchor.boundingBox())!;
    await page.mouse.move(440, 300);
    const pan = 1280 - 12 - start.x;
    await page.mouse.wheel(-pan, 0);
    await expect.poll(content).toBe("none");
    await expect(popup).toBeVisible();
    await page.mouse.wheel(pan, 0);
    await expect.poll(content).toBe('""');
    await expect.poll(() => popup.evaluate(el => {
      const a = document.querySelector("#test-anchor")!.getBoundingClientRect();
      const tip = parseFloat(getComputedStyle(el).getPropertyValue("--fig-popup-beak-offset"));
      return Math.abs(el.getBoundingClientRect().left + tip - a.left - a.width / 2);
    })).toBeLessThan(1);
  });

  test("flush popup resumes CSS tracking after panning past the viewport edge", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${url}/popups#anchors-flush-alignment`);
    const popup = page.locator("#test-popup[open]");
    const engine = page.locator(".popup-stats strong");
    await expect(engine).toHaveText("CSS anchor");
    const alignment = () => popup.evaluate(el => {
      const a = document.querySelector("#test-anchor")!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return [Math.abs(r.left - a.left), Math.abs(r.top - a.bottom)];
    });
    await page.mouse.move(910, 480);
    for (let pass = 0; pass < 2; pass++) {
      await page.mouse.wheel(196, 168);
      await expect(engine).toHaveText("JavaScript");
      await expect(popup).toHaveCSS("top", "0px");
      // Re-enter at a different scroll offset from the one at initial open.
      await page.mouse.wheel(-140, -132);
      await expect(engine).toHaveText("CSS anchor");
      await page.mouse.wheel(-56, -36);
      await expect.poll(alignment).toEqual([0, 0]);
      await expect(engine).toHaveText("CSS anchor");
    }
  });

  test("popup test links work directly and anchors can move around the canvas", async ({ page }) => {
    await page.goto(`${url}/popups#popovers-top-center`);
    const popup = page.locator("#test-popup");
    await expect(popup).toHaveAttribute("data-beak-side", "bottom");
    await expect(popup).toHaveCSS("overflow", "visible");
    const trigger = page.locator("#test-anchor");
    const start = (await trigger.boundingBox())!;
    await page.mouse.move(start.x + 15, start.y + 12);
    await page.mouse.down();
    await page.mouse.move(start.x + 95, start.y + 42, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => (await trigger.boundingBox())!.x).toBeCloseTo(start.x + 80, 0);
    await expect(popup).toBeVisible();
    await page.getByRole("button", { name: "Center", exact: true }).click();
    await expect.poll(async () => (await trigger.boundingBox())!.x).toBeCloseTo(start.x, 0);
    await page.getByRole("button", { name: "Markup" }).click();
    await expect(page.locator(".popup-source")).toContainText('position="top center"');
    await page.setViewportSize({ width: 390, height: 780 });
    await expect.poll(() => trigger.evaluate(el => el.getBoundingClientRect().left)).toBeLessThan(390);
    await expect(page.locator(".popup-top")).toBeInViewport({ ratio: 1 });
  });

  test("the gallery and reference cover every bundled component", async ({ page }) => {
    const inventory = readFileSync("BUNDLES.md", "utf8");
    const tags = [...inventory.matchAll(/<(fig-[\w-]+)>/g)].map((match) => match[1]).sort();
    const reference = readFileSync("COMPONENTS.md", "utf8");
    const documented = [...reference.matchAll(/^### `(fig-[\w-]+)`$/gm)].map((match) => match[1]);
    expect(documented.sort()).toEqual(tags);

    await page.goto(`${url}/components`);
    const tiles = page.locator(".gallery-grid > article");
    await expect(tiles).toHaveCount(tags.length);
    expect(await tiles.evaluateAll((cards) => cards.map((card) => card.id).sort())).toEqual(tags);
    await expect.poll(() => tiles.evaluateAll((cards) => cards.filter(({ id, firstElementChild }) => {
      const Component = customElements.get(id);
      const element = firstElementChild?.querySelector(`${id}, [is="${id}"]`);
      return !Component || !(element instanceof Component);
    }).map((card) => card.id))).toEqual([]);
    await page.setViewportSize({ width: 375, height: 800 });
    expect(await page.locator("#app").evaluate((app) => app.scrollWidth <= app.clientWidth)).toBe(true);
  });

  test("gallery filters preserve edits and link to the matching playground example", async ({ page }) => {
    await page.goto(`${url}/components/`);
    const number = page.locator("#fig-input-number fig-input-number input");
    await number.fill("32");
    await page.getByRole("button", { name: "Essentials", exact: true }).click();
    await expect(number).toBeHidden();
    const search = page.locator(".gallery-tools input");
    await search.fill("number");
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(search).toHaveValue("");
    await expect(number).toHaveValue("32");
    await search.fill("input number");
    await expect(page.locator(".gallery-grid > article:visible")).toHaveCount(1);
    await page.getByRole("link", { name: "Open fig-input-number in PropsKit" }).click();
    await expect(page).toHaveURL(`${url}/propskit#number-input/default`);
  });

  test("Swatch shape updates all sizes together", async ({ page }) => {
    await page.goto(`${url}/propskit#swatch/all-sizes`);
    const shape = page.locator('.propkit-attributes-view fig-options[options="Square,Circle"]');
    await expect(shape).toHaveAttribute("value", "Square");
    await shape.getByText("Circle", { exact: true }).click();
    await expect(page.locator('.propkit-example fig-swatch[shape="circle"]')).toHaveCount(4);
    await shape.getByText("Square", { exact: true }).click();
    await expect(page.locator('.propkit-example fig-swatch[shape="square"]')).toHaveCount(4);
  });

  test("Layer shorthand exposes selection and independent visibility actions", async ({ page }) => {
    await page.goto(`${url}/propskit#layer/default`);
    const tree = page.getByRole("tree", { name: "Artwork" });
    await expect(tree).toHaveCSS("width", "240px");
    const cover = tree.getByRole("treeitem", { name: "Cover" });
    await tree.getByText("Cover", { exact: true }).hover();
    await cover.locator(':scope > [data-generated="layer-actions"]').getByRole("button", { name: "Toggle layer visibility" }).click();
    await expect(cover).toHaveAttribute("visible", "false");
    await expect(cover).toHaveAttribute("aria-selected", "true");
    await tree.getByText("Caption", { exact: true }).click();
    await expect(cover).toHaveAttribute("aria-selected", "false");
    await expect(tree.getByRole("treeitem", { name: "Caption" })).toHaveAttribute("aria-selected", "true");
  });

  test("Layer names fade without clipping hidden and locked indicators", async ({ page }) => {
    await page.goto(`${url}/propskit#layer-tree/with-icon`);
    const tree = page.getByRole("tree", { name: "Travel card layers" });
    for (const value of ["photo", "region", "base"]) {
      const row = tree.locator(`fig-layer[value="${value}"] > .fig-layer-row`);
      const label = row.locator("label");
      await expect(label).toHaveCSS("white-space", "nowrap");
      await expect(label).toHaveCSS("text-overflow", "clip");
      await expect(label).toHaveCSS("animation-name", "fig-overflow-fade-out-right");
      expect(await label.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await expect(tree.locator('[value="photo"]')).toHaveAccessibleDescription("Locked");
    await expect(tree.locator('[value="gradient"]')).toHaveAccessibleDescription("Hidden");
    const base = tree.locator('[value="base"]');
    await expect(base).toHaveAccessibleDescription("Locked, Hidden");
    const lock = base.locator('fig-icon[name="locked"]');
    await expect(lock).toHaveCSS("width", "16px");
    await expect(lock).toHaveCSS("mask-image", /url\(/);
    await expect(base.locator('fig-icon[name="hidden"]')).toBeVisible();
    await base.getByRole("button", { name: "Toggle layer locking" }).click();
    await expect(base).not.toHaveAttribute("locked");
    await expect(base.locator('fig-icon[name="unlocked"]')).toHaveCSS("mask-image", /url\(/);
    await base.getByRole("button", { name: "Toggle layer visibility" }).click();
    await expect(base).toHaveAttribute("visible", "true");
    await expect(tree.locator('[value="title"]')).toHaveAttribute("aria-selected", "true");
    await base.locator("label").click();
    await expect(base).toHaveAttribute("aria-selected", "true");
  });

  test("layer actions drag across nested playground rows without changing selection", async ({ page }) => {
    await page.goto(`${url}/propskit#layer-tree/with-icon`);
    const tree = page.getByRole("tree", { name: "Travel card layers" });
    const row = (value: string) => tree.locator(`fig-layer[value="${value}"] > .fig-layer-row`);
    for (const [action, pressed] of [
      ["locked", true],
      ["locked", false],
      ["visible", false],
      ["visible", true],
    ] as const) {
      const button = (value: string) => row(value).locator(`fig-button[data-action="${action}"]`);
      await row("cover").hover();
      const start = (await button("cover").boundingBox())!;
      const end = (await button("title").boundingBox())!;
      await page.mouse.move(start.x + 12, start.y + 12);
      await page.mouse.down();
      await page.mouse.move(end.x + 12, end.y + 12, { steps: 8 });
      await page.mouse.up();
      for (const value of ["cover", "photo", "gradient", "details", "title"]) {
        await expect(button(value)).toHaveAttribute("aria-pressed", String(pressed));
      }
      await expect(button("location")).toHaveAttribute("aria-pressed", String(action === "visible"));
      for (const value of ["cover", "title"]) {
        // The starting row should settle on release, before the mouse moves again.
        if (value === "title") await page.mouse.move(1, 1);
        await expect(row(value).locator('[data-action="locked"]')).toHaveCSS(
          "opacity", action === "locked" && pressed ? "1" : "0",
        );
        await expect(row(value).locator('[data-action="visible"]')).toHaveCSS(
          "opacity", action === "visible" && !pressed ? "1" : "0",
        );
      }
    }
    await expect(tree.locator('[aria-selected="true"]')).toHaveAttribute("value", "title");
  });

  test("a drag crosses the component boundary and skips collapsed children", async ({ page }) => {
    await page.goto(`${url}/propskit#layer-tree/with-icon`);
    const tree = page.getByRole("tree", { name: "Travel card layers" });
    const lock = (value: string) => tree.locator(`fig-layer[value="${value}"] [data-action="locked"]`).first();
    await lock("map").scrollIntoViewIfNeeded();
    const from = (await lock("map").boundingBox())!;
    const to = (await lock("save").boundingBox())!;
    await page.mouse.move(from.x + 12, from.y + 12);
    await page.mouse.down();
    await page.mouse.move(to.x + 12, to.y + 12, { steps: 4 });
    await page.mouse.up();
    for (const value of ["map", "route", "itinerary", "base", "save"]) {
      await expect(tree.locator(`fig-layer[value="${value}"]`)).toHaveJSProperty("locked", true);
    }
    await expect(tree.locator('[value="day-one"]')).toHaveJSProperty("locked", false);
    await expect(tree.locator('[value="heart"]')).toHaveJSProperty("locked", false);
    await expect(tree.locator('[value="card"]')).toHaveJSProperty("locked", false);
  });

  test("Layer tree opens from Core components and accepts first-child drops", async ({ page }) => {
    await page.goto(`${url}/propskit#layer/default`);
    await page.locator('fig-group[name="Core components"] fig-layer[data-section="layer-tree"]:not([data-example]) > .fig-layer-row label').click();
    await expect(page).toHaveURL(/#layer-tree\/default$/);
    const tree = page.getByRole("tree", { name: "Festival poster" });
    await expect(tree.locator(":scope > fig-layer")).toHaveCount(3);
    await tree.locator('[value="logo"] label').hover();
    await page.mouse.down();
    const credits = tree.locator('[value="credits"]');
    const box = (await credits.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });
    await expect(credits.locator('[value="venue"]')).toBeVisible();
    await page.mouse.up();
    await expect(credits.locator(":scope > fig-layer").first()).toHaveAttribute("value", "logo");
    await expect(page.locator(".event-view-editor")).toContainText("reorder");
  });

  test("a playground layer can move into another group and reports the reorder", async ({ page }) => {
    await page.goto(`${url}/propskit#layer-tree/with-icon`);
    const tree = page.getByRole("tree", { name: "Travel card layers" });
    const source = tree.locator('[value="title"] label');
    const destination = tree.locator('[value="cover"] > .fig-layer-row');
    await source.hover();
    await page.mouse.down();
    const box = (await destination.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });
    await expect(destination).toHaveCSS("outline-style", "solid");
    await page.mouse.up();
    await expect(tree.locator('[value="cover"] > fig-layer').first()).toHaveAttribute("value", "title");
    await expect(page.locator(".event-view-editor")).toContainText("reorder");
  });

  test("dragging the layer panel corner reveals and fades long names", async ({ page }) => {
    await page.goto(`${url}/propskit?variant=default#layer-tree/with-icon`);
    const tree = page.getByRole("tree", { name: "Travel card layers" });
    const label = tree.locator('[value="photo"] label');
    const fade = () => label.evaluate(el =>
      parseFloat(getComputedStyle(el).getPropertyValue("--fig-overflow-fade-right")),
    );
    const drag = async (dx: number) => {
      const box = (await tree.boundingBox())!;
      const x = box.x + box.width - 5;
      const y = box.y + box.height - 5;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y, { steps: 6 });
      await page.mouse.up();
    };
    await expect.poll(fade).toBeGreaterThan(0);
    await drag(220);
    await expect.poll(fade).toBe(0);
    await expect(tree).toHaveCSS("height", "300px");
    await drag(-220);
    await expect.poll(fade).toBeGreaterThan(0);
    await tree.locator('[value="itinerary"]').getByRole("button", { name: "Expand layer" }).click();
    await expect(tree).toHaveCSS("height", "300px");
    await expect(tree).toHaveCSS("overflow-y", "auto");
    expect(await tree.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    await tree.locator('[value="card"] > .fig-layer-row').getByRole("button", { name: "Collapse layer" }).click();
    await expect(tree).toHaveCSS("height", "300px");
  });

  test("Sticky utilities resizes the panel independently of the layer tree", async ({ page }) => {
    await page.goto(`${url}/propskit#layer-tree/sticky-utilities`);
    const panel = page.locator(".propkit-example .resizable-layer-panel");
    const tree = panel.getByRole("tree", { name: "Travel journal layers" });
    const eye = tree.locator('[value="paper"] [data-action="visible"]');
    await expect(panel).toHaveCSS("resize", "horizontal");
    await expect(tree).toHaveCSS("resize", "none");
    await expect(eye).toBeInViewport({ ratio: 1 });
    const box = (await panel.boundingBox())!;
    const width = (await tree.boundingBox())!.width;
    expect(width).toBeGreaterThan(box.width);
    await page.mouse.move(box.x + box.width - 5, box.y + box.height - 5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 65, box.y + box.height - 5, { steps: 6 });
    await page.mouse.up();
    expect((await panel.boundingBox())!.width).toBeLessThan(box.width);
    expect((await tree.boundingBox())!.width).toBeCloseTo(width);
    await expect(eye).toBeInViewport({ ratio: 1 });
    await panel.evaluate(el => { el.scrollLeft = 60; });
    await expect(panel).toHaveJSProperty("scrollLeft", 60);
    await expect(eye).toBeInViewport({ ratio: 1 });
  });

  test("Layer examples work in Core without enabling Extended", async ({ page }) => {
    await page.goto(`${url}/propskit#layer/with-icon`);
    const nav = page.locator('fig-group[name="Core components"] fig-layer[data-section="layer"]');
    await expect(nav.locator('[data-example="with-icon"]')).toBeVisible();
    await expect(nav.locator('[data-example="with-icon"]')).toHaveAttribute("renamable", "false");
    const navRows = await nav.locator(".fig-layer-row").evaluateAll((rows) =>
      rows.map((row) => row.getBoundingClientRect().toJSON()),
    );
    expect(navRows[1].top - navRows[0].bottom).toBeCloseTo(4);
    const preview = page.locator(".propkit-example");
    await expect(preview.locator("fig-layer-tree")).toHaveCount(0);
    await expect(preview.locator("fig-layer")).toHaveCount(1);
    await expect(preview.getByText("Cover photo")).toBeVisible();
    await expect(preview.locator('fig-icon[slot="leading"][name="image"]')).toBeVisible();

    const treeNav = page.locator('fig-group[name="Core components"] fig-layer[data-section="layer-tree"]:not([data-example])');
    await treeNav.locator(":scope > .fig-layer-row label").click();
    await treeNav.locator('[data-example="with-icon"] label').click();
    await expect(page).toHaveURL(/#layer-tree\/with-icon$/);
    await expect(preview.locator("fig-layer-tree")).toHaveRole("tree");
    await expect(preview.locator("fig-layer-tree > fig-layer")).toHaveCount(4);
    await expect(page.locator(".attributes-sidebar").getByText("Auto select", { exact: true })).toBeVisible();
    await expect(preview.locator('[part="target"]').first()).toHaveCSS("height", "28px");
    await expect(preview.locator('fig-layer[variant="component"]')).toHaveCount(2);
    for (const value of ["card", "save"]) {
      const layer = preview.locator(`fig-layer[value="${value}"]`);
      await expect(layer).toHaveAttribute("variant", "component");
      const row = layer.locator(":scope > .fig-layer-row");
      const color = await row.locator(".fig-layer-icon").evaluate((el) => getComputedStyle(el).color);
      await expect(row.locator(".fig-layer-chevron")).toHaveCSS("background-color", color);
    }
    await expect(preview.getByRole("img", { name: "Image" })).toBeVisible();
    for (const [value, name] of Object.entries({
      card: "component",
      cover: "group",
      photo: "image",
      gradient: "rectangle",
      details: "frame",
      title: "text",
      pin: "vector",
      save: "instance",
      background: "ellipse",
    })) {
      const icon = preview.locator(
        `fig-layer[value="${value}"] > .fig-layer-row > fig-icon[name="${name}"]`,
      );
      await expect(icon).toHaveAttribute("size", "small");
      await expect(icon).toHaveCSS("mask-image", /url\(/);
    }
    const pin = preview.getByText("Map pin");
    await expect(pin).toBeVisible();
    const branch = preview.locator(".fig-layer-row")
      .filter({ hasText: /Travel card|Details|Location|Map pin/ });
    for (const selector of ["label", ".fig-layer-chevron"]) {
      const offsets = await branch.locator(selector)
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().left));
      expect(offsets).toHaveLength(4);
      for (let i = 1; i < offsets.length; i++) {
        expect(offsets[i]).toBeGreaterThan(offsets[i - 1]);
      }
    }
    const location = preview.locator(".fig-layer-row").filter({ hasText: "Location" });
    await location.getByRole("button", { name: "Collapse layer" }).click();
    await expect(pin).toBeHidden();
    await expect(preview.getByText("Lake Como", { exact: true })).toBeVisible();
    await location.getByRole("button", { name: "Expand layer" }).press("Enter");
    await expect(pin).toBeVisible();
    await expect(preview.getByText("Heart")).toBeHidden();
    await preview.locator('[value="save"]').getByRole("button", { name: "Expand layer" }).click();
    await expect(preview.getByText("Heart")).toBeVisible();
    const title = preview.locator('fig-layer[value="title"]');
    await title.locator("label").dblclick();
    await title.getByRole("textbox").fill("Lake Garda");
    await title.getByRole("textbox").press("Enter");
    await expect(title.locator("label")).toHaveText("Lake Garda");
    await expect(page.locator(".event-view-editor")).toContainText("previousLabel");
    await nav.locator('[data-example="without-icon"] label').click();
    await expect(page).toHaveURL(/#layer\/without-icon$/);
    await expect(preview.locator(".fig-layer-icon")).toHaveCount(0);
    const nested = preview.getByText("Nested layer with no icon");
    await expect(nested).toBeHidden();
    await preview.getByRole("button", { name: "Expand layer" }).click();
    await expect(nested).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("includeEditorControls"))).not.toBe("true");
    expect(await page.evaluate(() => Boolean(customElements.get("fig-fill-picker")))).toBe(false);
  });

  test("ignores legacy editor preferences and keeps the theme switch", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", request => {
      if (/fig-editor|figui3-extended/.test(request.url())) requests.push(request.url());
    });
    await page.addInitScript(() => {
      localStorage.setItem("includeEditorControls", "true");
      localStorage.setItem("theme", "light");
    });
    await page.goto(`${url}/propskit#palette/default`);
    await expect(page.locator(".propkit-example fig-input-palette")).toBeVisible();
    const nav = page.getByRole("navigation");
    await expect(nav.getByRole("button", { name: "Preferences" })).toHaveCount(0);
    await expect(page.locator("#preferences-popup")).toHaveCount(0);
    await nav.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(nav.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
    expect(await page.evaluate(() => Boolean(customElements.get("fig-fill-picker")))).toBe(false);
    expect(requests).toEqual([]);
  });

  test("badge controls update the preview text, markup, and URL", async ({ page }) => {
    await page.goto(`${url}/propskit?variant=warning&outline=#badge/default`);
    const badge = page.locator("fig-badge");
    await expect(badge).toHaveText("Warning");
    await expect(badge).toHaveCSS("outline-offset", "-1px");

    const variant = page.locator(".propkit-attributes-view fig-options select");
    await variant.selectOption("Brand");
    await expect(badge).toHaveText("Brand");
    await expect(badge).toHaveAttribute("variant", "brand");
    await expect(page.locator('.cm-content[data-language="html"]')).toContainText(
      '<fig-badge variant="brand" outline>Brand</fig-badge>',
    );
    await expect(page).toHaveURL(/variant=brand/);

    const outline = page.locator(".propkit-attributes-view").getByRole("switch");
    await outline.uncheck();
    await expect(badge).toHaveAttribute("outline", "false");
    await expect(badge).toHaveCSS("outline-style", "none");
    await page.reload();
    await expect(badge).toHaveText("Brand");
    await expect(outline).not.toBeChecked();
  });

  test("number steppers start off and follow the playground toggle", async ({ page }) => {
    await page.goto(`${url}/propskit#number-input/default`);
    const toggle = page.locator(".propkit-attributes-view fig-property")
      .filter({ has: page.getByText("Steppers", { exact: true }) })
      .getByRole("switch");
    const buttons = page.locator(".propkit-example fig-input-number .fig-steppers");
    await expect(toggle).not.toBeChecked();
    await expect(buttons).toHaveCount(0);
    await toggle.check();
    await expect(buttons).toHaveCount(1);
    await toggle.uncheck();
    await expect(buttons).toHaveCount(0);
  });

  test("the mixed segmented-control example can resolve and reset selection", async ({ page }) => {
    await page.goto(`${url}/propskit#segmented-control/mixed`);
    const preview = page.getByRole("radiogroup", { name: "Alignment" });
    const left = preview.getByRole("radio", { name: "Left" });
    await expect(preview).toHaveJSProperty("mixed", true);
    await expect(left).toHaveAttribute("aria-checked", "false");
    await left.click();
    await expect(preview).toHaveJSProperty("mixed", false);
    await expect(left).toHaveAttribute("aria-checked", "true");

    const mixed = page.locator(".propkit-attributes-view fig-property")
      .filter({ has: page.getByText("Mixed", { exact: true }) })
      .getByRole("switch");
    await mixed.uncheck();
    await mixed.check();
    await expect(preview).toHaveJSProperty("mixed", true);
    await expect(left).toHaveAttribute("aria-checked", "false");
  });
});
