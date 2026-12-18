import { expect, test } from "@playwright/test";
import { bootFigFixture, collectPageErrors } from "./helpers";

test.beforeEach(async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
});

test("supports the published platform baseline", async ({ page }) => {
  const support = await page.evaluate(() => ({
    nesting: CSS.supports("selector(&)"),
    has: CSS.supports("selector(:has(*))"),
    lightDark: CSS.supports("color", "light-dark(white, black)"),
    resizeObserver: typeof ResizeObserver === "function",
    privateFields: (() => {
      try {
        return !!Function("return class { #value = 1 }")();
      } catch {
        return false;
      }
    })(),
  }));

  expect(support).toEqual({
    nesting: true,
    has: true,
    lightDark: true,
    resizeObserver: true,
    privateFields: true,
  });
});

test("fig-3d-rotate keeps a centered 64px minimum cube and scales up", async ({ page }) => {
  await page.locator("#fixture-root").evaluate((root) => {
    root.innerHTML = '<fig-3d-rotate style="width: 104px"></fig-3d-rotate>';
  });
  const rotate = page.locator("fig-3d-rotate");
  const cube = rotate.locator(".fig-3d-rotate-cube");
  const preview = await rotate.locator(".fig-3d-rotate-container").boundingBox();
  const small = await cube.boundingBox();
  expect(small).toMatchObject({ width: 64, height: 64 });
  expect(small!.x + 32).toBeCloseTo(preview!.x + preview!.width / 2);
  expect(small!.y + 32).toBeCloseTo(preview!.y + preview!.height / 2);

  await rotate.evaluate((el) => { el.style.width = "320px"; });
  const large = await cube.boundingBox();
  expect(large!.width).toBeGreaterThan(64);
  expect(large!.height).toBeCloseTo(large!.width);
});

test("fig-swatch shape rounds only the paint, checkerboard and inset border", async ({ page }) => {
  const swatch = page.locator("fig-swatch");
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = '<fig-swatch background="#0D99FF" alpha="0.5"></fig-swatch>';
  });
  const read = () => swatch.evaluate(el => {
    const host = getComputedStyle(el);
    const paint = getComputedStyle(el, "::before");
    return {
      outer: [host.width, host.height, host.borderRadius],
      size: [paint.width, paint.height],
      radii: [paint.borderRadius, getComputedStyle(el.firstElementChild!).borderRadius,
        getComputedStyle(el, "::after").borderRadius],
      full: host.getPropertyValue("--radius-full").trim(),
    };
  });
  const initial = await read();
  expect(initial.radii).not.toContain(initial.full);
  await swatch.evaluate(el => el.setAttribute("shape", "circle"));
  expect(await read()).toEqual({ ...initial, radii: Array(3).fill(initial.full) });
  await swatch.evaluate(el => el.setAttribute("shape", "square"));
  expect(await read()).toEqual(initial);
  await swatch.evaluate(el => {
    el.setAttribute("shape", "circle");
    el.setAttribute("background", "linear-gradient(red, blue)");
  });
  expect(await read()).toEqual({ ...initial, radii: Array(3).fill(initial.full) });
  await swatch.evaluate(el => el.removeAttribute("shape"));
  expect(await read()).toEqual(initial);
});

test("fig-swatch shows the secondary background only with padding enabled", async ({ page }) => {
  const states = await page.locator("#fixture-root").evaluate(root => {
    const swatch = document.createElement("fig-swatch");
    swatch.style.setProperty("--figma-color-bg-secondary", "rgb(10, 20, 30)");
    root.append(swatch);
    return ["square", "circle"].flatMap(shape => {
      swatch.setAttribute("shape", shape);
      return ["extra-small", "small", "medium", "large"].map(size => {
        swatch.setAttribute("size", size);
        const colors = [null, "", "true", "false", null].map(padding => {
          if (padding === null) swatch.removeAttribute("padding");
          else swatch.setAttribute("padding", padding);
          return getComputedStyle(swatch).backgroundColor;
        });
        return { shape, size, colors };
      });
    });
  });
  const secondary = "rgb(10, 20, 30)";
  const clear = "rgba(0, 0, 0, 0)";
  for (const { shape, size, colors } of states) {
    const initial = ["medium", "large"].includes(size) ? clear : secondary;
    expect(colors, `${shape} ${size}`).toEqual([initial, secondary, secondary, clear, initial]);
  }
});

test("fig-swatch tiles its paint and restores no-repeat when cleared", async ({ page }) => {
  const states = await page.locator("#fixture-root").evaluate((root) => {
    const swatch = document.createElement("fig-swatch");
    swatch.setAttribute("background", "linear-gradient(red, blue)");
    root.append(swatch);
    const paint = () => {
      const style = getComputedStyle(swatch, "::before");
      return {
        repeat: style.backgroundRepeat,
        size: style.backgroundSize,
        position: style.backgroundPosition,
      };
    };

    const initial = paint();
    swatch.style.setProperty("--swatch-bg-size", "50% 50%");
    swatch.style.setProperty("--swatch-bg-position", "left top");
    swatch.style.setProperty("--swatch-bg-repeat", "repeat");
    const tiled = paint();
    swatch.style.removeProperty("--swatch-bg-repeat");
    return { initial, tiled, cleared: paint() };
  });

  expect(states.initial).toEqual({ repeat: "no-repeat", size: "cover", position: "50% 50%" });
  const tile = { size: "50% 50%", position: "0% 0%" };
  expect(states.tiled).toEqual({ ...tile, repeat: "repeat" });
  expect(states.cleared).toEqual({ ...tile, repeat: "no-repeat" });
});

test("audio waveform accepts progress before its first layout", async ({ page }) => {
  const errors = collectPageErrors(page);
  const widths = await page.locator("#fixture-root").evaluate(async (root) => {
    root.innerHTML = `
      <fig-audio controls></fig-audio>
      <fig-audio-waveform style="width:200px"></fig-audio-waveform>
    `;
    const waveform = root.querySelector(":scope > fig-audio-waveform")!;
    const clip = waveform.querySelector("clipPath rect")!;
    waveform.setAttribute("progress", "0.25");
    const initial = clip.getAttribute("width");
    await new Promise(requestAnimationFrame);
    waveform.setAttribute("progress", "0.75");
    return [initial, clip.getAttribute("width")];
  });
  expect(errors.pageErrors).toEqual([]);
  expect(widths).toEqual(["50", "150"]);
});

test("core controls register and emit rich input details", async ({ page }) => {
  const state = await page.evaluate(async () => {
    await Promise.all([
      customElements.whenDefined("fig-button"),
      customElements.whenDefined("fig-input-text"),
    ]);
    const root = document.querySelector("#fixture-root")!;
    root.innerHTML = `
      <fig-button id="button">Save</fig-button>
      <fig-input-text id="input" value="Before"></fig-input-text>
    `;
    const button = root.querySelector("#button") as HTMLElement;
    const input = root.querySelector("#input") as HTMLElement & {
      input: HTMLInputElement;
    };
    let clicks = 0;
    let detail: unknown;
    button.addEventListener("click", () => clicks++);
    input.addEventListener("input", (event) => {
      detail = (event as CustomEvent).detail;
    });
    button.click();
    input.input.value = "After";
    input.input.dispatchEvent(new Event("input", { bubbles: true }));
    return {
      clicks,
      value: input.getAttribute("value"),
      detail,
    };
  });

  expect(state).toEqual({
    clicks: 1,
    value: "After",
    detail: "After",
  });
});

test("customized popup menus open and clean up across engines", async ({
  page,
}) => {
  const state = await page.evaluate(async () => {
    await Promise.all([
      customElements.whenDefined("fig-popup"),
      customElements.whenDefined("fig-menu"),
    ]);
    const root = document.querySelector("#fixture-root")!;
    root.innerHTML = `
      <fig-menu id="menu">
        <button fig-menu-trigger>Actions</button>
        <fig-menu-item value="copy">Copy</fig-menu-item>
      </fig-menu>
    `;
    const menu = root.querySelector("#menu") as HTMLElement & {
      open: boolean;
    };
    menu.open = true;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const popup = menu.shadowRoot?.querySelector(
      'dialog[is="fig-popup"]',
    ) as HTMLDialogElement;
    const opened = popup.open;
    menu.remove();
    return {
      popupDefined: !!customElements.get("fig-popup"),
      opened,
      closedAfterDisconnect: !popup.open,
    };
  });

  expect(state).toEqual({
    popupDefined: true,
    opened: true,
    closedAfterDisconnect: true,
  });
});
