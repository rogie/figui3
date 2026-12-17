import { expect, test } from "@playwright/test";
import { hasExtended } from "./extended";
import { bootFigFixture } from "./helpers";

test.beforeEach(async ({ page }) => {
  await bootFigFixture(page);
});

test("every hex alpha byte survives value updates to color and solid fill", async ({ page }) => {
  const failures = await page.locator("#fixture-root").evaluate((root) => {
    root.innerHTML = '<fig-input-color></fig-input-color><fig-input-fill></fig-input-fill>';
    const color = root.querySelector("fig-input-color")!;
    const fill = root.querySelector("fig-input-fill")!;
    const failures: unknown[] = [];
    for (const rgb of ["000000", "336699", "FFFFFF"]) {
      for (let byte = 0; byte < 256; byte++) {
        const hex = "#" + rgb + byte.toString(16).padStart(2, "0");
        color.setAttribute("value", hex);
        fill.value = { type: "solid", color: hex };
        for (const control of [color, fill]) {
          const swatch = control.querySelector("fig-swatch")!;
          const text = control.querySelector<HTMLInputElement>("fig-input-text input")!.value;
          const opacity = control.querySelector<HTMLInputElement>("fig-input-number input")!.value;
          const alpha = byte / 255;
          if (
            text !== rgb ||
            opacity !== Math.round(alpha * 100) + "%" ||
            swatch.getAttribute("background")?.toUpperCase() !== "#" + rgb ||
            Number(swatch.getAttribute("alpha")) !== alpha
          ) {
            failures.push({ hex, control: control.localName, text, opacity, alpha: swatch.getAttribute("alpha") });
          }
        }
      }
    }
    return failures.slice(0, 10);
  });
  expect(failures).toEqual([]);
});

test("binding transitions keep the literal and emit once only for distinct requested changes", async ({ page }) => {
  const failures = await page.locator("#fixture-root").evaluate((root) => {
    const failures: unknown[] = [];
    const keys = [null, "min-content", "--spacer-2", "calc(100% - 1rem)"];
    for (const literal of [-35, 0, 16, 125.25]) {
      for (const units of ["", "px", "%"]) {
        for (const initial of keys) {
          const number = document.createElement("fig-input-number");
          number.setAttribute("value", String(literal));
          number.setAttribute("units", units);
          if (initial !== null) number.setAttribute("binding", initial);
          root.replaceChildren(number);
          let previous = initial;
          const received: unknown[] = [];
          number.addEventListener("change", (event) => {
            received.push([event.detail, event.units, event.binding, event.previousBinding]);
          });
          for (const next of [...keys, ...keys.toReversed()]) {
            const expected = previous === next ? [] : [[next ?? literal, units, next, previous]];
            received.length = 0;
            number.setBinding(next, { emit: true });
            const chip = number.querySelector("fig-chip");
            if (
              number.value !== (next ?? literal) || number.binding !== next ||
              Boolean(chip) !== Boolean(next) ||
              Boolean(number.querySelector("input[data-generated='input-control']")) !== !next ||
              JSON.stringify(received) !== JSON.stringify(expected)
            ) failures.push({ literal, units, previous, next, actual: number.value, received: [...received] });
            previous = next;
          }
        }
      }
    }
    return failures.slice(0, 10);
  });
  expect(failures).toEqual([]);
});

test("chip size, truncation, and trailing modes compose with each variant and direction", async ({ page }) => {
  const failures = await page.locator("#fixture-root").evaluate((root) => {
    const failures: unknown[] = [];
    for (const direction of ["ltr", "rtl"]) {
      for (const size of ["small", "medium"]) {
        for (const variant of ["default", "secondary", "variable"]) {
          const chip = document.createElement("fig-chip");
          chip.dir = direction;
          chip.setAttribute("size", size);
          chip.setAttribute("variant", variant);
          chip.label = "A label that is long enough to truncate in a narrow chip";
          chip.style.maxInlineSize = "100px";
          chip.innerHTML = '<fig-icon slot="leading" name="image"></fig-icon>';
          root.replaceChildren(chip);
          for (const mode of ["", "select", "remove", "select", ""] as const) {
            chip.trailing = mode;
            const label = chip.shadowRoot!.querySelector("label")!;
            const chevrons = chip.querySelectorAll('fig-icon[slot="trailing"]').length;
            const removeButtons = chip.querySelectorAll('fig-tooltip[slot="remove-button"] fig-button').length;
            const padding = getComputedStyle(label).paddingInlineEnd;
            const height = chip.getBoundingClientRect().height;
            const truncated = label.scrollWidth > label.clientWidth;
            if (
              height !== (size === "small" ? 20 : 24) || !truncated ||
              padding !== (mode ? "2px" : size === "small" ? "4px" : "8px") ||
              chevrons !== Number(mode === "select") ||
              removeButtons !== Number(mode === "remove")
            ) failures.push({ direction, size, variant, mode, height, padding, truncated, chevrons, removeButtons });
          }
        }
      }
    }
    return failures.slice(0, 10);
  });
  expect(failures).toEqual([]);
});

test("toolbelt respects authored selection across all four-item selection sets", async ({ page }) => {
  const failures = await page.locator("#fixture-root").evaluate(async (root) => {
    const failures: unknown[] = [];
    for (const manual of [false, true]) {
      for (let mask = 0; mask < 16; mask++) {
        const toolbelt = document.createElement("fig-toolbelt");
        if (manual) toolbelt.setAttribute("auto-select", "false");
        toolbelt.innerHTML = [0, 1, 2, 3].map((index) =>
          `<fig-toolbelt-item value="${index}" ${mask & (1 << index) ? "selected" : ""}>${index}</fig-toolbelt-item>`,
        ).join("");
        root.replaceChildren(toolbelt);
        await Promise.resolve();
        const items = [...toolbelt.querySelectorAll("fig-toolbelt-item")];
        const selected = () => items.flatMap((item, index) => item.hasAttribute("selected") ? [index] : []);
        const initial = [0, 1, 2, 3].filter(index => Boolean(mask & (1 << index)));
        let changes = 0;
        toolbelt.addEventListener("change", () => changes++);
        for (const index of [3, 0, 2, 1, 1]) {
          const before = selected()[0];
          const priorChanges = changes;
          items[index].click();
          await Promise.resolve();
          const expected = manual ? initial : [index];
          if (
            String(selected()) !== String(expected) ||
            changes - priorChanges !== Number(!manual && before !== index) ||
            toolbelt.value !== (expected.length ? String(expected[0]) : "")
          ) failures.push({ manual, mask, index, expected, selected: selected(), changes: changes - priorChanges });
        }
      }
    }
    return failures.slice(0, 10);
  });
  expect(failures).toEqual([]);
});

test("palette add preserves length limits, disabled and fixed flags, and preview updates", async ({ page }) => {
  if (hasExtended) await page.evaluate(() => import("/fig-editor.js"));
  const failures = await page.locator("#fixture-root").evaluate(async (root, withEditor) => {
    const failures: unknown[] = [];
    const colors = ["#00000000", "#0D99FF", "#FF7262", "#14AE5C"];
    for (const length of [1, 2, 3, 4]) {
      for (const fixed of [false, true]) {
        for (const disabled of [false, true]) {
          const palette = document.createElement("fig-input-palette");
          palette.setAttribute("max", "4");
          palette.setAttribute("value", JSON.stringify(colors.slice(0, length)));
          palette.toggleAttribute("fixed", fixed);
          palette.toggleAttribute("disabled", disabled);
          root.replaceChildren(palette);
          await new Promise(requestAnimationFrame);
          const allowed = !fixed && !disabled && length < 4;
          const swatch = palette.querySelector("fig-swatch")!;
          const previewBefore = swatch.getAttribute("background");
          const add = palette.querySelector<HTMLElement>(".palette-add-btn");
          const events: string[] = [];
          palette.addEventListener("input", event => events.push(event.type));
          palette.addEventListener("change", event => events.push(event.type));
          if (allowed) add?.click();
          const editor = palette.querySelector("fig-palette-editor");
          const expectedEvents = withEditor ? "input,change" : "change";
          const expected = length + Number(allowed);
          if (
            Boolean(add) !== !fixed ||
            (add && add.hasAttribute("disabled") !== (disabled || expected >= 4)) ||
            palette.value.length !== expected ||
            Boolean(editor) !== (allowed && withEditor) ||
            (allowed && palette.querySelectorAll(".palette-colors-expanded fig-input-color").length !== expected) ||
            (swatch.getAttribute("background") !== previewBefore) !== allowed ||
            String(events) !== (allowed ? expectedEvents : "")
          ) failures.push({ length, fixed, disabled, observed: palette.value.length, previewBefore, events });
        }
      }
    }
    return failures;
  }, hasExtended);
  expect(failures).toEqual([]);
});

test("native double-click selection survives nested slot ancestors", async ({ page }) => {
  await page.addStyleTag({ url: "/fig-property.css" });
  const root = page.locator("#fixture-root");
  for (const depth of [0, 1, 2]) {
    for (const value of ["7", "125", "4096"]) {
      await root.evaluate((fixture, { depth, value }) => {
        const number = `<fig-input-number value="${value}"></fig-input-number>`;
        let content = number;
        for (let level = 0; level < depth; level++) {
          content = `<fig-stack${level === depth - 1 ? ' slot="input"' : ""}>${content}</fig-stack>`;
        }
        fixture.innerHTML = depth ? `<fig-property label="Width">${content}</fig-property>` : content;
        const control = fixture.querySelector("fig-input-number")!;
        Object.assign(control, { changes: [] });
        control.addEventListener("change", event => Reflect.get(control, "changes").push(event));
      }, { depth, value });
      const number = root.locator("fig-input-number");
      const input = number.locator("input");
      const x = await input.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft) + 3);
      await input.dblclick({ position: { x, y: 8 } });
      expect(await input.evaluate((el) => el.value.slice(el.selectionStart!, el.selectionEnd!)), `depth=${depth} value=${value}`).toBe(value);
      expect(await number.evaluate((el) => Reflect.get(el, "changes"))).toEqual([]);
    }
  }
});

test("parent disabled toggles preserve authored disabled states", async ({ page }) => {
  const failures = await page.locator("#fixture-root").evaluate(async (root) => {
    const failures: unknown[] = [];
    const components = [
      ["fig-tabs", "fig-tab"],
      ["fig-segmented-control", "fig-segment"],
      ["fig-toolbelt", "fig-toolbelt-item"],
    ];
    const flush = () => new Promise(requestAnimationFrame);
    for (const [parentTag, itemTag] of components) {
      for (let mask = 0; mask < 8; mask++) {
        const parent = document.createElement(parentTag);
        const items = [0, 1, 2].map((index) => {
          const item = document.createElement(itemTag);
          item.setAttribute("value", String(index));
          item.textContent = String(index);
          if (mask & (1 << index)) item.setAttribute("disabled", "");
          parent.append(item);
          return item;
        });
        root.replaceChildren(parent);
        await flush();
        for (const disabled of [true, false, true, false]) {
          parent.toggleAttribute("disabled", disabled);
          await Promise.resolve();
          const actual = items.map(item => item.hasAttribute("disabled") && item.getAttribute("disabled") !== "false");
          const expected = items.map((_, index) => disabled || Boolean(mask & (1 << index)));
          if (String(actual) !== String(expected)) failures.push({ parentTag, mask, disabled, actual });
        }
      }
    }
    return failures.slice(0, 10);
  });
  expect(failures).toEqual([]);
});
