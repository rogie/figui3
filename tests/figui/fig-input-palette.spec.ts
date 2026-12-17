import { expect, test } from "@playwright/test";
import { extendedTest } from "./extended";
import { bootFigFixture } from "./helpers";

extendedTest("uses the inline palette editor when available and forwards its edits", async ({ page }) => {
  await bootFigFixture(page);
  await page.locator("#fixture-root").evaluate((root) => {
    root.innerHTML = `
      <fig-field>
        <label>Palette</label>
        <fig-input-palette min="1" max="3" value='["#0D99FF","#14AE5C"]' full></fig-input-palette>
      </fig-field>`;
    const palette = root.querySelector("fig-input-palette")!;
    const events: string[] = [];
    for (const type of ["input", "change"]) {
      palette.addEventListener(type, (event) => {
        events.push(event.target === palette ? type : "nested");
      });
    }
    Object.assign(palette, { events });
  });
  const palette = page.locator("fig-input-palette");
  const editor = palette.locator("fig-palette-editor");
  const addButton = palette.locator(":scope > fig-tooltip > .palette-add-btn");
  await expect(editor).toHaveCount(0);
  await expect(addButton).toBeVisible();
  await palette.getByRole("button", { name: "Edit palette colors" }).click();
  await expect(palette.locator(".palette-colors-expanded > fig-input-color")).toHaveCount(2);

  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
  await expect(editor).toBeVisible();
  const row = editor.locator("fig-reorder > fig-property").first();
  await expect(row).toHaveCSS("--fig-property-left-padding", "0px");
  await expect(row).toHaveCSS("--fig-property-right-padding", "0px");
  const removeButton = editor.getByRole("button", { name: "Remove color 1" });
  await expect(removeButton).toBeVisible();
  const addBox = (await addButton.boundingBox())!;
  const removeBox = (await removeButton.boundingBox())!;
  expect(removeBox.x + removeBox.width / 2).toBeCloseTo(addBox.x + addBox.width / 2, 1);
  const color = row.locator("fig-input-color");
  await color.locator("fig-input-text input").focus();
  await expect(color).toHaveCSS("outline-style", "solid");
  const focusClearance = await color.evaluate((element) => {
    const viewport = element.closest("fig-reorder")!.getBoundingClientRect();
    const control = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      available: control.left - viewport.left,
      required: parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset),
    };
  });
  expect(focusClearance.available).toBeGreaterThanOrEqual(focusClearance.required);
  await expect(editor).toHaveAttribute("min", "1");
  await expect(editor).toHaveAttribute("max", "3");
  await expect(palette.locator(".palette-colors-expanded > fig-input-color")).toHaveCount(0);
  await expect(addButton).toBeVisible();
  await expect(editor.locator(".fig-palette-editor-add")).toBeHidden();
  const swatch = palette.locator("fig-swatch.palette-colors");
  const before = await swatch.getAttribute("background");
  await addButton.click();
  await expect(editor.locator("fig-input-color")).toHaveCount(3);
  await expect(addButton).toHaveAttribute("disabled", "");
  await expect(swatch).not.toHaveAttribute("background", before!);
  expect(await palette.evaluate((element) => Reflect.get(element, "events"))).toEqual(["input", "change"]);
  expect(await palette.evaluate((element) => Reflect.get(element, "value"))).toHaveLength(3);

  await palette.evaluate((element) => {
    element.setAttribute("value", '["#0D99FF","#14AE5C"]');
    element.removeAttribute("open");
  });
  await expect(addButton).not.toHaveAttribute("disabled");
  await addButton.click();
  await expect(editor).toBeVisible();
  await expect(editor.locator("fig-input-color")).toHaveCount(3);

  await palette.evaluate((element) => {
    element.setAttribute("value", '["#FF000080"]');
    element.setAttribute("fixed", "");
    element.setAttribute("disabled", "");
  });
  await expect(editor).toHaveAttribute("fixed", "");
  await expect(editor).toHaveAttribute("disabled", "");
  await expect(addButton).toHaveCount(0);
  await expect(editor.locator("fig-input-color")).toHaveCount(1);
  await expect(editor.locator("fig-input-color")).toHaveAttribute("value", /^#ff000080$/i);

  await palette.evaluate((element) => {
    element.removeAttribute("open");
    element.removeAttribute("disabled");
  });
  await expect(editor).toHaveCount(0);
  await palette.getByRole("button", { name: "Edit palette colors" }).click();
  await expect(editor).toBeVisible();
  await expect(editor.locator("fig-input-color")).toHaveCount(1);
});

extendedTest("keeps selected rows neutral in the inline palette editor", async ({ page }) => {
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
  await page.locator("#fixture-root").evaluate((root) => {
    root.innerHTML = `
      <fig-input-palette open value='["#0D99FF","#14AE5C"]'></fig-input-palette>
      <fig-palette-editor value='["#0D99FF","#14AE5C"]'></fig-palette-editor>`;
  });

  const embedded = page.locator("fig-input-palette fig-palette-editor");
  const rows = embedded.locator("fig-reorder > fig-property");
  const color = rows.nth(1).locator("fig-input-color");
  await expect(rows.first()).toHaveAttribute("selected", "");
  const unselectedBackground = await color.evaluate((el) => getComputedStyle(el).backgroundColor);

  await color.locator("fig-input-text input").click();
  await expect(rows.nth(1)).toHaveAttribute("selected", "");
  await expect(rows.first()).not.toHaveAttribute("selected");
  await expect(rows.nth(1)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(color).toHaveCSS("background-color", unselectedBackground);
  await expect(color).toHaveCSS("outline-style", "solid");

  const standalone = page.locator("#fixture-root > fig-palette-editor fig-property[selected]");
  await expect(standalone).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});
