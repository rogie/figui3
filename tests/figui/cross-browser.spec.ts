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

test("fig-header divider follows inline padding and preserves legacy borderless", async ({ page }) => {
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = '<fig-header><h3>Layers</h3><fig-switch></fig-switch></fig-header>';
  });
  const header = page.locator("#fixture-root fig-header");
  const divider = () => header.evaluate(el => {
    const style = getComputedStyle(el);
    const line = getComputedStyle(el, "::after");
    return {
      shadow: style.boxShadow,
      line: line.content === "none" ? null : {
        padding: [line.paddingInlineStart, line.paddingInlineEnd],
        clip: line.backgroundClip,
        height: line.height,
        bottom: line.bottom,
      },
    };
  });
  const full = await divider();
  expect(full.shadow).toContain("inset");
  expect(full.line).toBeNull();
  const none = { shadow: "none", line: null };
  await header.evaluate(el => el.setAttribute("border", "none"));
  expect(await divider()).toEqual(none);
  await header.evaluate(el => {
    el.removeAttribute("border");
    el.setAttribute("borderless", "");
  });
  expect(await divider()).toEqual(none);
  await header.evaluate(el => el.setAttribute("border", "full"));
  expect(await divider()).toEqual(full);
  await header.evaluate(el => el.setAttribute("border", "inset"));
  const inset = await divider();
  expect(inset).toEqual({
    shadow: "none",
    line: { padding: ["16px", "16px"], clip: "content-box", height: "1px", bottom: "0px" },
  });
  await expect(header.locator("h3")).toHaveCSS("padding-inline-start", "0px");
  await expect(header.locator("fig-switch")).toHaveCSS("margin-inline-end", "0px");
  await header.evaluate(el => { el.style.paddingInline = "12px 20px"; });
  expect((await divider()).line?.padding).toEqual(["12px", "20px"]);
  await header.evaluate(el => {
    el.removeAttribute("border");
    el.setAttribute("borderless", "false");
  });
  expect(await divider()).toEqual(full);
});

test("fig-footer top divider follows padding and preserves sticky, wrapped actions", async ({ page }) => {
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = `
      <div id="panel" style="width:240px; height:160px; overflow:auto">
        <div style="height:400px"></div>
        <fig-footer sticky>
          <label>3 selected</label>
          <fig-button variant="secondary">Cancel</fig-button>
          <fig-button>Apply</fig-button>
        </fig-footer>
      </div>`;
  });
  const panel = page.locator("#panel");
  const footer = panel.locator("fig-footer");
  const full = await footer.evaluate(el => getComputedStyle(el).boxShadow);
  expect(full).not.toBe("none");
  await expect(footer).toHaveCSS("padding", "12px 16px");
  const height = await footer.evaluate(el => el.offsetHeight);
  await footer.evaluate(el => el.setAttribute("borderless", ""));
  await expect(footer).toHaveCSS("box-shadow", "none");
  await footer.evaluate(el => el.setAttribute("border", "full"));
  await expect(footer).toHaveCSS("box-shadow", full);
  await footer.evaluate(el => el.setAttribute("border", "inset"));
  await panel.evaluate(el => { el.scrollTop = 100; });
  await expect(footer).toHaveCSS("position", "sticky");
  await expect(footer).toHaveCSS("box-shadow", "none");
  const inset = () => footer.evaluate(el => {
    const line = getComputedStyle(el, "::before");
    return [line.paddingInlineStart, line.paddingInlineEnd, line.backgroundClip, line.height];
  });
  expect(await inset()).toEqual(["16px", "16px", "content-box", "1px"]);
  const box = (await footer.boundingBox())!;
  const viewport = (await panel.boundingBox())!;
  const label = (await footer.locator("label").boundingBox())!;
  const action = (await footer.getByText("Apply").boundingBox())!;
  expect(box.height).toBe(height);
  expect(box.y + box.height).toBeCloseTo(viewport.y + viewport.height);
  expect(label.x - box.x).toBeCloseTo(16);
  expect(box.x + box.width - action.x - action.width).toBeCloseTo(16);
  expect(action.y).toBeGreaterThan(label.y);
  await footer.evaluate(el => { el.style.paddingInline = "12px 20px"; });
  expect(await inset()).toEqual(["12px", "20px", "content-box", "1px"]);
  await footer.evaluate(el => {
    el.removeAttribute("borderless");
    el.setAttribute("border", "none");
  });
  await expect(footer).toHaveCSS("box-shadow", "none");
  expect(await footer.evaluate(el => getComputedStyle(el, "::before").content)).toBe("none");
  await footer.evaluate(el => {
    el.removeAttribute("border");
    el.setAttribute("borderless", "false");
  });
  await expect(footer).toHaveCSS("box-shadow", full);
});

test("fig-group draws its separator above adjacent groups, independent of the header", async ({ page }) => {
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = `
      <fig-group name="Layout" border="inset"></fig-group>
      <fig-group name="Fill" collapsible open>
        <fig-property label="Opacity"><fig-input-number slot="input" value="100"></fig-input-number></fig-property>
      </fig-group>`;
  });
  const groups = page.locator("#fixture-root > fig-group");
  const separator = (index: number) => groups.nth(index).evaluate(el => {
    const line = getComputedStyle(el, "::before");
    return {
      shadow: getComputedStyle(el).boxShadow,
      line: line.content === "none" ? null : [line.top, line.left, line.right, line.height].map(parseFloat),
    };
  });
  const none = { shadow: "none", line: null };
  expect(await separator(0)).toEqual(none);
  const full = await separator(1);
  expect(full.shadow).toContain("inset");
  expect(full.line).toBeNull();
  const second = groups.nth(1);
  await second.evaluate(el => el.setAttribute("border", "inset"));
  const property = second.locator("fig-property");
  const [left, right] = await property.evaluate(row => {
    const bounds = row.getBoundingClientRect();
    const label = row.querySelector("label")!.getBoundingClientRect();
    const input = row.querySelector('[slot="input"]')!.getBoundingClientRect();
    return [label.left - bounds.left, bounds.right - input.right];
  });
  const inset = { shadow: "none", line: [0, expect.closeTo(left), expect.closeTo(right), 1] };
  expect(await separator(1)).toEqual(inset);
  const titleInset = await second.evaluate(el =>
    el.querySelector("h3")!.getBoundingClientRect().left - el.getBoundingClientRect().left
  );
  expect(titleInset).toBeCloseTo(left);
  await expect(second.locator("fig-header")).toHaveCSS("box-shadow", "none");
  await second.locator("h3").click();
  await expect(property).toBeHidden();
  expect(await separator(1)).toEqual(inset);
  await second.evaluate(el => el.setAttribute("border", "none"));
  expect(await separator(1)).toEqual(none);
  await groups.first().evaluate(el => el.setAttribute("borderless", ""));
  await second.evaluate(el => el.setAttribute("border", "full"));
  expect(await separator(1)).toEqual(full);
  await second.evaluate(el => el.removeAttribute("border"));
  expect(await separator(1)).toEqual(none);
});

test("fig-separator follows the property hover edges independently of label padding", async ({ page }) => {
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = `
      <div style="width:240px">
        <fig-property label="Opacity" activation="row">
          <fig-input-number slot="input" value="100" units="%"></fig-input-number>
        </fig-property>
        <fig-separator label="Stroke"></fig-separator>
        <fig-menu-separator border="inset" dir="rtl" style="--fig-separator-padding-inline: 10px 28px">
          <label>Custom</label>
        </fig-menu-separator>
      </div>`;
  });
  const separator = page.locator("fig-separator");
  const label = separator.locator("label");
  const row = page.locator("fig-property");
  await row.hover();
  const edges = await row.evaluate(el => {
    const hover = getComputedStyle(el, "::before");
    return [hover.left, hover.right];
  });
  expect(edges).toEqual(["8px", "8px"]);
  const property = await row.locator("label").boundingBox();
  const labelLeft = async () => (await label.boundingBox())!.x;
  expect(await labelLeft()).toBeCloseTo(property!.x);
  const full = await separator.evaluate(el => getComputedStyle(el).borderTopColor);
  const height = await separator.evaluate(el => el.offsetHeight);
  expect(full).not.toBe("rgba(0, 0, 0, 0)");
  await separator.evaluate(el => el.setAttribute("border", "inset"));
  await expect(separator).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  expect(await labelLeft()).toBeCloseTo(property!.x);
  const rule = (el: Element) => {
    const style = getComputedStyle(el, "::after");
    return [style.left, style.right, style.backgroundColor];
  };
  expect(await separator.evaluate(rule)).toEqual([...edges, full]);
  const alias = page.locator("fig-menu-separator");
  await expect(alias).toHaveCSS("padding-left", "28px");
  await expect(alias).toHaveCSS("padding-right", "10px");
  expect(await alias.evaluate(rule)).toEqual([...edges, full]);
  await separator.evaluate(el => el.setAttribute("border", "none"));
  await expect(separator).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
  await expect(separator).toHaveAccessibleName("Stroke");
  expect(await labelLeft()).toBeCloseTo(property!.x);
  expect(await separator.evaluate(el => el.offsetHeight)).toBe(height);
  expect(await separator.evaluate(el => getComputedStyle(el, "::after").content)).toBe("none");
  await separator.evaluate(el => el.setAttribute("border", "full"));
  await expect(separator).toHaveCSS("border-top-color", full);
});

test("fig-separator keeps vertical rules one pixel wide across border modes", async ({ page }) => {
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = '<div style="display:flex;height:40px"><fig-separator direction="vertical"></fig-separator></div>';
  });
  const separator = page.getByRole("separator");
  for (const mode of ["inset", "none", "full"]) {
    await separator.evaluate((el, mode) => el.setAttribute("border", mode), mode);
    await expect(separator).toHaveCSS("width", "1px");
    await expect(separator).toHaveCSS("height", "40px");
    const state = await separator.evaluate(el => {
      const line = getComputedStyle(el, "::after");
      return {
        full: getComputedStyle(el).borderInlineStartColor !== "rgba(0, 0, 0, 0)",
        inset: line.content !== "none" && line.width === "1px" && line.height === "32px",
      };
    });
    expect(state).toEqual({ full: mode === "full", inset: mode === "inset" });
  }
});

test("slotted menu separators align with hover and retain label padding while sticky", async ({ page }) => {
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = `
      <fig-menu>
        <button fig-menu-trigger>Arrange</button>
        <fig-separator border="inset" label="Bring"></fig-separator>
        <fig-menu-item>Bring forward</fig-menu-item>
        <fig-menu-separator border="inset" sticky label="Send"></fig-menu-separator>
        ${"<fig-menu-item>Send backward</fig-menu-item>".repeat(10)}
      </fig-menu>`;
  });
  await page.getByText("Arrange").click();
  const panel = page.locator(".fig-menu-options");
  await panel.evaluate(el => { el.style.maxHeight = "120px"; });
  const separator = page.locator("fig-menu-separator");
  const color = (el: Element) => getComputedStyle(el, "::after").backgroundColor;
  const transparent = "rgba(0, 0, 0, 0)";
  expect(await page.locator("fig-separator").evaluate(color)).toBe(transparent);
  const visibleColor = await separator.evaluate(color);
  expect(visibleColor).not.toBe(transparent);
  const item = page.locator("fig-menu-item").first();
  await item.hover();
  const edges = await item.evaluate(el => {
    const hover = getComputedStyle(el, "::before");
    return [hover.left, hover.right];
  });
  const spacing = (el: Element) => {
    const line = getComputedStyle(el, "::after");
    const label = getComputedStyle(el);
    return [line.left, line.right, label.paddingLeft, label.paddingRight];
  };
  expect(await separator.evaluate(spacing)).toEqual([...edges, "16px", "24px"]);
  await panel.evaluate(el => { el.scrollTop = 100; });
  await expect(separator).toHaveAttribute("stuck", "");
  await expect(separator).toHaveCSS("top", "24px");
  expect(await separator.evaluate(color)).toBe(transparent);
  expect(await separator.evaluate(spacing)).toEqual([...edges, "16px", "24px"]);
  await panel.evaluate(el => { el.scrollTop = 0; });
  await expect(separator).not.toHaveAttribute("stuck", "");
  expect(await separator.evaluate(color)).toBe(visibleColor);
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
