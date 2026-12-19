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

test("dialog tabs and close button keep compact insets across header border modes", async ({ page }) => {
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = `
      <dialog is="fig-dialog" style="width:320px">
        <fig-header dialog-header>
          <fig-tabs><fig-tab selected>Basics</fig-tab><fig-tab>Details</fig-tab></fig-tabs>
          <fig-button variant="ghost" icon aria-label="Close"><fig-icon name="close"></fig-icon></fig-button>
        </fig-header>
      </dialog>`;
    root.querySelector("dialog")!.show();
  });
  const header = page.locator("fig-header[dialog-header]");
  for (const border of [null, "inset", "none", "full"]) {
    if (border) await header.evaluate((el, mode) => el.setAttribute("border", mode), border);
    await expect(header).toHaveCSS("padding", "4px 8px");
    const bounds = (await header.boundingBox())!;
    const tab = (await header.locator("fig-tab").first().boundingBox())!;
    const close = (await header.locator("fig-button").boundingBox())!;
    expect(tab.x - bounds.x).toBeCloseTo(12);
    expect(bounds.x + bounds.width - close.x - close.width).toBeCloseTo(8);
  }
});

test("fig-header keeps a 16px divider independent of padding and preserves legacy borderless", async ({ page }) => {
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
        edges: [line.left, line.right],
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
    line: { edges: ["16px", "16px"], height: "1px", bottom: "0px" },
  });
  await expect(header.locator("h3")).toHaveCSS("padding-inline-start", "8px");
  await expect(header.locator("fig-switch")).toHaveCSS("margin-inline-end", "8px");
  await header.evaluate(el => { el.style.paddingInline = "12px 20px"; });
  expect(await divider()).toEqual(inset);
  await header.evaluate(el => {
    el.removeAttribute("border");
    el.setAttribute("borderless", "false");
  });
  expect(await divider()).toEqual(full);
});

test("fig-footer keeps a 16px divider and 12px padding with sticky, wrapped actions", async ({ page }) => {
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
  await expect(footer).toHaveCSS("padding", "12px");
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
    return [line.left, line.right, line.height];
  });
  expect(await inset()).toEqual(["16px", "16px", "1px"]);
  const box = (await footer.boundingBox())!;
  const viewport = (await panel.boundingBox())!;
  const label = (await footer.locator("label").boundingBox())!;
  const action = (await footer.getByText("Apply").boundingBox())!;
  expect(box.height).toBe(height);
  expect(box.y + box.height).toBeCloseTo(viewport.y + viewport.height);
  expect(label.x - box.x).toBeCloseTo(12);
  expect(box.x + box.width - action.x - action.width).toBeCloseTo(12);
  expect(action.y).toBeGreaterThan(label.y);
  await footer.evaluate(el => { el.style.paddingInline = "12px 20px"; });
  expect(await inset()).toEqual(["16px", "16px", "1px"]);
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
      <fig-group border="inset"><fig-header><h3>Layout</h3></fig-header></fig-group>
      <fig-group name="Fill" collapsible open>
        <fig-property label="Opacity"><fig-input-number slot="input" value="100"></fig-input-number></fig-property>
      </fig-group>`;
  });
  const groups = page.locator("#fixture-root > fig-group");
  const headers = page.locator("#fixture-root > fig-group > fig-header");
  await expect(headers).toHaveCount(2);
  for (const header of await headers.all()) {
    await expect(header).toHaveCSS("padding-inline", "16px");
    await expect(header.locator("h3")).toHaveCSS("padding-inline-start", "0px");
  }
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

test.describe("popup anchor positioning", () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(async () => {
      await customElements.whenDefined("fig-popup");
      document.querySelector("#fixture-root")!.innerHTML = `
        <div id="scroller" style="width:460px;height:350px;overflow:auto">
          <div style="width:900px;height:950px;padding:200px">
            <button id="target" style="anchor-name:--app-target">Anchor</button>
            <button id="other">Other</button>
          </div>
        </div>
        <dialog is="fig-popup" id="popup" popover="manual" anchor="#target"
          position="bottom left" offset="5 7" style="width:140px;height:70px">Popup</dialog>`;
      document.querySelector("#scroller")!.scrollTo(18, 25);
    });
  });

  test("corners default to flush edges and an 8px gap, respecting explicit offsets", async ({ page }) => {
    const popup = page.locator("#popup");
    await popup.evaluate((el: any) => {
      el.removeAttribute("offset");
      el.showPopup();
    });
    for (const vertical of ["top", "bottom"]) {
      for (const horizontal of ["left", "right"]) {
        await popup.evaluate((el, position) => el.setAttribute("position", position), `${vertical} ${horizontal}`);
        const distances = () => popup.evaluate((el, [v, h]) => {
          const a = document.querySelector("#target")!.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          return [
            Math.round(h === "left" ? r.left - a.left : a.right - r.right),
            Math.round(v === "top" ? a.top - r.bottom : r.top - a.bottom),
          ];
        }, [vertical, horizontal]);
        await expect.poll(distances).toEqual([0, 8]);
        await popup.evaluate(el => el.setAttribute("offset", "8 8"));
        await expect.poll(distances).toEqual([8, 8]);
        await popup.evaluate(el => el.setAttribute("offset", "0 0"));
        await expect.poll(distances).toEqual([0, 0]);
        await popup.evaluate(el => el.removeAttribute("offset"));
        await expect.poll(distances).toEqual([0, 8]);
      }
    }
  });

  for (const fallback of [false, true]) {
    test(`tracks nested scrolling and transforms with ${fallback ? "CSS anchors disabled" : "native feature detection"}`, async ({ page, browserName }) => {
      const popup = page.locator("#popup");
      await popup.evaluate((el: any, fallback) => {
        if (fallback) {
          const supports = CSS.supports.bind(CSS);
          CSS.supports = (property, value?) => property === "position-anchor" ? false :
            value === undefined ? supports(property) : supports(property, value);
        }
        el.showPopup();
      }, fallback);
      const geometry = () => popup.evaluate((el: any) => {
        const target = document.querySelector("#target")!.getBoundingClientRect();
        const rect = el.getBoundingClientRect();
        return {
          x: Math.round(rect.left - target.left),
          y: Math.round(rect.top - target.bottom),
          css: el.style.left.includes("anchor(") && el.style.top.includes("anchor("),
          polling: el._anchorTrackRAF !== null,
        };
      });
      await expect.poll(geometry).toMatchObject({ x: 5, y: 7 });
      const initial = await geometry();
      if (fallback) expect(initial.css).toBe(false);
      else if (browserName !== "firefox") expect(initial.css).toBe(true);
      expect(initial.polling).toBe(!initial.css);
      await page.locator("#scroller").evaluate(el => el.scrollTo(77, 96));
      await expect.poll(geometry).toEqual(initial);
      await page.locator("#target").evaluate(el => el.style.transform = "translate(32px, 16px)");
      await expect.poll(geometry).toEqual(initial);
      await popup.evaluate((el: any) => el.hidePopup());
      await expect(page.locator("#target")).toHaveCSS("anchor-name", "--app-target");
      expect(await popup.evaluate(el => el.style.getPropertyValue("position-anchor"))).toBe("");
    });
  }

  test("scrolls without JS placement and flips back when space returns", async ({ page }) => {
    const popup = page.locator("#popup");
    await popup.evaluate(async (el: any) => {
      el.setAttribute("variant", "popover");
      el.setAttribute("position", "top center");
      el.showPopup();
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      await frame();
      await frame();
      await frame();
      const position = el.positionPopup.bind(el);
      el.placements = 0;
      el.positionPopup = (...args: unknown[]) => {
        el.placements++;
        return position(...args);
      };
    });
    const scroller = page.locator("#scroller");
    const native = await popup.evaluate(el => el.style.left.includes("anchor("));
    await scroller.evaluate(el => el.scrollTop = 70);
    await expect.poll(() => popup.evaluate(el => Math.round(
      document.querySelector("#target")!.getBoundingClientRect().top - el.getBoundingClientRect().bottom
    ))).toBe(7);
    if (native) expect(await popup.evaluate((el: any) => el.placements)).toBe(0);
    await scroller.evaluate(el => el.scrollTop = 200);
    await expect(popup).toHaveAttribute("data-beak-side", "top");
    if (native) expect(await popup.evaluate(el => el.style.top)).toContain("anchor(");
    await scroller.evaluate(el => el.scrollTop = 40);
    await expect(popup).toHaveAttribute("data-beak-side", "bottom");
  });

  for (const position of [
    "top left", "top center", "top right", "bottom left", "bottom center", "bottom right", "center right",
  ]) {
    test(`keeps the ${position} beak on the anchor after panning out of a clamp`, async ({ page }) => {
      const popup = page.locator("#popup");
      const scroller = page.locator("#scroller");
      await scroller.evaluate(el => {
        el.style.cssText = "position:fixed;inset:0;overflow:auto";
        (el.firstElementChild as HTMLElement).style.cssText = "width:200vw;height:200vh;padding:200px 0 0 100vw";
        document.querySelector<HTMLElement>("#target")!.style.width = "80px";
        el.scrollTo(400, 0);
      });
      await popup.evaluate((el: any, position) => {
        el.setAttribute("variant", "popover");
        el.setAttribute("position", position);
        el.removeAttribute("offset");
        el.showPopup();
      }, position);
      const vertical = position === "center right";
      const native = await popup.evaluate(el => el.style.left.includes("anchor("));
      const error = () => popup.evaluate((el, vertical) => {
        const a = document.querySelector("#target")!.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const tip = parseFloat(getComputedStyle(el).getPropertyValue("--fig-popup-beak-offset"));
        return Math.abs(vertical ? r.top + tip - a.top - a.height / 2 : r.left + tip - a.left - a.width / 2);
      }, vertical);
      await expect.poll(error).toBeLessThan(1);
      await scroller.evaluate((el, position) => {
        if (position === "center right") el.scrollTo(400, 175);
        else el.scrollTo(position.endsWith("right") ? window.innerWidth - 12 : 92, 0);
      }, position);
      await expect.poll(() => popup.evaluate(el => el.style.left.includes("anchor("))).toBe(false);
      await expect.poll(error).toBeLessThan(1);
      for (const x of [270, 510]) {
        await scroller.evaluate((el, x) => el.scrollTo(x, 55), x);
        await expect.poll(() => popup.evaluate(el => el.style.left.includes("anchor("))).toBe(native);
        await expect.poll(error).toBeLessThan(1);
      }
    });
  }

  for (const variant of ["popover", "tooltip"]) {
    test(`hides the ${variant} beak only when its clamped tip misses the anchor`, async ({ page }) => {
      const popup = page.locator("#popup");
      const scroller = page.locator("#scroller");
      await scroller.evaluate(el => {
        el.style.cssText = "position:fixed;inset:0;overflow:auto";
        (el.firstElementChild as HTMLElement).style.cssText = "width:200vw;height:200vh;padding:200px 0 0 100vw";
        document.querySelector<HTMLElement>("#target")!.style.width = "80px";
        el.scrollTo(400, 0);
      });
      await popup.evaluate((el: any, variant) => {
        el.setAttribute("variant", variant);
        el.setAttribute("position", "bottom center");
        el.style.setProperty("--fig-popup-radius", "12px");
        el.showPopup();
      }, variant);
      const content = () => popup.evaluate(el => getComputedStyle(el, "::after").content);
      await expect.poll(content).toBe('""');
      // With 8px viewport margin and a 20px corner inset, the last possible
      // tip is 28px from the edge. It can still hit part of a 36px slice.
      for (const x of [36, 14, 36, 400]) {
        await scroller.evaluate((el, x) => el.scrollLeft = x, x);
        await expect.poll(content).toBe(x === 14 ? "none" : '""');
        await expect(popup).toBeVisible();
      }
    });
  }

  test("hides and restores the beak when a nested scroller clips the entire anchor", async ({ page }) => {
    const popup = page.locator("#popup");
    const scroller = page.locator("#scroller");
    await scroller.evaluate(el => el.style.marginTop = "150px");
    await popup.evaluate((el: any) => {
      el.setAttribute("variant", "popover");
      el.showPopup();
    });
    const content = () => popup.evaluate(el => getComputedStyle(el, "::after").content);
    await expect.poll(content).toBe('""');
    await scroller.evaluate(el => el.scrollTop = 260);
    await expect.poll(content).toBe("none");
    await expect(popup).toBeVisible();
    await scroller.evaluate(el => el.scrollTop = 25);
    await expect.poll(content).toBe('""');
  });

  for (const [variant, height] of [["tooltip", 24], ["popover", 40]] as const) {
    test(`short ${variant} centers its beak without switching sides`, async ({ page }) => {
      const popup = page.locator("#popup");
      await popup.evaluate((el: any, { variant, height }) => {
        el.setAttribute("variant", variant);
        el.setAttribute("position", "center right");
        el.style.height = height + "px";
        el.showPopup();
      }, { variant, height });
      await expect(popup).toHaveAttribute("data-beak-side", "left");
      await expect(popup).toHaveCSS("--fig-popup-beak-offset", `${height / 2}px`);
    });
  }

  test("a popover with scrolling content keeps its beak outside the panel", async ({ page }) => {
    const popup = page.locator("#popup");
    await popup.evaluate((el: any) => {
      el.setAttribute("variant", "popover");
      el.setAttribute("position", "center right");
      el.innerHTML = '<fig-content><div style="height:250px">Content</div></fig-content>';
      el.showPopup();
    });
    await expect(popup).toHaveCSS("overflow", "visible");
    await expect(popup).toHaveAttribute("data-beak-side", "left");
    const content = popup.locator("fig-content");
    await expect(content).toHaveCSS("overflow", "auto");
    await expect(content).toHaveCSS("border-radius", await popup.evaluate(el => getComputedStyle(el).borderRadius));
    await content.evaluate(el => el.scrollTop = 60);
    await expect.poll(() => content.evaluate(el => el.scrollTop)).toBe(60);
    await expect(popup).toHaveCSS("--fig-popup-beak-offset", "35px");
  });

  test("centered tooltip requests use top center without replacing the popup", async ({ page }) => {
    const popup = page.locator("#popup");
    await popup.evaluate((el: any) => {
      el.setAttribute("variant", "tooltip");
      el.removeAttribute("offset");
      el.setAttribute("position", "center");
      el.showPopup();
    });
    const original = await popup.evaluateHandle(el => [el, el.firstChild]);
    for (const position of ["center", "bottom center", "center center"]) {
      await popup.evaluate((el, value) => el.setAttribute("position", value), position);
      const below = position === "bottom center";
      await expect(popup).toHaveAttribute("data-beak-side", below ? "top" : "bottom");
      await expect.poll(() => popup.evaluate((el, below) => {
        const a = document.querySelector("#target")!.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        return Math.round(below ? r.top - a.bottom : a.top - r.bottom);
      }, below)).toBe(8);
    }
    await popup.evaluate((el: any) => el.hidePopup());
    await expect(popup).toBeHidden();
    await popup.evaluate((el: any) => el.showPopup());
    await expect(popup).toBeVisible();
    expect(await popup.evaluate((el, nodes) =>
      el === nodes[0] && el.firstChild === nodes[1], original)).toBe(true);
    await original.dispose();
  });

  test("persistent fig-tooltip restores its beak after clipping unless pointer is false", async ({ page }) => {
    const scroller = page.locator("#scroller");
    await scroller.evaluate(el => {
      el.style.marginTop = "150px";
      el.firstElementChild!.innerHTML = `
        <fig-tooltip show text="Helpful tooltip"><button>Anchor</button></fig-tooltip>
      `;
    });
    const popup = page.locator("dialog[data-tooltip-managed]");
    const content = () => popup.evaluate(el => getComputedStyle(el, "::after").content);
    await expect.poll(content).toBe('""');
    for (const disabled of [false, true]) {
      await scroller.evaluate(el => el.scrollTop = 260);
      await expect.poll(content).toBe("none");
      await expect(popup).toBeVisible();
      if (disabled) await page.locator("fig-tooltip").evaluate(el => el.setAttribute("pointer", "false"));
      await scroller.evaluate(el => el.scrollTop = 25);
      await expect.poll(content).toBe('""');
      if (disabled) await expect.poll(() => popup.evaluate(el => getComputedStyle(el, "::after").display)).toBe("none");
    }
  });

  test("a detached popover hides the beak until reopened", async ({ page }) => {
    const popup = page.locator("#popup");
    await popup.evaluate((el: any) => {
      el.setAttribute("variant", "popover");
      el.setAttribute("drag", "");
      el.showPopup();
    });
    await expect(popup).toHaveAttribute("data-beak-side", "top");
    const rect = (await popup.boundingBox())!;
    await page.mouse.move(rect.x + 50, rect.y + 30);
    await page.mouse.down();
    await page.mouse.move(rect.x + 250, rect.y + 30, { steps: 5 });
    await page.mouse.up();
    await expect.poll(() => popup.evaluate(el => getComputedStyle(el, "::after").content)).toBe("none");
    await expect(popup).toBeVisible();
    await popup.evaluate((el: any) => el.hidePopup());
    await expect(popup).toBeHidden();
    await popup.evaluate((el: any) => el.showPopup());
    await expect(popup).toHaveAttribute("data-beak-side", "top");
  });

  test("falls back when CSS parses but the actual anchor cannot resolve", async ({ page }) => {
    await page.addStyleTag({ content: "#target { anchor-name: none !important }" });
    const popup = page.locator("#popup");
    await popup.evaluate((el: any) => el.showPopup());
    await page.locator("#scroller").evaluate(el => el.scrollTo(87, 63));
    await expect.poll(() => popup.evaluate(el =>
      Math.round(el.getBoundingClientRect().left - document.querySelector("#target")!.getBoundingClientRect().left)
    )).toBe(5);
    expect(await popup.evaluate(el => el.style.getPropertyValue("position-anchor"))).toBe("");
    expect(await page.locator("#target").evaluate(el => el.style.getPropertyValue("anchor-name"))).toBe("--app-target");
  });

  test("clamps at viewport edges and recovers the preferred placement", async ({ page }) => {
    const popup = page.locator("#popup");
    await popup.evaluate((el: any) => {
      el.setAttribute("variant", "popover");
      el.showPopup();
    });
    await expect(popup).toHaveAttribute("data-beak-side", "top");
    await page.locator("#scroller").evaluate(el => el.scrollTop = 440);
    await expect(popup).toHaveCSS("top", "8px");
    await page.locator("#scroller").evaluate(el => el.scrollTop = 0);
    await expect.poll(() => popup.evaluate(el =>
      Math.round(el.getBoundingClientRect().top - document.querySelector("#target")!.getBoundingClientRect().bottom)
    )).toBe(7);
  });

  test("keeps a shared anchor intact across retargeting, virtual anchors and removal", async ({ page }) => {
    const popup = page.locator("#popup");
    await popup.evaluate((el: any) => {
      const second = el.cloneNode(true);
      second.id = "second";
      el.after(second);
      el.showPopup();
    });
    await page.locator("#second").evaluate((el: any) => el.showPopup());
    const target = page.locator("#target");
    const name = await target.evaluate(el => el.style.getPropertyValue("anchor-name"));
    await popup.evaluate((el: any) => el.anchor = document.querySelector("#other"));
    await expect.poll(() => popup.evaluate(el =>
      Math.round(el.getBoundingClientRect().left - document.querySelector("#other")!.getBoundingClientRect().left)
    )).toBe(5);
    expect(await target.evaluate(el => el.style.getPropertyValue("anchor-name"))).toBe(name);
    await page.locator("#second").evaluate(el => el.remove());
    await expect(target).toHaveCSS("anchor-name", "--app-target");
    await popup.evaluate((el: any) => {
      el.anchor = { getBoundingClientRect: () => new DOMRect(184, 108, 20, 20) };
    });
    await expect(popup).toHaveCSS("left", "189px");
    await expect(popup).toHaveCSS("top", "135px");
    await expect(page.locator("#other")).toHaveCSS("anchor-name", "none");
    expect(await popup.evaluate(el => el.style.getPropertyValue("position-anchor"))).toBe("");
  });

  test("dragging detaches from the anchor until the next open", async ({ page }) => {
    const popup = page.locator("#popup");
    await popup.evaluate((el: any) => {
      el.setAttribute("drag", "");
      el.showPopup();
    });
    const rect = (await popup.boundingBox())!;
    await page.mouse.move(rect.x + 20, rect.y + 20);
    await page.mouse.down();
    await page.mouse.move(rect.x + 120, rect.y + 100, { steps: 5 });
    await page.mouse.up();
    await page.locator("#scroller").evaluate(el => el.scrollTo(75, 90));
    await expect.poll(async () => Math.round((await popup.boundingBox())!.x - rect.x)).toBe(100);
    await expect(page.locator("#target")).toHaveCSS("anchor-name", "--app-target");
    await popup.evaluate((el: any) => el.hidePopup());
    await expect(popup).not.toHaveAttribute("open");
    await popup.evaluate((el: any) => el.showPopup());
    await expect.poll(() => popup.evaluate(el =>
      Math.round(el.getBoundingClientRect().left - document.querySelector("#target")!.getBoundingClientRect().left)
    )).toBe(5);
  });

  test("a menu in a shadow root tracks its slotted trigger", async ({ page, browserName }) => {
    await page.locator("#target").evaluate(el => {
      el.outerHTML = '<fig-menu><button id="trigger">Menu</button><fig-menu-item>Action</fig-menu-item></fig-menu>';
    });
    await page.locator("#trigger").click();
    const menu = page.locator("fig-menu dialog");
    await expect(menu).toBeVisible();
    await page.locator("#scroller").evaluate(el => el.scrollTo(44, 53));
    const gap = () => menu.evaluate(el => {
      const target = document.querySelector("#trigger")!.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      return [Math.round(rect.left - target.left), Math.round(rect.top - target.bottom)];
    });
    await expect.poll(gap).toEqual([0, 0]);
    if (browserName === "chromium") expect(await menu.evaluate(el => el.style.left)).toContain("anchor(");
    const host = page.locator("fig-menu");
    await host.evaluate(el => el.setAttribute("offset", "3 7"));
    await expect.poll(gap).toEqual([3, 7]);
    await host.evaluate(el => el.removeAttribute("offset"));
    await expect.poll(gap).toEqual([0, 0]);
  });
});
