import { expect, test, type Page } from "@playwright/test";
import { bootFigFixture, collectPageErrors } from "./helpers";

let errors: ReturnType<typeof collectPageErrors>;
test.beforeEach(async ({ page }) => {
  errors = collectPageErrors(page);
  await bootFigFixture(page);
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = `
      <fig-layer-tree id="tree" aria-label="Layers" style="width:260px">
        <fig-layer id="frame" label="Frame" open>
          <fig-layer id="text" label="Text" accept-children="false"></fig-layer>
        </fig-layer>
        <fig-layer id="item" selected>
          <div class="fig-layer-row"><label>Item</label></div>
        </fig-layer>
        <fig-layer id="empty" label="Empty"></fig-layer>
        <fig-layer id="disabled" label="Disabled" disabled></fig-layer>
      </fig-layer-tree>
      <fig-layer-tree aria-label="Other">
        <fig-layer id="outside" label="Other"></fig-layer>
      </fig-layer-tree>`;
    const events: unknown[] = [];
    for (const type of ["activate", "change", "reorder"]) {
      root.addEventListener(type, event => {
        const { layer, parent, index, previousParent, previousIndex } = (event as CustomEvent).detail;
        events.push([type, layer?.id, previousParent?.id, previousIndex, parent?.id, index]);
        root.dataset.moves = JSON.stringify(events);
      });
    }
  });
});

test.afterEach(() => {
  expect(errors.pageErrors).toEqual([]);
  expect(errors.consoleErrors).toEqual([]);
});

const moves = (page: Page) => page.locator("#fixture-root").evaluate(el => JSON.parse(el.dataset.moves || "[]"));
const order = (page: Page, id = "tree") =>
  page.locator(`#${id} > fig-layer`).evaluateAll(els => els.map(el => el.id));

async function drag(page: Page, source: string, target: string, fraction = 0.5) {
  await page.locator(`#${source} label`).first().hover();
  await page.mouse.down();
  await moveToRow(page, target, fraction);
}

async function moveToRow(page: Page, target: string, fraction = 0.5) {
  const box = await page.locator(`#${target}`).evaluate(layer => {
    const row = layer.shadowRoot!.querySelector('[part="target"]')!;
    const { x, y, height } = row.getBoundingClientRect();
    return { x, y, height };
  });
  await page.mouse.move(box.x + 100, Math.round(box.y + box.height * fraction), { steps: 5 });
}

test("both sides of the gap under an open row insert before its first child", async ({ page }) => {
  await drag(page, "item", "frame", 0.9);
  const child = page.locator("#text");
  await expect(child).toHaveAttribute("data-layer-drop", "before");
  const gap = await child.evaluate(el => {
    const ring = getComputedStyle(el, "::after");
    const row = el.parentElement!.shadowRoot!.querySelector('[part="target"]')!;
    return el.getBoundingClientRect().top + parseFloat(ring.top) + parseFloat(ring.height) / 2
      - row.getBoundingClientRect().bottom;
  });
  expect(gap).toBeCloseTo(0, 1);
  await moveToRow(page, "text", 0.1);
  await expect(child).toHaveAttribute("data-layer-drop", "before");
  await page.mouse.up();
  expect(await order(page, "frame")).toEqual(["item", "text"]);
  expect(await moves(page)).toEqual([["reorder", "item", "tree", 1, "frame", 0]]);
});

test("hover opens nested branches and keeps the path to a dropped child open", async ({ page }) => {
  await page.locator("#frame").evaluate(el => {
    el.removeAttribute("open");
    el.innerHTML = '<fig-layer id="folder" label="Folder"><fig-layer id="leaf" label="Leaf" accept-children="false"></fig-layer></fig-layer>';
  });
  await drag(page, "item", "frame");
  await expect(page.locator("#folder")).toBeVisible();
  await moveToRow(page, "folder");
  await expect(page.locator("#leaf")).toBeVisible();
  await moveToRow(page, "leaf", 0.1);
  await page.mouse.up();
  await expect(page.locator("#folder > #item")).toBeVisible();
  expect(await order(page, "folder")).toEqual(["item", "leaf"]);
  expect(await moves(page)).toEqual([["reorder", "item", "tree", 1, "folder", 0]]);
});

test("leaving a preview, dropping elsewhere and Escape restore only temporary expansions", async ({ page }) => {
  const empty = page.locator("#empty");
  await empty.evaluate(el => {
    el.setAttribute("open", "false");
    el.innerHTML = '<fig-layer id="extra" label="Extra"></fig-layer>';
  });
  await drag(page, "item", "empty");
  await expect(page.locator("#extra")).toBeVisible();
  await moveToRow(page, "frame");
  await expect(empty).toHaveAttribute("open", "false");
  await page.mouse.up();
  await expect(page.locator("#frame > #item")).toBeVisible();
  await drag(page, "item", "empty");
  await expect(page.locator("#extra")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(empty).toHaveAttribute("open", "false");
  await expect(page.locator("#frame")).toHaveJSProperty("open", true);
  expect(await moves(page)).toHaveLength(1);
});

test("a preview above a later drop target closes without shifting the destination", async ({ page }) => {
  const frame = page.locator("#frame");
  await frame.evaluate(el => el.removeAttribute("open"));
  await drag(page, "item", "frame");
  await expect(page.locator("#text")).toBeVisible();
  await moveToRow(page, "empty");
  await expect(page.locator("#empty")).toHaveAttribute("data-layer-drop", "inside");
  await page.mouse.up();
  await expect(page.locator("#empty > #item")).toBeVisible();
  await expect(frame).not.toHaveAttribute("open");
  expect(await moves(page)).toEqual([["reorder", "item", "tree", 1, "empty", 0]]);
});

test("a quick pass cancels the pending expansion and disabled rows stay closed", async ({ page }) => {
  await page.locator("#frame").evaluate(el => el.removeAttribute("open"));
  await drag(page, "item", "frame");
  await moveToRow(page, "disabled");
  await page.waitForTimeout(550);
  await page.mouse.up();
  await expect(page.locator("#tree fig-layer[open]")).toHaveCount(0);
  expect(await moves(page)).toEqual([]);
});

test("the insertion ring lines up with root and nested layer icons", async ({ page }) => {
  await page.locator("#empty").evaluate(el => {
    el.insertAdjacentHTML("afterbegin", '<fig-icon slot="leading" size="small" name="frame"></fig-icon>');
  });
  await page.locator("#text").evaluate(el => {
    el.innerHTML = '<div class="fig-layer-row"><fig-icon class="fig-layer-icon" size="small" name="text"></fig-icon><label>Text</label></div>';
  });
  for (const [id, fraction, position] of [["empty", 0.9, "after"], ["text", 0.1, "before"]] as const) {
    await drag(page, "item", id, fraction);
    const target = page.locator(`#${id}`);
    await expect(target).toHaveAttribute("data-layer-drop", position);
    const { center, left } = await target.evaluate(el => {
      const ring = getComputedStyle(el, "::after");
      const icon = el.querySelector('fig-icon[slot="leading"], .fig-layer-icon')!;
      return {
        center: el.getBoundingClientRect().left + parseFloat(ring.left) + parseFloat(ring.height) / 2,
        left: icon.getBoundingClientRect().left,
      };
    });
    expect(center).toBeCloseTo(left, 1);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(page.locator("[data-layer-dragging], [data-layer-drop]")).toHaveCount(0);
  }
});

test("a draggable label can reorder again immediately after Escape", async ({ page }) => {
  const item = page.locator("#item");
  await item.locator("label").evaluate(label => label.setAttribute("draggable", "true"));
  await drag(page, "item", "empty", 0.9);
  await expect(page.locator("#empty")).toHaveAttribute("data-layer-drop", "after");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("[data-layer-dragging], [data-layer-drop]")).toHaveCount(0);
  expect(await moves(page)).toEqual([]);

  await drag(page, "item", "text", 0.1);
  await expect(item).toHaveAttribute("data-layer-dragging", "");
  await expect(page.locator("#text")).toHaveAttribute("data-layer-drop", "before");
  await page.mouse.up();
  expect(await order(page, "frame")).toEqual(["item", "text"]);
  expect(await moves(page)).toEqual([["reorder", "item", "tree", 1, "frame", 0]]);
  await expect(page.locator("[data-layer-dragging], [data-layer-drop]")).toHaveCount(0);
});

test("the tree leaves native drags on custom trailing actions alone", async ({ page }) => {
  const layer = page.locator("#empty");
  await layer.evaluate(el => {
    el.insertAdjacentHTML("beforeend", '<span slot="trailing" draggable="true">Drag me</span>');
    document.addEventListener("dragstart", event => {
      el.setAttribute("data-drag-canceled", String(event.defaultPrevented));
      // Stop the OS drag after observing whether the tree intercepted it.
      event.preventDefault();
    }, { once: true });
  });
  await layer.getByText("Drag me").hover();
  await page.mouse.down();
  await moveToRow(page, "frame");
  await page.mouse.up();
  await expect(layer).toHaveAttribute("data-drag-canceled", "false");
  expect(await moves(page)).toEqual([]);
});

test("reorders a branch in both directions without selecting or cloning it", async ({ page }) => {
  const original = await page.locator("#frame").elementHandle();
  await drag(page, "frame", "empty", 0.9);
  await expect(page.locator("#empty")).toHaveAttribute("data-layer-drop", "after");
  const indicator = await page.locator("#empty").evaluate(el => {
    const style = getComputedStyle(el, "::after");
    return { images: style.backgroundImage, size: style.backgroundSize, bottom: style.bottom };
  });
  expect(indicator.images).toMatch(/radial-gradient.*linear-gradient/);
  expect(indicator.size).toMatch(/^8px 8px, .* 2px$/);
  expect(indicator.bottom).toBe("-4px");
  await page.mouse.up();
  expect(await order(page)).toEqual(["item", "empty", "frame", "disabled"]);
  expect(await original!.evaluate(el => el === document.querySelector("#frame"))).toBe(true);
  await expect(page.locator("#frame > #text")).toBeVisible();
  await expect(page.locator("#item")).toHaveAttribute("selected", "");
  await drag(page, "frame", "item", 0.1);
  await page.mouse.up();
  expect(await order(page)).toEqual(["frame", "item", "empty", "disabled"]);
  expect(await moves(page)).toEqual([
    ["reorder", "frame", "tree", 0, "tree", 2],
    ["reorder", "frame", "tree", 2, "tree", 0],
  ]);
});

test("dropping on a parent moves the layer to first place only once", async ({ page }) => {
  await page.locator("#frame").evaluate(el => el.removeAttribute("open"));
  await drag(page, "item", "frame");
  await page.mouse.up();
  await expect(page.locator("#frame > #item")).toBeVisible();
  expect(await order(page, "frame")).toEqual(["item", "text"]);

  await drag(page, "text", "frame");
  await page.mouse.up();
  await drag(page, "text", "frame");
  await page.mouse.up();
  expect(await order(page, "frame")).toEqual(["text", "item"]);
  expect(await moves(page)).toEqual([
    ["reorder", "item", "tree", 1, "frame", 0],
    ["reorder", "text", "frame", 1, "frame", 0],
  ]);
});

test("drops inside an empty layer, opens it, then moves back to the root", async ({ page }) => {
  await drag(page, "item", "empty");
  await expect(page.locator("#empty")).toHaveAttribute("data-layer-drop", "inside");
  await page.mouse.up();
  await expect(page.locator("#empty > #item")).toBeVisible();
  await expect(page.locator("#empty")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#item")).toBeFocused();
  await drag(page, "item", "frame", 0.1);
  await page.mouse.up();
  await expect(page.locator("#empty")).not.toHaveAttribute("aria-expanded");
  expect(await moves(page)).toEqual([
    ["reorder", "item", "tree", 1, "empty", 0],
    ["reorder", "item", "empty", 0, "tree", 0],
  ]);
});

test("a leaf accepts sibling drops and can be made a parent dynamically", async ({ page }) => {
  await drag(page, "item", "text", 0.6);
  await page.mouse.up();
  expect(await order(page, "frame")).toEqual(["text", "item"]);
  await page.locator("#text").evaluate(el => { (el as HTMLElementTagNameMap["fig-layer"]).acceptChildren = true; });
  await drag(page, "item", "text");
  await page.mouse.up();
  await expect(page.locator("#text > #item")).toBeVisible();
  expect(await moves(page)).toHaveLength(2);
});

test("cycles, disabled targets, other trees, no-ops and Escape leave the tree alone", async ({ page }) => {
  for (const [source, target, fraction] of [
    ["frame", "text", 0.5],
    ["frame", "disabled", 0.5],
    ["frame", "outside", 0.5],
    ["item", "empty", 0.1],
  ] as const) {
    await drag(page, source, target, fraction);
    const gesture = `drag ${source} onto ${target}`;
    await expect(page.locator("[data-layer-dragging]"), gesture).toHaveAttribute("id", source);
    await expect(page.locator("[data-layer-drop]"), gesture).toHaveCount(0);
    await page.mouse.up();
    await expect(page.locator("[data-layer-dragging]"), gesture).toHaveCount(0);
    expect(await order(page), `drop ${source} on ${target}`).toEqual(["frame", "item", "empty", "disabled"]);
    expect(await moves(page)).toEqual([]);
  }
  await drag(page, "item", "frame");
  await expect(page.locator("#frame")).toHaveAttribute("data-layer-drop", "inside");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("[data-layer-dragging], [data-layer-drop]")).toHaveCount(0);
  expect(await order(page)).toEqual(["frame", "item", "empty", "disabled"]);
  expect(await moves(page)).toEqual([]);
});

test("overflow from a sibling cannot mask a nested drop or redirect a disabled drop", async ({ page }) => {
  await page.addStyleTag({ content: `
    #item::before {
      content: "";
      position: absolute;
      inset: 200% 0 auto;
      height: 100%;
      z-index: 2;
      pointer-events: auto;
    }
  ` });
  await drag(page, "frame", "disabled");
  await page.mouse.up();
  expect(await order(page)).toEqual(["frame", "item", "empty", "disabled"]);
  expect(await moves(page)).toEqual([]);

  await page.addStyleTag({ content: "#item::before { top: -100% }" });
  await drag(page, "item", "text", 0.1);
  await expect(page.locator("#text")).toHaveAttribute("data-layer-drop", "before");
  await page.mouse.up();
  expect(await order(page, "frame")).toEqual(["item", "text"]);
});

test("dropping below the rows moves a child to the end of the tree", async ({ page }) => {
  const tree = page.locator("#tree");
  await tree.evaluate(el => { el.style.height = "240px"; });
  const box = (await tree.boundingBox())!;
  await page.getByText("Text", { exact: true }).hover();
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 210);
  await page.mouse.up();
  expect(await order(page)).toEqual(["frame", "item", "empty", "disabled", "text"]);
  expect(await moves(page)).toEqual([["reorder", "text", "frame", 0, "tree", 4]]);
});

test("a held drag scrolls to more rows and stops on cancellation", async ({ page }) => {
  const tree = page.locator("#tree");
  await tree.evaluate(el => {
    el.style.cssText = "height:150px; width:260px; overflow:auto";
    for (let i = 0; i < 20; i++) {
      el.insertAdjacentHTML("beforeend", `<fig-layer label="Extra ${i}"></fig-layer>`);
    }
  });
  const box = (await tree.boundingBox())!;
  await page.getByText("Item", { exact: true }).hover();
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + box.height - 6);
  await expect.poll(() => tree.evaluate(el => el.scrollTop)).toBeGreaterThan(48);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  const offset = await tree.evaluate(el => el.scrollTop);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(tree).toHaveJSProperty("scrollTop", offset);
  await expect(page.locator("[data-layer-drop], [data-layer-dragging]")).toHaveCount(0);
  expect(await moves(page)).toEqual([]);
});
