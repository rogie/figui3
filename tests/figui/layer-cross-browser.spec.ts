import { expect, test, type Page } from "@playwright/test";
import { bootFigFixture, collectPageErrors } from "./helpers";

async function events(page: Page) {
  return page
    .locator("#fixture-root")
    .evaluate((root) => JSON.parse(root.dataset.events ?? "[]"));
}

let errors: ReturnType<typeof collectPageErrors>;
test.afterEach(() => {
  expect(errors.pageErrors).toEqual([]);
  expect(errors.consoleErrors).toEqual([]);
});

test.beforeEach(async ({ page }) => {
  errors = collectPageErrors(page);
  await bootFigFixture(page);
  await page.locator("#fixture-root").evaluate((root) => {
    root.innerHTML = `
      <div role="tree" aria-label="Layers" style="width:240px">
        <fig-layer label="Cover" value="cover" open selected id="cover">
          <fig-icon slot="leading" name="globe" size="small"></fig-icon>
          <button slot="trailing">Action</button>
          <fig-layer label="Photo" value="photo" id="photo" visible="false" locked>
            <fig-icon slot="leading" name="globe" size="small"></fig-icon>
          </fig-layer>
          <fig-layer id="title" value="title">
            <div class="fig-layer-row">
              <label>Title</label>
              <div class="fig-layer-actions"><button>Edit</button></div>
            </div>
          </fig-layer>
        </fig-layer>
        <fig-layer id="other" label="Other" selected></fig-layer>
      </div>`;
    const events: unknown[] = [];
    for (const name of [
      "activate",
      "change",
      "openchange",
      "visibilitychange",
      "lockchange",
    ]) {
      root.addEventListener(name, (event) => {
        events.push([
          name,
          (event.target as HTMLElement).id,
          (event as CustomEvent).detail,
          event.composed,
        ]);
        root.dataset.events = JSON.stringify(events);
      });
    }
  });
});

test("component colors reach nested layers and respect each row's state", async ({ page }) => {
  await page.locator("#fixture-root").evaluate((root) => {
    root.style.setProperty("--figma-color-text-component", "rgb(110, 30, 190)");
    root.style.setProperty("--figma-color-icon-component", "rgb(120, 40, 200)");
    root.style.setProperty("--figma-color-text-component-tertiary", "rgb(180, 130, 220)");
    root.style.setProperty("--figma-color-icon-component-tertiary", "rgb(190, 140, 230)");
    root.style.setProperty("--figma-color-text-disabled", "rgb(130, 130, 130)");
  });
  const cover = page.locator("#cover");
  const label = cover.locator('[part="label"]').first();
  const icon = cover.locator(':scope > fig-icon[slot="leading"]');
  const chevron = cover.locator('[part="chevron"]').first();
  const title = page.locator("#title label");
  await expect(cover).toHaveJSProperty("variant", "default");
  await cover.evaluate((el) => { (el as HTMLElementTagNameMap["fig-layer"]).variant = "component"; });
  await expect(cover).toHaveAttribute("variant", "component");
  await expect(label).toHaveCSS("color", "rgb(110, 30, 190)");
  await expect(icon).toHaveCSS("color", "rgb(120, 40, 200)");
  await expect(chevron).toHaveCSS("background-color", "rgb(120, 40, 200)");
  await cover.evaluate((el) => el.removeAttribute("selected"));
  await expect(chevron).toHaveCSS("background-color", "rgb(120, 40, 200)");
  await expect(title).toHaveCSS("color", "rgb(110, 30, 190)");
  await expect(page.locator("#photo [part=label]")).toHaveCSS("color", "rgb(180, 130, 220)");
  await expect(page.locator("#photo fig-icon[slot=leading]")).toHaveCSS("color", "rgb(190, 140, 230)");
  await page.locator("#title").evaluate((el) => {
    el.setAttribute("open", "");
    el.setAttribute("selected", "");
    el.insertAdjacentHTML("beforeend", '<fig-layer id="caption" label="Caption"></fig-layer>');
  });
  const caption = page.locator("#caption [part=label]");
  await expect(caption).toHaveCSS("color", "rgb(110, 30, 190)");
  await expect(page.locator("#title .fig-layer-chevron")).toHaveCSS("background-color", "rgb(120, 40, 200)");
  await expect(page.locator("#other [part=label]")).not.toHaveCSS("color", "rgb(110, 30, 190)");
  await cover.evaluate((el) => el.setAttribute("visible", "false"));
  await expect(label).toHaveCSS("color", "rgb(180, 130, 220)");
  await expect(icon).toHaveCSS("color", "rgb(190, 140, 230)");
  await expect(chevron).toHaveCSS("background-color", "rgb(120, 40, 200)");
  await cover.evaluate((el) => el.setAttribute("disabled", ""));
  await expect(label).toHaveCSS("color", "rgb(130, 130, 130)");
  await expect(chevron).toHaveCSS("background-color", await icon.evaluate((el) => getComputedStyle(el).color));
  await cover.evaluate((el) => { (el as HTMLElementTagNameMap["fig-layer"]).variant = "default"; });
  await expect(cover).not.toHaveAttribute("variant");
  await expect(cover).toHaveJSProperty("variant", "default");
  await expect(caption).not.toHaveCSS("color", "rgb(110, 30, 190)");
  await page.locator("#title").evaluate((el) => el.setAttribute("variant", "component"));
  await expect(caption).toHaveCSS("color", "rgb(110, 30, 190)");
});

test("layer carets stay visible without hover or focus on branches only", async ({
  page,
}) => {
  await page.mouse.move(1, 1);
  const cover = page.locator("#cover");
  const title = page.locator("#title");
  await expect(cover.getByRole("button", { name: "Collapse layer" })).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(page.locator('#photo [part="chevron"]')).toBeHidden();
  await expect(title.locator(".fig-layer-chevron")).toBeHidden();
  await title.evaluate((el) => {
    const child = document.createElement("fig-layer");
    child.setAttribute("label", "Subtitle");
    el.append(child);
  });
  await expect(title.getByRole("button", { name: "Expand layer" })).toHaveCSS(
    "opacity",
    "1",
  );
});

test("layer selection stays within one root and actions never activate rows", async ({
  page,
}) => {
  const cover = page.locator("#cover");
  const photo = page.locator("#photo");
  await expect(cover).toHaveAccessibleName("Cover");
  await expect(photo).toHaveAccessibleName("Photo");
  await expect(photo).toHaveAccessibleDescription("Locked, Hidden");
  await expect(photo).not.toHaveAttribute("aria-expanded");
  await page.getByText("Action", { exact: true }).click();
  await page.getByText("Edit", { exact: true }).click();
  expect(await events(page)).toEqual([]);
  await photo.locator('fig-icon[slot="leading"]').click();
  await expect(photo).toBeFocused();
  await expect(photo).toHaveAttribute("aria-selected", "true");
  await expect(cover).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("#other")).toHaveAttribute("aria-selected", "true");
  await photo.getByText("Photo").click();
  await page.locator("#title label").click();
  expect(await events(page)).toEqual([
    ["activate", "photo", { value: "photo" }, true],
    ["change", "photo", { selected: true, value: "photo" }, true],
    ["activate", "photo", { value: "photo" }, true],
    ["activate", "title", { value: "title" }, true],
    ["change", "title", { selected: true, value: "title" }, true],
  ]);
});

test("layer keyboard focus, actions, disclosure and collapse remain independent", async ({
  page,
}) => {
  const cover = page.locator("#cover");
  const photo = page.locator("#photo");
  await page.keyboard.press("Tab");
  await expect(cover).toBeFocused();
  await expect(cover).toHaveCSS("outline-style", "none");
  await expect(cover.locator('[part="row"]').first()).toHaveCSS(
    "outline-style",
    "solid",
  );
  await expect(cover.locator('[part="actions"]').first()).toHaveCSS(
    "opacity",
    "1",
  );
  await cover.press("ArrowRight");
  await expect(photo).toBeFocused();
  await page.keyboard.press("Space");
  await expect(photo).toHaveAttribute("aria-selected", "true");
  await cover.evaluate((el) => el.setAttribute("open", "false"));
  await expect(cover).toBeFocused();
  await expect(photo).toBeHidden();
  await cover.getByRole("button", { name: "Expand layer" }).click();
  await expect(photo).toBeVisible();
  await photo.press("ArrowLeft");
  await expect(cover).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await events(page)).toEqual([
    ["activate", "photo", { value: "photo" }, true],
    ["change", "photo", { selected: true, value: "photo" }, true],
    ["openchange", "cover", { open: false }, true],
    ["openchange", "cover", { open: true }, true],
    ["activate", "cover", { value: "cover" }, true],
    ["change", "cover", { selected: true, value: "cover" }, true],
  ]);
});

test("layer controlled selection, disabled state and silent property writes", async ({
  page,
}) => {
  const photo = page.locator("#photo");
  await page
    .locator("#cover")
    .evaluate((el) => el.setAttribute("auto-select", "false"));
  await photo.press("Enter");
  await expect(photo).toHaveAttribute("aria-selected", "false");
  await photo.evaluate((el) => {
    Object.assign(el, {
      selected: true,
      label: "Image",
      value: "image",
      disabled: true,
    });
    el.click();
  });
  await expect(photo).toHaveAttribute("tabindex", "-1");
  await expect(photo).toHaveAccessibleName("Image");
  await expect(photo).toHaveAttribute("aria-selected", "true");
  await photo.evaluate((el) => {
    Object.assign(el, { disabled: false, visible: true, locked: false });
  });
  await expect(photo).toHaveAttribute("tabindex", "0");
  await expect(photo).not.toHaveAttribute("aria-description");
  expect(await events(page)).toEqual([
    ["activate", "photo", { value: "photo" }, true],
    ["visibilitychange", "photo", { visible: true }, true],
    ["lockchange", "photo", { locked: false }, true],
  ]);
});

test("layer row replacement and reconnection keep one disclosure and one activation", async ({
  page,
}) => {
  const title = page.locator("#title");
  await title.evaluate((el) => {
    const parent = el.parentElement!;
    el.remove();
    el.innerHTML =
      '<div class="fig-layer-row"><label>Updated</label></div><fig-layer label="Nested"></fig-layer>';
    parent.append(el);
    el.querySelector("label")!.textContent = "Name";
  });
  await expect(title).toHaveAccessibleName("Name");
  await title.locator(".fig-layer-chevron").click();
  await expect(title.getByText("Nested")).toBeVisible();
  await title.evaluate((el) => el.querySelector("fig-layer")!.remove());
  await expect(title).not.toHaveAttribute("aria-expanded");
  await title.locator("label").click();
  expect(await events(page)).toEqual([
    ["openchange", "title", { open: true }, true],
    ["activate", "title", { value: "title" }, true],
    ["change", "title", { selected: true, value: "title" }, true],
  ]);
});

test("layer selection encloses the caret and aligns with the nested fill", async ({
  page,
}) => {
  const cover = page.locator("#cover");
  const target = cover.locator('[part="target"]').first();
  const row = cover.locator('[part="row"]').first();
  await expect(target).toHaveCSS("height", "28px");
  await expect(row).toHaveCSS("height", "24px");
  await expect(row).toHaveCSS("width", "224px");
  const left = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => el.getBoundingClientRect().left);
  const start = await left("#cover");
  expect((await left('#cover [part="row"]')) - start).toBe(8);
  expect((await left('#cover [part="chevron"]')) - start).toBe(12);
  expect((await left("#cover > fig-icon")) - start).toBe(28);
  expect((await left('#cover [part="label"]')) - start).toBe(52);
  expect((await left("#photo > fig-icon")) - start).toBe(52);
  expect((await left('#photo [part="label"]')) - start).toBe(76);
  expect((await left("#title .fig-layer-row")) - start).toBe(8);
  expect((await left("#title .fig-layer-chevron")) - start).toBe(36);
  expect(
    await cover.evaluate((el) => getComputedStyle(el, "::before").left),
  ).toBe("8px");
  const fill = await cover.evaluate(
    (el) => getComputedStyle(el, "::before").backgroundColor,
  );
  expect(fill).not.toBe("rgba(0, 0, 0, 0)");
  await expect(page.locator("#photo")).toHaveAttribute(
    "aria-selected",
    "false",
  );
  const box = await target.boundingBox();
  await page.mouse.click(box!.x + 90, box!.y + 1);
  expect(await events(page)).toEqual([
    ["activate", "cover", { value: "cover" }, true],
  ]);
});

test("layer cancellation and disabled rows preserve selection and authored focus order", async ({
  page,
}) => {
  const title = page.locator("#title");
  await title.evaluate((el) => {
    el.tabIndex = -1;
    el.setAttribute("disabled", "");
    el.click();
  });
  await expect(title).toHaveAttribute("aria-disabled", "true");
  await title.evaluate((el) => {
    el.removeAttribute("disabled");
    el.addEventListener("activate", (event) => event.preventDefault(), {
      once: true,
    });
  });
  await expect(title).toHaveAttribute("tabindex", "-1");
  await title.locator("label").click();
  await expect(title).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("#cover")).toHaveAttribute("aria-selected", "true");
  expect(await events(page)).toEqual([
    ["activate", "title", { value: "title" }, true],
  ]);
});

test("layer icon toggles update only their own state by mouse and keyboard", async ({
  page,
}) => {
  const photo = page.locator("#photo");
  const lock = photo.getByRole("button", { name: "Toggle layer locking" });
  const eye = photo.getByRole("button", { name: "Toggle layer visibility" });
  for (const button of [lock, eye]) {
    await expect(button).toHaveAttribute("type", "toggle");
    await expect(button).toHaveAttribute("icon", "");
    await expect(button).toHaveCSS("width", "24px");
    await expect(button).toHaveCSS("height", "24px");
    await expect(button).toHaveCSS("opacity", "1");
  }
  await expect(lock).toHaveAttribute("aria-pressed", "true");
  await expect(eye).toHaveAttribute("aria-pressed", "false");
  await lock.locator("fig-icon").click();
  await expect(photo).not.toHaveAttribute("locked");
  await expect(lock.locator("fig-icon")).toHaveAttribute("name", "unlocked");
  await eye.click();
  await expect(photo).toHaveAttribute("visible", "true");
  await expect(eye.locator("fig-icon")).toHaveAttribute("name", "visible");
  await page.mouse.move(1, 1);
  await lock.press("Space");
  await expect(lock).toBeFocused();
  await expect(lock.locator("fig-icon")).toHaveAttribute("name", "locked");
  await eye.press("Enter");
  await expect(eye).toBeFocused();
  await expect(eye.locator("fig-icon")).toHaveAttribute("name", "hidden");
  await expect(photo).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("#cover")).toHaveAttribute("aria-selected", "true");
  expect(await events(page)).toEqual([
    ["lockchange", "photo", { locked: false }, true],
    ["visibilitychange", "photo", { visible: true }, true],
    ["lockchange", "photo", { locked: true }, true],
    ["visibilitychange", "photo", { visible: false }, true],
  ]);
});

test("lock and visibility stay together at the scroll edge of wide layer rows", async ({ page }) => {
  const tree = page.locator("#fixture-root fig-layer-tree");
  await page.locator("#fixture-root").evaluate(root => {
    root.innerHTML = `
      <fig-layer-tree style="width: 180px; overflow: auto">
        <fig-layer style="width: 480px" label="Parent" open selected>
          <fig-layer id="nested" label="${"Long name ".repeat(10)}" locked visible="false"></fig-layer>
        </fig-layer>
        <fig-layer id="authored" style="width: 480px" locked visible="false">
          <div class="fig-layer-row"><label>${"Long name ".repeat(10)}</label></div>
        </fig-layer>
      </fig-layer-tree>`;
  });
  for (const offset of [0, 150, 300]) {
    await tree.evaluate((el, x) => { el.scrollLeft = x; }, offset);
    await expect(tree).toHaveJSProperty("scrollLeft", offset);
    for (const id of ["nested", "authored"]) {
      const row = page.locator(`#${id}`);
      const lock = (await row.locator('[data-action="locked"]').boundingBox())!;
      const eye = (await row.locator('[data-action="visible"]').boundingBox())!;
      const box = (await tree.boundingBox())!;
      expect(lock.x + lock.width).toBe(eye.x);
      expect(eye.x + eye.width).toBe(box.x + box.width - 8);
      expect(lock.y).toBe(eye.y);
    }
  }
  await tree.evaluate(el => { el.scrollLeft = 0; });
  const nested = page.locator("#nested");
  await nested.locator('[data-action="locked"]').click();
  await nested.locator('[data-action="visible"]').click();
  await expect(nested).toHaveJSProperty("locked", false);
  await expect(nested).toHaveJSProperty("visible", true);
  await expect(tree).toHaveJSProperty("scrollLeft", 0);
});

test("only visible utilities take space, including during keyboard navigation", async ({ page }) => {
  const row = page.locator("#other");
  const actions = row.locator('[slot="toggles"]');
  const label = row.locator("label");
  const width = (await label.boundingBox())!.width;
  const checkSpace = async (used: number) => {
    await expect(actions).toHaveCSS("width", `${used}px`);
    expect((await label.boundingBox())!.width).toBeCloseTo(width - used);
  };
  await checkSpace(0);
  await label.hover();
  await checkSpace(48);
  await page.mouse.move(1, 1);
  await checkSpace(0);
  await row.focus();
  for (const name of ["Toggle layer locking", "Toggle layer visibility"]) {
    await page.keyboard.press("Tab");
    await expect(row.getByRole("button", { name })).toBeFocused();
    await checkSpace(24);
  }
  await row.focus();
  await row.evaluate(el => el.setAttribute("locked", ""));
  await checkSpace(24);
  await row.evaluate(el => el.setAttribute("visible", "false"));
  await checkSpace(48);
  await row.evaluate(el => el.removeAttribute("locked"));
  await checkSpace(24);
  await row.evaluate(el => el.removeAttribute("visible"));
  await checkSpace(0);
});

test("explicit locks take precedence over inherited lock dots", async ({ page }) => {
  await page.locator("#other").evaluate(el => {
    el.innerHTML = `
      <fig-layer id="branch" locked open>
        <div class="fig-layer-row"><label>Branch</label></div>
        <fig-layer id="leaf" label="Leaf" visible="false"></fig-layer>
      </fig-layer>
      <fig-layer id="sibling" label="Sibling" locked="false"></fig-layer>`;
    el.setAttribute("open", "");
  });
  const lock = (id: string) => page.locator(
    `#${id} > [slot="toggles"] [data-action="locked"], #${id} > .fig-layer-row [data-action="locked"]`,
  );
  const icon = (id: string) => lock(id).locator("fig-icon");
  await expect(icon("branch")).toHaveAttribute("name", "locked");
  await expect(icon("leaf")).toHaveAttribute("name", "locked-child");
  const before = await events(page);
  await page.getByText("Other", { exact: true }).hover();
  await lock("other").click();
  await page.mouse.move(1, 1);
  await expect(icon("other")).toHaveAttribute("name", "locked");
  for (const id of ["branch", "leaf", "sibling"]) {
    await expect(icon(id)).toHaveAttribute("name", id === "branch" ? "locked" : "locked-child");
    await expect(icon(id)).toHaveCSS("mask-image", /url\(/);
    await expect(lock(id)).toHaveCSS("opacity", "1");
    await expect(lock(id)).toHaveAttribute("aria-pressed", String(id === "branch"));
  }
  await expect(page.locator("#branch")).toHaveAccessibleDescription("Locked");
  await expect(page.locator("#leaf")).toHaveAccessibleDescription("Locked by parent, Hidden");
  await page.locator("#branch label").first().hover();
  await lock("branch").click();
  await expect(icon("branch")).toHaveAttribute("name", "locked-child");
  await expect(page.locator("#branch")).toHaveAccessibleDescription("Locked by parent");
  await lock("branch").click();
  await expect(icon("branch")).toHaveAttribute("name", "locked");
  await page.locator("#other").evaluate(el => el.setAttribute("locked", "false"));
  await expect(icon("branch")).toHaveAttribute("name", "locked");
  await expect(icon("leaf")).toHaveAttribute("name", "locked-child");
  await expect(icon("sibling")).toHaveAttribute("name", "unlocked");
  await expect(lock("sibling")).toHaveCSS("opacity", "0");
  expect(await events(page)).toEqual([
    ...before,
    ["lockchange", "other", { locked: true }, true],
    ["lockchange", "branch", { locked: false }, true],
    ["lockchange", "branch", { locked: true }, true],
    ["lockchange", "other", { locked: false }, true],
  ]);
  await page.locator("#leaf").evaluate(el => el.closest("#other")!.append(el));
  await expect(icon("leaf")).toHaveAttribute("name", "unlocked");
  await expect(page.locator("#leaf")).toHaveAccessibleDescription("Hidden");
});

for (const action of ["locked", "visible"] as const) {
  test(`standalone ${action} controls only toggle individually`, async ({ page }) => {
    const source = page.locator(`#photo fig-button[data-action="${action}"]`);
    const destination = page.locator(`#other fig-button[data-action="${action}"]`);
    const start = (await source.boundingBox())!;
    const end = (await destination.boundingBox())!;
    await page.mouse.move(start.x + 12, start.y + 12);
    await page.mouse.down();
    await page.mouse.move(end.x + 12, end.y + 12, { steps: 6 });
    await page.mouse.up();
    expect(await events(page)).toEqual([]);
    await source.click();
    await expect(source).toHaveAttribute("aria-pressed", String(action === "visible"));
    await source.press("Space");
    await expect(source).toHaveAttribute("aria-pressed", String(action === "locked"));
  });

  test(`dragging ${action} sweeps nested layers once in either direction`, async ({ page }) => {
    await page.locator("#fixture-root").evaluate(root => {
      root.innerHTML = `
        <fig-layer-tree style="width:240px">
          <fig-layer id="start" label="Start" open selected>
            <fig-layer id="middle"><div class="fig-layer-row"><label>Middle</label></div></fig-layer>
            <fig-layer id="disabled" label="Disabled" disabled></fig-layer>
            <fig-layer id="custom" label="Custom" actions="false"></fig-layer>
            <fig-layer id="already" label="Already" locked visible="false"></fig-layer>
          </fig-layer>
          <fig-layer id="end" label="End"></fig-layer>
        </fig-layer-tree>
        <fig-layer-tree style="width:240px">
          <fig-layer id="outside" label="Outside"></fig-layer>
        </fig-layer-tree>`;
    });
    const before = await events(page);
    const target = (id: string) => page.locator(`#${id} > [slot="toggles"] fig-button[data-action="${action}"]`);
    const point = async (id: string) => {
      const box = (await target(id).boundingBox())!;
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const start = await point("start");
    const end = await point("end");
    const outside = await point("outside");
    const value = action === "locked";
    const type = value ? "lockchange" : "visibilitychange";
    const changes = (ids: string[], state: boolean) =>
      ids.map(id => [type, id, { [action]: state }, true]);

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(outside.x, outside.y);
    const forward = [...before, ...changes(["start", "middle", "end"], value)];
    expect(await events(page)).toEqual(forward);
    await page.mouse.move(start.x, start.y, { steps: 12 });
    await page.mouse.up();
    expect(await events(page)).toEqual(forward);
    await expect(target("start")).toHaveAttribute("aria-pressed", String(value));

    await page.mouse.move(end.x, end.y);
    await page.mouse.down();
    await page.mouse.move(start.x, start.y);
    await page.mouse.up();
    expect(await events(page)).toEqual([
      ...forward,
      ...changes(["end", "already", "middle", "start"], !value),
    ]);
    await page.mouse.move(1, 1);
    for (const button of await page.locator('#end > [slot="toggles"] fig-button').all()) {
      await expect(button).toHaveCSS("opacity", "0");
    }
    await expect(page.locator("#start")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#start")).toHaveAttribute("aria-expanded", "true");
    await page.locator("#end").hover();
    await target("end").click();
    await expect(target("end")).toHaveAttribute("aria-pressed", String(value));
  });
}

test("the lock follows row hover and lock state without sticking after a click", async ({ page }) => {
  const layer = page.locator("#other");
  const lock = layer.getByRole("button", { name: "Toggle layer locking" });
  await layer.getByText("Other").hover();
  await expect(lock).toHaveCSS("opacity", "1");
  await lock.click();
  await page.mouse.move(1, 1);
  await expect(layer).toHaveAttribute("locked", "");
  await expect(lock).toHaveCSS("opacity", "1");

  await lock.click();
  await expect(layer).not.toHaveAttribute("locked");
  await expect(lock).toHaveCSS("opacity", "1");
  await page.mouse.move(1, 1);
  await expect(lock).toHaveCSS("opacity", "0");

  await layer.focus();
  await page.keyboard.press("Tab");
  await expect(lock).toBeFocused();
  await expect(lock).toHaveCSS("opacity", "1");
  await page.keyboard.press("Tab");
  await expect(lock).toHaveCSS("opacity", "0");
  const eye = layer.getByRole("button", { name: "Toggle layer visibility" });
  await expect(eye).toBeFocused();
  await expect(eye).toHaveCSS("opacity", "1");
});

test("layer toggles reflect external writes, disable, reconnect and yield to custom actions", async ({
  page,
}) => {
  const other = page.locator("#other");
  const toggles = other.locator("fig-button");
  await expect(toggles).toHaveCount(2);
  await expect(toggles.first()).toHaveCSS("opacity", "0");
  await other.hover();
  await expect(toggles.first()).toHaveCSS("opacity", "1");
  await other.evaluate((el) => {
    Object.assign(el, { locked: true, visible: false, disabled: true });
    const parent = el.parentElement!;
    el.remove();
    parent.append(el);
    el.querySelectorAll("fig-button").forEach((button) =>
      (button as HTMLElement).click(),
    );
  });
  await expect(toggles).toHaveCount(2);
  await expect(toggles.first()).toHaveAttribute("aria-pressed", "true");
  await expect(toggles.last()).toHaveAttribute("aria-pressed", "false");
  await expect(toggles.first()).toHaveAttribute("aria-disabled", "true");
  expect(await events(page)).toEqual([
    ["lockchange", "other", { locked: true }, true],
    ["visibilitychange", "other", { visible: false }, true],
  ]);
  await other.evaluate((el) =>
    Object.assign(el, { actions: false, disabled: false }),
  );
  await expect(toggles).toHaveCount(0);
  await other.evaluate((el) => el.removeAttribute("actions"));
  await expect(toggles).toHaveCount(2);
  await expect(page.locator("#title fig-button")).toHaveCount(0);
  await expect(
    page.locator('#cover > [data-generated="layer-actions"]'),
  ).toHaveCount(0);
});

test("generated and authored names fade only when they overflow", async ({ page }) => {
  const longName = "Lake Como from the mountains at sunset".repeat(3);
  const supportsFade = await page.evaluate(() => CSS.supports("animation-timeline: scroll(self inline)"));
  for (const id of ["photo", "title"]) {
    const layer = page.locator(`#${id}`);
    const label = layer.locator("label");
    const fadeWidth = () => label.evaluate(el =>
      getComputedStyle(el).getPropertyValue("--fig-overflow-fade-right").trim(),
    );
    await layer.evaluate((el, name) => {
      const authored = el.querySelector("label");
      if (authored) authored.textContent = name;
      else el.setAttribute("label", name);
    }, longName);
    await expect(label).toHaveClass(/\bfig-overflow-fade-right\b/);
    await expect(label).toHaveText(longName);
    await expect(label).toHaveCSS("white-space", "nowrap");
    await expect(label).toHaveCSS("text-overflow", "clip");
    if (supportsFade) {
      await expect(label).toHaveCSS("mask-image", /linear-gradient/);
      await expect.poll(fadeWidth).toMatch(/^[1-9]/);
    }
    await layer.press("F2");
    const editor = layer.getByRole("textbox");
    await expect(editor).toHaveValue(longName);
    await editor.fill("Lake");
    await editor.press("Enter");
    await expect(label).toHaveText("Lake");
    if (supportsFade) await expect.poll(fadeWidth).toBe("0px");
  }
});

test("double-click renames a nested authored label and emits one committed change", async ({ page }) => {
  const title = page.locator("#title");
  const label = title.locator("label");
  await label.dblclick();
  const input = title.getByRole("textbox", { name: "Layer name" });
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("Title");
  await expect(label).toBeHidden();
  await expect(title.locator(".fig-layer-row")).toHaveCSS("height", "24px");
  const before = await events(page);
  await page.keyboard.type("Lake <Como>");
  await input.press("Enter");
  await expect(input).toHaveCount(0);
  await expect(title).toBeFocused();
  await expect(label).toHaveText("Lake <Como>");
  await expect(title).toHaveAccessibleName("Lake <Como>");
  await expect(title).toHaveAttribute("value", "title");
  await expect(title.getByRole("button", { name: "Edit" })).toBeVisible();
  await expect(page.locator("#cover")).toHaveAccessibleName("Cover");
  expect(await events(page)).toEqual([
    ...before,
    ["change", "title", { value: "title", selected: true, label: "Lake <Como>", previousLabel: "Title" }, true],
  ]);
});

test("renaming uses a standard text field and reclaims both toggle buttons' space", async ({ page }) => {
  await page.locator("#other").evaluate(el => {
    el.insertAdjacentHTML("afterbegin", '<div class="fig-layer-row"><fig-icon class="fig-layer-icon" name="globe" size="small"></fig-icon><label>Other</label></div>');
    el.insertAdjacentHTML("afterend", "<fig-input-text id='standard'></fig-input-text>");
  });
  const standard = await page.locator("#standard").evaluate(el => {
    const { height, borderRadius } = getComputedStyle(el);
    return { height, borderRadius };
  });
  for (const [id, key] of [["photo", "Escape"], ["other", "Enter"]]) {
    const layer = page.locator(`#${id}`);
    const label = layer.locator("label");
    const actions = layer.locator('[data-generated="layer-actions"]');
    await label.hover();
    await expect(actions).toHaveCSS("width", "48px");
    const initial = (await label.boundingBox())!;
    await label.dblclick();
    const editor = layer.locator("fig-input-text");
    await expect(editor).toHaveCSS("height", standard.height);
    await expect(editor).toHaveCSS("border-radius", standard.borderRadius);
    await expect(actions).toBeHidden();
    const field = (await editor.boundingBox())!;
    const row = (await layer.locator('.fig-layer-row, [part="row"]').boundingBox())!;
    const icon = (await layer.locator('fig-icon[slot="leading"], .fig-layer-icon').boundingBox())!;
    expect(field.x).toBeCloseTo(icon.x + icon.width, 1);
    expect(field.width).toBeGreaterThanOrEqual(initial.width + 48);
    expect(field.x + field.width).toBeCloseTo(row.x + row.width, 1);
    await editor.getByRole("textbox").fill("Updated");
    await page.keyboard.press(key);
    await expect(actions).toBeVisible();
    await expect(actions.locator("fig-button")).toHaveCount(2);
    await expect(label).toHaveText(key === "Escape" ? "Photo" : "Updated");
    expect((await label.boundingBox())!.x).toBeCloseTo(initial.x, 1);
  }
  await expect(page.locator("#photo")).toHaveJSProperty("locked", true);
  await expect(page.locator("#photo")).toHaveJSProperty("visible", false);
});

test("generated names save on blur, cancel on Escape and ignore empty or unchanged edits", async ({ page }) => {
  const layer = page.locator("#other");
  const input = layer.getByRole("textbox");
  await layer.getByText("Other").dblclick();
  await input.fill("  New name  ");
  await page.locator("#title label").click();
  await expect(page.locator("#title")).toBeFocused();
  await expect(layer).toHaveAttribute("label", "New name");
  await expect(layer).toHaveAccessibleName("New name");
  for (const [draft, key] of [["Discard", "Escape"], ["  ", "Enter"], ["New name", "Enter"]]) {
    await layer.press("F2");
    await expect(input).toBeFocused();
    await input.fill(draft);
    await input.press(key);
    await expect(layer).toBeFocused();
    await expect(layer).toHaveJSProperty("label", "New name");
  }
  expect((await events(page)).filter(([type, id]: string[]) => type === "change" && id === "other")).toEqual([
    ["change", "other", { value: "", selected: true, label: "New name", previousLabel: "Other" }, true],
  ]);
});

test("renaming ignores actions, disabled and read-only rows and discards stale edits", async ({ page }) => {
  const layer = page.locator("#other");
  const input = layer.getByRole("textbox");
  await page.getByText("Edit", { exact: true }).dblclick();
  await page.locator("#photo > fig-icon").dblclick();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await layer.evaluate(el => el.setAttribute("renamable", "false"));
  await layer.getByText("Other").dblclick();
  await layer.press("F2");
  await expect(input).toHaveCount(0);
  await layer.evaluate(el => el.removeAttribute("renamable"));
  await layer.press("F2");
  await input.fill("Stale");
  await layer.evaluate(el => el.setAttribute("label", "External"));
  await expect(input).toHaveCount(0);
  await layer.press("F2");
  await input.fill("Stale again");
  await layer.evaluate(el => el.setAttribute("disabled", ""));
  await expect(input).toHaveCount(0);
  await layer.locator("label").dispatchEvent("dblclick");
  await expect(input).toHaveCount(0);
  await expect(layer).toHaveAccessibleName("External");
});

test("hiding a layer only dims its name and leading icon", async ({ page }) => {
  const layer = page.locator("#photo");
  const colors = () => layer.evaluate(el => {
    const color = (node: Element) => getComputedStyle(node).color;
    return {
      name: color(el.shadowRoot!.querySelector("label")!),
      icon: color(el.querySelector('[slot="leading"]')!),
      actions: Array.from(el.querySelectorAll("fig-button fig-icon"), color),
    };
  });
  for (const variant of ["default", "component"]) {
    await page.locator("#cover").evaluate((el, v) => el.setAttribute("variant", v), variant);
    await layer.evaluate(el => el.setAttribute("visible", "true"));
    const visible = await colors();
    await layer.evaluate(el => el.setAttribute("visible", "false"));
    const hidden = await colors();
    expect(hidden.name).not.toBe(visible.name);
    expect(hidden.icon).not.toBe(visible.icon);
    expect(hidden.actions).toHaveLength(2);
    expect(hidden.actions).toEqual(visible.actions);
  }
});

test("layer action tooltips describe the toggle on hover", async ({ page }) => {
  for (const name of ["Toggle layer locking", "Toggle layer visibility"]) {
    await page.locator("#photo").getByRole("button", { name }).hover();
    const tooltip = page.locator('dialog[variant="tooltip"]').filter({ hasText: name });
    await expect(tooltip).toBeVisible();
    await page.mouse.move(1, 1);
    await expect(tooltip).toBeHidden();
  }
});
