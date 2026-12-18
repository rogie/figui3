import { expect, test, type Locator, type Page } from "@playwright/test";
import type { FigSegmentedControlElement } from "../../types/index";
import { bootFigFixture } from "./helpers";

const segments = `
  <fig-segment value="left">Left</fig-segment>
  <fig-segment value="center">Center</fig-segment>
  <fig-segment value="right">Right</fig-segment>
`;

async function mount(page: Page, attributes: string, children = segments) {
  await bootFigFixture(page);
  await page.evaluate((markup) => {
    const root = document.querySelector("#fixture-root")!;
    root.addEventListener("input", record);
    root.addEventListener("change", record);
    function record(event: Event) {
      const events = JSON.parse((root as HTMLElement).dataset.events ?? "[]");
      const control = event.target as FigSegmentedControlElement;
      events.push([event.type, (event as CustomEvent).detail, control.mixed]);
      (root as HTMLElement).dataset.events = JSON.stringify(events);
    }
    root.innerHTML = markup;
  }, `<fig-segmented-control aria-label="Alignment" ${attributes}>${children}</fig-segmented-control>`);
  return page.getByRole("radiogroup", { name: "Alignment" });
}

function readState(control: Locator) {
  return control.evaluate((element) => {
    const control = element as FigSegmentedControlElement;
    const segments = [...control.querySelectorAll("fig-segment")];
    return {
      mixed: control.mixed,
      value: control.value,
      selected: control.selectedSegment?.getAttribute("value") ?? null,
      checked: segments.map((segment) => segment.getAttribute("aria-checked")),
      authoredSelections: segments
        .filter((segment) => segment.matches('[selected]:not([selected="false"])'))
        .map((segment) => segment.getAttribute("value")),
      tabStops: segments.filter((segment) => segment.tabIndex === 0)
        .map((segment) => segment.getAttribute("value")),
      indicator: getComputedStyle(control, "::before").opacity,
      events: JSON.parse((control.parentElement as HTMLElement).dataset.events ?? "[]"),
    };
  });
}

function expectMixed(control: Locator, tabStops = ["left"], count = 3) {
  return expect.poll(() => readState(control)).toMatchObject({
    mixed: true,
    value: "",
    selected: null,
    checked: Array(count).fill("false"),
    authoredSelections: [],
    tabStops,
    indicator: "0",
  });
}

test("mixed markup overrides authored value and selection through initialization", async ({ page }) => {
  const control = await mount(
    page,
    'value="right" mixed animated',
    segments.replace('value="center"', 'value="center" selected'),
  );
  await expect(control.getByRole("radio")).toHaveCount(3);
  await expectMixed(control);
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await expectMixed(control);
  await page.keyboard.press("Tab");
  await expect(control.getByRole("radio", { name: "Left" })).toBeFocused();
  expect((await readState(control)).events).toEqual([]);
});

test("programmatic mixed and value updates are silent and reset the indicator", async ({ page }) => {
  const control = await mount(page, 'value="right" animated');
  await expect.poll(() => readState(control)).toMatchObject({
    value: "right", selected: "right", indicator: "1",
  });
  await control.evaluate((element) => {
    const control = element as FigSegmentedControlElement;
    control.mixed = true;
    control.mixed = true;
    control.value = "unknown";
  });
  await expect(control).toHaveAttribute("mixed", "");
  await expectMixed(control);

  await control.evaluate((element) => {
    const control = element as FigSegmentedControlElement;
    control.value = "right";
    control.value = "right";
  });
  await expect.poll(() => readState(control)).toMatchObject({
    mixed: false, value: "right", selected: "right", indicator: "1", events: [],
  });

  await control.evaluate((element) => {
    element.setAttribute("mixed", "");
    element.setAttribute("value", "center");
  });
  await expect.poll(() => readState(control)).toMatchObject({
    mixed: false, value: "center", selected: "center", events: [],
  });

  await control.evaluate((element) => {
    const control = element as FigSegmentedControlElement;
    control.mixed = true;
    control.mixed = false;
  });
  await expect.poll(() => readState(control)).toMatchObject({
    mixed: false, selected: "left", tabStops: ["left"], indicator: "1", events: [],
  });
});

test("clicking the first segment from mixed state commits exactly once", async ({ page }) => {
  const control = await mount(page, "mixed animated");
  const left = control.getByRole("radio", { name: "Left" });
  await left.click();
  await expect(left).toBeFocused();
  await expect(control).not.toHaveAttribute("mixed", "");
  await expect.poll(() => readState(control)).toMatchObject({
    mixed: false, value: "left", selected: "left",
    checked: ["true", "false", "false"], tabStops: ["left"], indicator: "1",
    events: [["input", "left", false], ["change", "left", false]],
  });
  await left.click();
  expect((await readState(control)).events).toEqual([
    ["input", "left", false], ["change", "left", false],
  ]);
});

test("keyboard selection resolves mixed and moves focus to the chosen segment", async ({ page }) => {
  const control = await mount(page, "mixed");
  const left = control.getByRole("radio", { name: "Left" });
  const cases = [
    ["ArrowRight", "center"], ["ArrowDown", "center"],
    ["ArrowLeft", "right"], ["ArrowUp", "right"],
    ["Home", "left"], ["End", "right"], ["Space", "left"], ["Enter", "left"],
  ] as const;
  const expectedEvents: unknown[][] = [];
  for (const [key, value] of cases) {
    await control.evaluate((element) => { (element as FigSegmentedControlElement).mixed = true; });
    await left.focus();
    await page.keyboard.press(key);
    await expect(control.locator(`fig-segment[value="${value}"]`)).toBeFocused();
    expectedEvents.push(["input", value, false], ["change", value, false]);
    expect(await readState(control)).toMatchObject({
      mixed: false, value, selected: value, tabStops: [value], events: expectedEvents,
      checked: ["left", "center", "right"].map(name => String(name === value)),
    });
  }
});

for (const initial of ["mixed", 'value="left"']) {
  test(`keyboard navigation preserves subsequent focus in the same frame (${initial})`, async ({ page }) => {
    const control = await mount(page, initial);
    const focused = await control.evaluate(async group => {
      const left = group.querySelector<HTMLElement>('fig-segment[value="left"]')!;
      const outside = document.createElement("button");
      group.after(outside);
      left.focus();
      const move = (key: string) => {
        document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", {
          key, bubbles: true, cancelable: true,
        }));
        return document.activeElement?.getAttribute("value");
      };
      const first = move("ArrowRight");
      const second = move("End");
      outside.focus();
      await new Promise(requestAnimationFrame);
      return [first, second, document.activeElement === outside];
    });
    expect(focused).toEqual(["center", "right", true]);
    expect(await readState(control)).toMatchObject({
      mixed: false, value: "right", selected: "right", tabStops: ["right"],
      checked: ["false", "false", "true"],
      events: [
        ["input", "center", false], ["change", "center", false],
        ["input", "right", false], ["change", "right", false],
      ],
    });
  });
}

test("ordinary keyboard selection skips disabled segments and commits once", async ({ page }) => {
  const control = await mount(page, 'value="left"', segments.replace('value="center"', 'value="center" disabled'));
  const left = control.getByRole("radio", { name: "Left" });
  const right = control.getByRole("radio", { name: "Right" });
  await left.focus();
  const events: unknown[][] = [];
  for (const [key, value] of [
    ["ArrowRight", "right"], ["ArrowDown", "left"], ["ArrowLeft", "right"],
    ["ArrowUp", "left"], ["End", "right"], ["Home", "left"],
    ["Enter", "right"], ["Space", "left"],
  ]) {
    const target = value === "left" ? left : right;
    if (key === "Enter" || key === "Space") await target.focus();
    await page.keyboard.press(key);
    await expect(target).toBeFocused();
    events.push(["input", value, false], ["change", value, false]);
    expect(await readState(control)).toMatchObject({
      value, selected: value, tabStops: [value], events,
      checked: ["left", "center", "right"].map(name => String(name === value)),
    });
  }
  await page.keyboard.press("Space");
  await left.evaluate(segment => segment.setAttribute("disabled", ""));
  await expect.poll(() => readState(control)).toMatchObject({ tabStops: ["right"], events });
  await left.focus();
  await page.keyboard.press("ArrowRight");
  expect(await readState(control)).toMatchObject({ selected: "left", tabStops: ["right"], events });
  await left.evaluate(segment => segment.removeAttribute("disabled"));
  await expect.poll(() => readState(control)).toMatchObject({ tabStops: ["left"], events });
});

test("mixed state survives child mutations and reconnection", async ({ page }) => {
  const control = await mount(page, "mixed animated");
  await control.evaluate((element) => {
    element.querySelector('fig-segment[value="left"]')!.remove();
    const added = document.createElement("fig-segment");
    added.setAttribute("value", "top");
    added.setAttribute("selected", "");
    element.prepend(added);
    element.querySelector('fig-segment[value="right"]')!.setAttribute("selected", "");
  });
  await expectMixed(control, ["top"]);
  await control.evaluate((element) => {
    const top = element.querySelector('fig-segment[value="top"]')!;
    top.setAttribute("disabled", "");
    top.setAttribute("value", "bottom");
    top.textContent = "Bottom";
    const parent = element.parentElement!;
    element.remove();
    parent.append(element);
  });
  await expectMixed(control, ["center"]);
  expect((await readState(control)).events).toEqual([]);
});

test("disabled segments and controls ignore activation and keep valid tab stops", async ({ page }) => {
  const control = await mount(page, "mixed disabled", segments.replace('value="left"', 'value="left" disabled'));
  await expectMixed(control, []);
  const center = control.getByRole("radio", { name: "Center" });
  await center.focus();
  for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End", "Space", "Enter"]) {
    await page.keyboard.press(key);
  }
  await center.click({ force: true });
  await expectMixed(control, []);

  await control.evaluate((element) => element.removeAttribute("disabled"));
  await expectMixed(control, ["center"]);
  const left = control.getByRole("radio", { name: "Left" });
  await expect(left).toHaveAttribute("aria-disabled", "true");
  await left.focus();
  await page.keyboard.press("Space");
  await left.click({ force: true });
  await expectMixed(control, ["center"]);
  expect((await readState(control)).events).toEqual([]);
  await center.focus();
  await page.keyboard.press("Home");
  await expect(center).toBeFocused();
  expect((await readState(control)).events).toEqual([
    ["input", "center", false], ["change", "center", false],
  ]);
});

test("ordinary selection falls back to the first enabled segment", async ({ page }) => {
  const control = await mount(page, 'value="unknown"', segments.replace('value="left"', 'value="left" disabled'));
  await expect.poll(() => readState(control)).toMatchObject({
    mixed: false, selected: "center", tabStops: ["center"], events: [],
  });
  await control.evaluate((element) => {
    (element as FigSegmentedControlElement).value = "right";
  });
  await expect.poll(() => readState(control)).toMatchObject({
    value: "right", selected: "right", checked: ["false", "false", "true"], events: [],
  });
});
