import { spawn, type ChildProcess } from "node:child_process";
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

  test("Layer shorthand exposes selection and independent visibility actions", async ({ page }) => {
    await page.goto(`${url}/propskit#layer/default`);
    const tree = page.getByRole("tree", { name: "Artwork" });
    await expect(tree).toHaveCSS("width", "240px");
    const cover = tree.getByRole("treeitem", { name: "Cover" });
    await cover.locator(':scope > [data-generated="layer-actions"]').getByRole("button", { name: "Toggle visibility" }).click();
    await expect(cover).toHaveAttribute("visible", "false");
    await expect(cover).toHaveAttribute("aria-selected", "true");
    await tree.getByText("Caption", { exact: true }).click();
    await expect(cover).toHaveAttribute("aria-selected", "false");
    await expect(tree.getByRole("treeitem", { name: "Caption" })).toHaveAttribute("aria-selected", "true");
  });

  test("Layer names truncate without clipping hidden and locked indicators", async ({ page }) => {
    await page.goto(`${url}/propskit#layer/with-icon`);
    const tree = page.getByRole("tree", { name: "Travel card layers" });
    for (const value of ["photo", "region", "base"]) {
      const row = tree.locator(`fig-layer[value="${value}"] > .fig-layer-row`);
      const label = row.locator("label");
      await expect(label).toHaveCSS("text-overflow", "ellipsis");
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
    await base.getByRole("button", { name: "Lock layer" }).click();
    await expect(base).not.toHaveAttribute("locked");
    await expect(base.locator('fig-icon[name="unlocked"]')).toHaveCSS("mask-image", /url\(/);
    await base.getByRole("button", { name: "Toggle visibility" }).click();
    await expect(base).toHaveAttribute("visible", "true");
    await expect(tree.locator('[value="title"]')).toHaveAttribute("aria-selected", "true");
    await base.locator("label").click();
    await expect(base).toHaveAttribute("aria-selected", "true");
  });

  test("Layer examples work in Core without enabling Extended", async ({ page }) => {
    await page.goto(`${url}/propskit#layer/with-icon`);
    const nav = page.locator('fig-group[name="Core components"] fig-layer[data-section="layer"]');
    await expect(nav.locator('[data-example="with-icon"]')).toBeVisible();
    const navRows = await nav.locator(".fig-layer-row").evaluateAll((rows) =>
      rows.map((row) => row.getBoundingClientRect().toJSON()),
    );
    expect(navRows[1].top - navRows[0].bottom).toBeCloseTo(4);
    const preview = page.locator(".propkit-example");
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
    await preview.getByRole("button", { name: "Expand layer" }).click();
    await expect(preview.getByText("Heart")).toBeVisible();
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

  test("loads Full editor from the Extended dependency", async ({ page }) => {
    const duplicateRegistrations: string[] = [];
    page.on("console", (message) => {
      if (
        message
          .text()
          .includes("is already registered with a different constructor")
      ) {
        duplicateRegistrations.push(message.text());
      }
    });
    await page.addInitScript(() => {
      localStorage.setItem("includeEditorControls", "true");
    });
    await page.goto(`${url}/propskit`);
    await page.waitForFunction(() => customElements.get("fig-select"));
    expect(
      await page.evaluate(() => Boolean(customElements.get("fig-fill-picker"))),
    ).toBe(true);
    expect(duplicateRegistrations).toEqual([]);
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
