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
  await expect(chevron).toHaveCSS("background-color", "rgb(190, 140, 230)");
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
  const lock = photo.getByRole("button", { name: "Lock layer" });
  const eye = photo.getByRole("button", { name: "Toggle visibility" });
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
