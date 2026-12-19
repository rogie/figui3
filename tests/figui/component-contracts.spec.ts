import { expect, test, type Locator } from "@playwright/test";
import { hasExtended, extendedTest, extendedDescribe } from "./extended";
import { componentContracts } from "../../playground/src/testing/componentManifest";
import {
  bootFigFixture,
  collectPageErrors,
  getContractElementCount,
  mountContract,
  runAttributeContract,
  runEventContract,
  runPropertyContract,
  waitForComponentDefinitions,
} from "./helpers";

let automaticErrors: ReturnType<typeof collectPageErrors>;
test.beforeEach(async ({ page }) => {
  automaticErrors = collectPageErrors(page);
});
test.afterEach(async () => {
  expect(automaticErrors.pageErrors).toEqual([]);
  expect(automaticErrors.consoleErrors).toEqual([]);
});

test("fig-badge filled and outlined variants use the matching theme colors", async ({ page }) => {
  await bootFigFixture(page);
  const mismatches = await page.evaluate(() => {
    const defaultColors = ["bg-secondary", "text", "border", "text"] as const;
    const variants = [
      [null, ...defaultColors],
      ["default", ...defaultColors],
      ["unsupported", ...defaultColors],
      ["brand", "bg-brand", "text-onbrand", "border-brand", "text-brand"],
      ["inverse", "bg-inverse", "text-oninverse", "bg-inverse", "text"],
      ["success", "bg-success", "text-onsuccess", "border-success", "text-success"],
      ["warning", "bg-warning", "text-onwarning", "border-warning", "text-warning"],
      ["danger", "bg-danger", "text-ondanger", "border-danger", "text-danger"],
      ["inactive", "transparent", "text-secondary", "border-disabled", "text-secondary"],
    ] as const;
    const token = (name: string) => `var(--figma-color-${name})`;
    const readStyles = (element: HTMLElement) => {
      const style = getComputedStyle(element);
      return [style.backgroundColor, style.color, style.outline, style.outlineOffset];
    };
    const badge = document.createElement("fig-badge");
    const reference = document.createElement("span");
    document.querySelector("#fixture-root")!.append(badge, reference);

    const mismatches = [];
    for (const theme of ["light", "dark"]) {
      document.documentElement.style.colorScheme = theme;
      for (const [variant, fill, fillText, stroke, outlineText] of variants) {
        if (variant === null) badge.removeAttribute("variant");
        else badge.setAttribute("variant", variant);
        for (const outline of [null, "false", "", "true"]) {
          if (outline === null) badge.removeAttribute("outline");
          else badge.setAttribute("outline", outline);
          const outlined = outline === "" || outline === "true";
          reference.style.backgroundColor = outlined || fill === "transparent" ? "transparent" : token(fill);
          reference.style.color = token(outlined ? outlineText : fillText);
          reference.style.outline = outlined ? `1px solid ${token(stroke)}` : "none";
          reference.style.outlineOffset = outlined ? "-1px" : "0px";
          const actual = readStyles(badge);
          const expected = readStyles(reference);
          if (actual.some((value, index) => value !== expected[index])) {
            mismatches.push({ theme, variant, outline, actual, expected });
          }
        }
      }
    }
    return mismatches;
  });
  expect(mismatches).toEqual([]);
});

extendedTest("attribute-backed public getters accept reflected property writes", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  const state = await page.evaluate(async () => {
    await Promise.all([import("/fig-layer.js"), import("/fig-lab.js")]);
    await Promise.all([
      customElements.whenDefined("fig-layer"),
      customElements.whenDefined("fig-input-wheel"),
      customElements.whenDefined("fig-dialog"),
    ]);

    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-layer id="layer"><div class="fig-layer-row">Layer</div></fig-layer>
      <fig-input-wheel id="wheel"></fig-input-wheel>
      <dialog is="fig-dialog" id="dialog"></dialog>
    `;

    const layer = root.querySelector("#layer") as HTMLElement & {
      disabled: boolean;
    };
    const wheel = root.querySelector("#wheel") as HTMLElement & {
      step: number | null;
    };
    const dialog = root.querySelector("#dialog") as HTMLDialogElement & {
      autoresize: boolean;
    };

    layer.disabled = true;
    wheel.step = 0.25;
    dialog.autoresize = true;
    const reflected = {
      layerDisabled: layer.disabled,
      layerAttribute: layer.getAttribute("disabled"),
      wheelStep: wheel.step,
      wheelAttribute: wheel.getAttribute("step"),
      dialogAutoresize: dialog.autoresize,
      dialogAttribute: dialog.getAttribute("autoresize"),
    };

    layer.disabled = false;
    wheel.step = null;
    dialog.autoresize = false;
    return {
      reflected,
      removed: {
        layerDisabled: layer.disabled,
        layerAttribute: layer.getAttribute("disabled"),
        wheelStep: wheel.step,
        wheelAttribute: wheel.getAttribute("step"),
        dialogAutoresize: dialog.autoresize,
        dialogAttribute: dialog.getAttribute("autoresize"),
      },
    };
  });

  expect(state).toEqual({
    reflected: {
      layerDisabled: true,
      layerAttribute: "",
      wheelStep: 0.25,
      wheelAttribute: "0.25",
      dialogAutoresize: true,
      dialogAttribute: "",
    },
    removed: {
      layerDisabled: false,
      layerAttribute: null,
      wheelStep: 1,
      wheelAttribute: null,
      dialogAutoresize: false,
      dialogAttribute: null,
    },
  });
});

test.describe("fig.js component contracts", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await waitForComponentDefinitions(page, componentContracts);
  });

  test("registers every component in the manifest", async ({ page }) => {
    const missing = await page.evaluate((tags) => {
      return tags.filter((tag) => !customElements.get(tag));
    }, componentContracts.map((contract) => contract.tag));

    expect(missing).toEqual([]);
  });

  test("fig-button property variant preserves its surface and trigger semantics", async ({
    page,
  }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="property-button-container" style="width:240px">
          <fig-button
            id="property-button"
            variant="property"
            aria-haspopup="dialog"
            aria-expanded="false"
            aria-controls="property-editor"
          >
            <fig-icon name="settings" slot="prepend"></fig-icon>
            Effects
          </fig-button>
          <fig-button id="secondary-button" variant="secondary">
            <fig-icon name="settings" slot="prepend"></fig-icon>
            Effects
          </fig-button>
          <fig-button id="custom-property-button" variant="property">
            <fig-icon name="sun" slot="prepend"></fig-icon>
            Lighting effect
          </fig-button>
        </div>
      `;
      const property = root.querySelector("#property-button") as HTMLElement & {
        disabled?: boolean;
      };
      const secondary = root.querySelector("#secondary-button") as HTMLElement;
      let clicks = 0;
      property.addEventListener("click", () => clicks++);
      property.click();
      property.focus();

      const icon = property.querySelector(':scope > fig-icon[slot="prepend"]');
      const styles = getComputedStyle(property);
      const secondaryStyles = getComputedStyle(secondary);
      const iconColorProbe = document.createElement("span");
      iconColorProbe.style.color = "var(--figma-color-icon-secondary)";
      root.append(iconColorProbe);
      const iconUsesSecondaryColor =
        Boolean(icon) &&
        getComputedStyle(icon).color === getComputedStyle(iconColorProbe).color;
      iconColorProbe.remove();
      const beforeDisabled = {
        registered: Boolean(customElements.get("fig-property-button")),
        clicks,
        focused: property.matches(":focus"),
        variant: property.getAttribute("variant"),
        full: property.hasAttribute("full"),
        align: styles.getPropertyValue("--fig-button-content-alignment").trim(),
        icon: icon?.getAttribute("name"),
        iconUsesSecondaryColor,
        iconCount: property.querySelectorAll(':scope > fig-icon[slot="prepend"]')
          .length,
        width: Math.round(property.getBoundingClientRect().width),
        boxShadow: styles.boxShadow,
        paddingLeft: styles.paddingLeft,
        paddingRight: styles.paddingRight,
        flexGrow: styles.flexGrow,
        flexBasis: styles.flexBasis,
        hasPopup: property.getAttribute("aria-haspopup"),
        expanded: property.getAttribute("aria-expanded"),
        controls: property.getAttribute("aria-controls"),
        surface: {
          backgroundColor: styles.backgroundColor,
          color: styles.color,
          boxShadow: styles.boxShadow,
          borderRadius: styles.borderRadius,
          height: styles.height,
        },
        secondarySurface: {
          backgroundColor: secondaryStyles.backgroundColor,
          color: secondaryStyles.color,
          boxShadow: secondaryStyles.boxShadow,
          borderRadius: secondaryStyles.borderRadius,
          height: secondaryStyles.height,
        },
      };

      property.setAttribute("selected", "");
      const selectedBoxShadow = getComputedStyle(property).boxShadow;
      const custom = root.querySelector(
        "#custom-property-button",
      ) as HTMLElement;
      const customStyles = getComputedStyle(custom);
      property.setAttribute("disabled", "");
      property.click();
      return {
        ...beforeDisabled,
        selectedBoxShadow,
        custom: {
          icon: custom
            .querySelector(':scope > [slot="prepend"]')
            ?.getAttribute("name"),
          variant: custom.getAttribute("variant"),
          full: custom.hasAttribute("full"),
          align: customStyles
            .getPropertyValue("--fig-button-content-alignment")
            .trim(),
          paddingLeft: customStyles.paddingLeft,
        },
        clicksAfterDisabled: clicks,
        disabled: property.disabled,
      };
    });

    expect(state).toMatchObject({
      registered: false,
      clicks: 1,
      focused: true,
      variant: "property",
      full: false,
      align: "flex-start",
      icon: "settings",
      iconUsesSecondaryColor: true,
      iconCount: 1,
      width: 240,
      paddingLeft: "0px",
      paddingRight: "7px",
      flexGrow: "1",
      flexBasis: "auto",
      hasPopup: "dialog",
      expanded: "false",
      controls: "property-editor",
      custom: {
        icon: "sun",
        variant: "property",
        full: false,
        align: "flex-start",
        paddingLeft: "0px",
      },
      clicksAfterDisabled: 1,
      disabled: true,
    });
    expect(state.surface).toEqual(state.secondarySurface);
    expect(state.boxShadow).not.toBe("none");
    expect(state.selectedBoxShadow).toBe("none");
  });

  test("fig-button truncates authored label elements without mutating them", async ({
    page,
  }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="slotted-label-button" variant="secondary" style="width: 160px">
          <fig-icon name="settings" slot="prepend"></fig-icon>
          <span slot="label">A deliberately long button label that must truncate</span>
          <fig-icon name="chevron" slot="append"></fig-icon>
        </fig-button>
        <fig-button id="direct-label-button" variant="secondary" style="width: 160px">
          <fig-icon name="settings" slot="prepend"></fig-icon>
          <label>A deliberately long direct label that must truncate</label>
          <fig-icon name="chevron" slot="append"></fig-icon>
        </fig-button>
      `;

      const readButton = (buttonSelector: string, labelSelector: string) => {
        const button = root.querySelector(buttonSelector);
        const label = button?.querySelector(labelSelector);
        const prepend = button?.querySelector('[slot="prepend"]');
        const append = button?.querySelector('[slot="append"]');
        if (
          !(button instanceof HTMLElement) ||
          !(label instanceof HTMLElement) ||
          !(prepend instanceof HTMLElement) ||
          !(append instanceof HTMLElement)
        ) {
          throw new Error(`Missing label fixture for ${buttonSelector}`);
        }
        const styles = getComputedStyle(label);
        const buttonRect = button.getBoundingClientRect();
        const prependRect = prepend.getBoundingClientRect();
        const appendRect = append.getBoundingClientRect();
        return {
          labelTag: label.tagName,
          labelSlot: label.getAttribute("slot"),
          overflow: styles.overflow,
          textOverflow: styles.textOverflow,
          whiteSpace: styles.whiteSpace,
          minWidth: styles.minWidth,
          truncated: label.scrollWidth > label.clientWidth,
          prependVisible:
            prependRect.left >= buttonRect.left &&
            prependRect.right <= buttonRect.right,
          appendVisible:
            appendRect.left >= buttonRect.left &&
            appendRect.right <= buttonRect.right,
        };
      };

      return {
        slotted: readButton("#slotted-label-button", '[slot="label"]'),
        direct: readButton("#direct-label-button", "label"),
      };
    });

    expect(state.slotted).toMatchObject({
      labelTag: "SPAN",
      labelSlot: "label",
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      minWidth: "0px",
      truncated: true,
      prependVisible: true,
      appendVisible: true,
    });
    expect(state.direct).toMatchObject({
      labelTag: "LABEL",
      labelSlot: null,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      minWidth: "0px",
      truncated: true,
      prependVisible: true,
      appendVisible: true,
    });
  });

  test("secondary combo controls share one outer border and one divider", async ({
    page,
  }) => {
    const styles = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-combo id="secondary-combo">
          <fig-button variant="property" selected>
            <fig-icon name="settings" slot="prepend"></fig-icon>
            Drop shadow
          </fig-button>
          <fig-button variant="secondary" icon aria-label="Remove effect">
            <fig-icon name="close"></fig-icon>
          </fig-button>
        </fig-input-combo>
      `;
      const combo = root.querySelector("#secondary-combo") as HTMLElement;
      const first = combo.firstElementChild as HTMLElement;
      const last = combo.lastElementChild as HTMLElement;
      const comboStyle = getComputedStyle(combo);
      const firstStyle = getComputedStyle(first);
      const lastStyle = getComputedStyle(last);
      return {
        gap: comboStyle.gap,
        outerShadow: comboStyle.boxShadow,
        firstShadow: firstStyle.boxShadow,
        lastShadow: lastStyle.boxShadow,
        lastBackgroundImage: lastStyle.backgroundImage,
        firstTopRightRadius: firstStyle.borderTopRightRadius,
        lastTopLeftRadius: lastStyle.borderTopLeftRadius,
      };
    });

    expect(styles.gap).toBe("0px");
    expect(styles.outerShadow).not.toBe("none");
    expect(styles.firstShadow).toBe("none");
    expect(styles.lastShadow).toBe("none");
    expect(styles.lastBackgroundImage).not.toBe("none");
    expect(styles.firstTopRightRadius).toBe("0px");
    expect(styles.lastTopLeftRadius).toBe("0px");
  });

  test("secondary combo controls keep one outer border inside fig-tooltip", async ({
    page,
  }) => {
    const styles = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-combo id="tooltip-combo">
          <fig-tooltip text="Effect">
            <fig-button variant="property" selected>
              <fig-icon name="settings" slot="prepend"></fig-icon>
              Drop shadow
            </fig-button>
          </fig-tooltip>
          <fig-tooltip text="Remove">
            <fig-button variant="secondary" icon aria-label="Remove effect">
              <fig-icon name="close"></fig-icon>
            </fig-button>
          </fig-tooltip>
        </fig-input-combo>
        <fig-input-combo id="mixed-combo">
          <fig-button variant="property" selected>
            <fig-icon name="settings" slot="prepend"></fig-icon>
            Drop shadow
          </fig-button>
          <fig-tooltip text="Remove">
            <fig-button variant="secondary" icon aria-label="Remove effect">
              <fig-icon name="close"></fig-icon>
            </fig-button>
          </fig-tooltip>
        </fig-input-combo>
      `;
      const read = (id: string) => {
        const combo = root.querySelector(`#${id}`) as HTMLElement;
        const controls = [
          ...combo.querySelectorAll(
            ":is([variant='secondary'], [variant='property'])",
          ),
        ] as HTMLElement[];
        const first = controls[0];
        const last = controls[controls.length - 1];
        const comboStyle = getComputedStyle(combo);
        const firstStyle = getComputedStyle(first);
        const lastStyle = getComputedStyle(last);
        return {
          gap: comboStyle.gap,
          outerShadow: comboStyle.boxShadow,
          firstShadow: firstStyle.boxShadow,
          lastShadow: lastStyle.boxShadow,
          lastBackgroundImage: lastStyle.backgroundImage,
          firstTopRightRadius: firstStyle.borderTopRightRadius,
          lastTopLeftRadius: lastStyle.borderTopLeftRadius,
        };
      };
      return {
        wrapped: read("tooltip-combo"),
        mixed: read("mixed-combo"),
      };
    });

    for (const combo of [styles.wrapped, styles.mixed]) {
      expect(combo.gap).toBe("0px");
      expect(combo.outerShadow).not.toBe("none");
      expect(combo.firstShadow).toBe("none");
      expect(combo.lastShadow).toBe("none");
      expect(combo.lastBackgroundImage).not.toBe("none");
      expect(combo.firstTopRightRadius).toBe("0px");
      expect(combo.lastTopLeftRadius).toBe("0px");
    }
  });

  test("input combos raise focused controls above adjacent siblings", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-combo id="direct-input-combo">
          <fig-input-text id="direct-first" value="First"></fig-input-text>
          <fig-input-number id="direct-second" value="2"></fig-input-number>
        </fig-input-combo>
        <div class="fig-input-combo" id="wrapped-input-combo">
          <fig-tooltip text="Wrapped input">
            <fig-input-text id="wrapped-first" value="Wrapped"></fig-input-text>
          </fig-tooltip>
          <fig-input-text id="wrapped-second" value="Second"></fig-input-text>
        </div>
      `;
    });

    const readZIndexes = () =>
      page.evaluate(() => {
        const zIndex = (selector: string) =>
          getComputedStyle(
            document.querySelector(selector) as HTMLElement,
          ).zIndex;
        return {
          directFirst: zIndex("#direct-first"),
          directSecond: zIndex("#direct-second"),
          wrappedFirst: zIndex("#wrapped-first"),
          wrappedSecond: zIndex("#wrapped-second"),
        };
      });

    await page.locator("#direct-first input").focus();
    await expect.poll(readZIndexes).toEqual({
      directFirst: "1",
      directSecond: "auto",
      wrappedFirst: "auto",
      wrappedSecond: "auto",
    });

    await page.locator("#direct-second input").focus();
    await expect.poll(readZIndexes).toEqual({
      directFirst: "auto",
      directSecond: "1",
      wrappedFirst: "auto",
      wrappedSecond: "auto",
    });

    await page.locator("#wrapped-first input").focus();
    await expect.poll(readZIndexes).toEqual({
      directFirst: "auto",
      directSecond: "auto",
      wrappedFirst: "1",
      wrappedSecond: "auto",
    });
  });

  test("split inputs raise focused controls above adjacent siblings", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-split-input
          id="split-input"
          value="Center"
          options="Left,Center,Right"
        ></fig-split-input>
      `;
    });

    const readZIndexes = () =>
      page.locator("#split-input").evaluate((split) => {
        const controls = split.querySelectorAll(":scope > .input-combo > *");
        return {
          input: getComputedStyle(controls[0] as HTMLElement).zIndex,
          selector: getComputedStyle(controls[1] as HTMLElement).zIndex,
        };
      });

    await page.locator("#split-input fig-input-text input").focus();
    await expect.poll(readZIndexes).toEqual({
      input: "1",
      selector: "auto",
    });

    await page.locator("#split-input fig-dropdown select").focus();
    await expect.poll(readZIndexes).toEqual({
      input: "auto",
      selector: "1",
    });
  });

  extendedTest("button combos preserve select and dropdown chrome", async ({
    page,
  }) => {
    await page.addStyleTag({ url: "/fig-editor.css" });
    const styles = await page.evaluate(async () => {
      await import("/fig-editor.js");
      await Promise.all([
        customElements.whenDefined("fig-select"),
        customElements.whenDefined("fig-dropdown"),
      ]);
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button-combo id="direct-combo">
          <fig-button>First</fig-button>
          <fig-button id="direct-second">Second</fig-button>
        </fig-button-combo>
        <fig-button-combo>
          <fig-button variant="property">
            <fig-icon name="settings" slot="prepend"></fig-icon>
            Property
          </fig-button>
          <fig-select id="direct-select" value="one" options="One,Two"></fig-select>
        </fig-button-combo>
        <fig-button-combo>
          <fig-button variant="property">
            <fig-icon name="settings" slot="prepend"></fig-icon>
            Property
          </fig-button>
          <fig-dropdown id="direct-dropdown">
            <option value="one">One</option>
            <option value="two">Two</option>
          </fig-dropdown>
        </fig-button-combo>
        <fig-button-combo id="tooltip-button-combo">
          <fig-tooltip text="First"><fig-button>First</fig-button></fig-tooltip>
          <fig-tooltip id="second-tooltip" text="Second"><fig-button id="wrapped-second">Second</fig-button></fig-tooltip>
        </fig-button-combo>
        <fig-button-combo>
          <fig-tooltip text="Property">
            <fig-button variant="property">
              <fig-icon name="settings" slot="prepend"></fig-icon>
              Property
            </fig-button>
          </fig-tooltip>
          <fig-tooltip text="Select">
            <fig-select id="wrapped-select" value="one" options="One,Two"></fig-select>
          </fig-tooltip>
        </fig-button-combo>
        <fig-button-combo>
          <fig-tooltip text="Property">
            <fig-button variant="property">
              <fig-icon name="settings" slot="prepend"></fig-icon>
              Property
            </fig-button>
          </fig-tooltip>
          <fig-tooltip text="Dropdown">
            <fig-dropdown id="wrapped-dropdown">
              <option value="one">One</option>
              <option value="two">Two</option>
            </fig-dropdown>
          </fig-tooltip>
        </fig-button-combo>
        <fig-select id="base-select" value="one" options="One,Two"></fig-select>
        <fig-dropdown id="base-dropdown">
          <option value="one">One</option>
          <option value="two">Two</option>
        </fig-dropdown>
      `;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );

      const directSecond = document.querySelector("#direct-second");
      const wrappedSecond = document.querySelector("#wrapped-second");
      const secondTooltip = document.querySelector("#second-tooltip");
      const directSelect = document.querySelector("#direct-select");
      const wrappedSelect = document.querySelector("#wrapped-select");
      const baseSelect = document.querySelector("#base-select");
      const directDropdownHost = document.querySelector("#direct-dropdown");
      const wrappedDropdownHost = document.querySelector("#wrapped-dropdown");
      const directDropdown = document.querySelector(
        "#direct-dropdown > select",
      );
      const wrappedDropdown = document.querySelector(
        "#wrapped-dropdown > select",
      );
      const baseDropdown = document.querySelector("#base-dropdown > select");
      if (
        !directSecond ||
        !wrappedSecond ||
        !secondTooltip ||
        !directSelect ||
        !wrappedSelect ||
        !baseSelect ||
        !directDropdownHost ||
        !wrappedDropdownHost ||
        !directDropdown ||
        !wrappedDropdown ||
        !baseDropdown
      ) {
        throw new Error("Missing button combo controls");
      }
      return {
        direct: getComputedStyle(directSecond).boxShadow,
        wrapped: getComputedStyle(wrappedSecond).boxShadow,
        wrapper: getComputedStyle(secondTooltip).boxShadow,
        directSelect: getComputedStyle(directSelect).boxShadow,
        wrappedSelect: getComputedStyle(wrappedSelect).boxShadow,
        baseSelect: getComputedStyle(baseSelect).boxShadow,
        directSelectDivider: getComputedStyle(directSelect).backgroundImage,
        wrappedSelectDivider: getComputedStyle(wrappedSelect).backgroundImage,
        directDropdown: getComputedStyle(directDropdown).boxShadow,
        wrappedDropdown: getComputedStyle(wrappedDropdown).boxShadow,
        baseDropdown: getComputedStyle(baseDropdown).boxShadow,
        directDropdownDivider:
          getComputedStyle(directDropdownHost).backgroundImage,
        wrappedDropdownDivider:
          getComputedStyle(wrappedDropdownHost).backgroundImage,
      };
    });

    expect(styles.direct).not.toBe("none");
    expect(styles.wrapped).toBe(styles.direct);
    expect(styles.wrapper).toBe("none");
    expect(styles.directSelect).toBe(styles.baseSelect);
    expect(styles.wrappedSelect).toBe(styles.baseSelect);
    expect(styles.directSelect).not.toBe("none");
    expect(styles.directSelectDivider).not.toBe("none");
    expect(styles.wrappedSelectDivider).not.toBe("none");
    expect(styles.directDropdown).toBe(styles.baseDropdown);
    expect(styles.wrappedDropdown).toBe(styles.baseDropdown);
    expect(styles.directDropdown).not.toBe("none");
    expect(styles.directDropdownDivider).not.toBe("none");
    expect(styles.wrappedDropdownDivider).not.toBe("none");
  });

  test("button combo brand divider is limited to primary buttons", async ({
    page,
  }) => {
    const styles = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const variants = [
        "primary",
        "secondary",
        "ghost",
        "link",
        "input",
        "overlay",
      ];
      root.innerHTML = variants
        .map((variant) => {
          const attr =
            variant === "primary" ? "" : ` variant="${variant}"`;
          return `
            <fig-button id="solo-${variant}"${attr}>Solo</fig-button>
            <fig-button-combo id="combo-${variant}">
              <fig-button${attr}>Save</fig-button>
              <fig-button id="combo-${variant}-second"${attr}>Cancel</fig-button>
            </fig-button-combo>
            <fig-button-combo id="tooltip-${variant}">
              <fig-tooltip text="Save"><fig-button${attr}>Save</fig-button></fig-tooltip>
              <fig-tooltip text="Cancel"><fig-button id="tooltip-${variant}-second"${attr}>Cancel</fig-button></fig-tooltip>
            </fig-button-combo>
          `;
        })
        .join("");
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const styleOf = (id: string) => {
        const style = getComputedStyle(document.querySelector(`#${id}`)!);
        return {
          boxShadow: style.boxShadow,
          backgroundImage: style.backgroundImage,
          backgroundColor: style.backgroundColor,
          color: style.color,
        };
      };
      const resolve = (token: string) => {
        const probe = document.createElement("div");
        probe.style.backgroundColor = `var(${token})`;
        probe.style.color = `var(${token})`;
        document.body.append(probe);
        const probeStyle = getComputedStyle(probe);
        const color = probeStyle.backgroundColor;
        probe.remove();
        return color;
      };
      return {
        bg: resolve("--figma-color-bg"),
        secondary: resolve("--figma-color-bg-secondary"),
        variants: Object.fromEntries(
          variants.map((variant) => [
            variant,
            {
              solo: styleOf(`solo-${variant}`),
              combo: styleOf(`combo-${variant}-second`),
              tooltip: styleOf(`tooltip-${variant}-second`),
            },
          ]),
        ),
      };
    });

    expect(styles.variants.primary.solo.boxShadow).toBe("none");
    expect(styles.variants.primary.combo.boxShadow).not.toBe("none");
    expect(styles.variants.primary.tooltip.boxShadow).toBe(
      styles.variants.primary.combo.boxShadow,
    );
    expect(styles.variants.secondary.combo.boxShadow).toBe("none");
    expect(styles.variants.secondary.combo.backgroundImage).not.toBe("none");
    expect(styles.variants.secondary.tooltip.boxShadow).toBe("none");
    expect(styles.variants.secondary.tooltip.backgroundImage).not.toBe("none");
    for (const variant of ["ghost", "link", "overlay"]) {
      expect(styles.variants[variant].combo).toEqual(styles.variants[variant].solo);
      expect(styles.variants[variant].tooltip).toEqual(
        styles.variants[variant].solo,
      );
    }
    expect(styles.variants.input.solo.backgroundColor).toBe(styles.secondary);
    expect(styles.variants.input.combo.backgroundColor).toBe(styles.secondary);
    expect(styles.variants.input.combo.color).toBe(
      styles.variants.input.solo.color,
    );
    expect(styles.variants.input.combo.boxShadow).toContain(styles.bg);
    expect(styles.variants.input.combo.boxShadow).not.toBe(
      styles.variants.primary.combo.boxShadow,
    );
    expect(styles.variants.input.tooltip).toEqual(styles.variants.input.combo);
  });

  test("fig.js alone does not register fig-select", async ({ page }) => {
    const registered = await page.evaluate(() => Boolean(customElements.get("fig-select")));
    expect(registered).toBe(false);
  });

  test("fig.js alone does not register fig-interpolation-swatch", async ({
    page,
  }) => {
    const registered = await page.evaluate(() =>
      Boolean(customElements.get("fig-interpolation-swatch")),
    );
    expect(registered).toBe(false);
  });

  test("fig.js alone does not register fig-input-point", async ({ page }) => {
    const registered = await page.evaluate(() =>
      Boolean(customElements.get("fig-input-point")),
    );
    expect(registered).toBe(false);
  });

  extendedTest("fig-editor registers and synchronizes the fig-input-point popup", async ({
    page,
  }) => {
    await page.addStyleTag({ url: "/fig-editor.css" });
    const initial = await page.evaluate(async () => {
      await import("/fig-editor.js");
      await Promise.all([
        customElements.whenDefined("fig-input-point"),
        customElements.whenDefined("fig-origin-grid"),
      ]);
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML =
        '<fig-input-point id="point" x="12.5" y="-4" units="rem" full></fig-input-point>';
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );

      const point = root.querySelector("#point") as HTMLElement;
      point.addEventListener("input", (event) => {
        point.dataset.lastInput = JSON.stringify(
          (event as CustomEvent).detail,
        );
      });
      point.addEventListener("change", (event) => {
        point.dataset.lastChange = JSON.stringify(
          (event as CustomEvent).detail,
        );
      });
      (point as HTMLElement & { activate(): void }).activate();
      await new Promise(requestAnimationFrame);
      const popup = document.querySelector(
        "dialog.fig-input-point-popup",
      ) as HTMLDialogElement & { anchor?: Element };
      const editor = popup?.querySelector("fig-origin-grid");
      return {
        registered: Boolean(customElements.get("fig-input-point")),
        buttonText: point.querySelector("fig-button")?.textContent?.trim(),
        popupOpen: popup?.hasAttribute("open"),
        popupAnchorIsPoint: popup?.anchor === point,
        popupOffset: popup?.getAttribute("offset"),
        editorValue: editor?.getAttribute("value"),
        editorFields: editor?.hasAttribute("fields"),
        editorAspectRatio: editor?.getAttribute("aspect-ratio"),
      };
    });

    expect(initial).toEqual({
      registered: true,
      buttonText: "X 12.5rem · Y -4rem",
      popupOpen: true,
      popupAnchorIsPoint: true,
      popupOffset: "0 8",
      editorValue: "12.5% -4%",
      editorFields: true,
      editorAspectRatio: "4/3",
    });

    const editor = page.locator(
      "dialog.fig-input-point-popup fig-origin-grid",
    );
    await editor.evaluate((element) => {
      element.dispatchEvent(
        new CustomEvent("input", {
          bubbles: true,
          detail: { value: "24% -4%", x: 24, y: -4 },
        }),
      );
    });
    await expect(page.locator("#point")).toHaveAttribute("x", "24");
    await expect(page.locator("#point")).toHaveAttribute(
      "data-last-input",
      '{"x":24,"y":-4}',
    );

    await editor.evaluate((element) => {
      element.dispatchEvent(
        new CustomEvent("change", {
          bubbles: true,
          detail: { value: "24% -8%", x: 24, y: -8 },
        }),
      );
    });
    await expect(page.locator("#point")).toHaveAttribute("y", "-8");
    await expect(page.locator("#point")).toHaveAttribute(
      "data-last-change",
      '{"x":24,"y":-8}',
    );

    const synced = await page.locator("#point").evaluate((point) => {
      point.setAttribute("x", "3.5");
      point.setAttribute("y", "7");
      const pointInput = point as HTMLElement & { units: string | null };
      pointInput.units = "%";
      const state = {
        buttonText: point.querySelector("fig-button")?.textContent?.trim(),
        editorValue: document
          .querySelector("dialog.fig-input-point-popup fig-origin-grid")
          ?.getAttribute("value"),
        unitsAttribute: point.getAttribute("units"),
      };
      pointInput.units = null;
      return {
        ...state,
        buttonTextAfterUnitsRemove:
          point.querySelector("fig-button")?.textContent?.trim(),
        unitsAttributeAfterRemove: point.getAttribute("units"),
      };
    });
    expect(synced).toEqual({
      buttonText: "X 3.5% · Y 7%",
      editorValue: "3.5% 7%",
      unitsAttribute: "%",
      buttonTextAfterUnitsRemove: "X 3.5 · Y 7",
      unitsAttributeAfterRemove: null,
    });
  });

  extendedTest("fig-editor registers fig-interpolation-swatch", async ({ page }) => {
    const state = await page.evaluate(async () => {
      await import("/fig-editor.js");
      await customElements.whenDefined("fig-interpolation-swatch");
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-interpolation-swatch size="large" value='{"type":"gradient","gradient":{"type":"linear","stops":[{"color":"#FF0000","position":0},{"color":"#4F9EFF","position":100}],"interpolationSpace":"oklch","hueInterpolation":"longer"}}'></fig-interpolation-swatch>`;
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const el = root.querySelector("fig-interpolation-swatch") as HTMLElement;
      return {
        registered: Boolean(customElements.get("fig-interpolation-swatch")),
        hasFill: Boolean(el?.querySelector(".fig-interpolation-swatch-fill")),
      };
    });
    expect(state).toEqual({ registered: true, hasFill: true });
  });

  extendedTest("fig-editor registers fig-select and easing uses it", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await import("/fig-editor.js");
      await Promise.all([
        customElements.whenDefined("fig-select"),
        customElements.whenDefined("fig-select-option"),
        customElements.whenDefined("fig-select-options"),
        customElements.whenDefined("fig-easing-curve"),
      ]);
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-easing-curve value="0, 0, 1, 1"></fig-easing-curve>`;
      const easing = root.querySelector("fig-easing-curve");
      const select = easing?.querySelector("fig-select");
      return {
        selectRegistered: Boolean(customElements.get("fig-select")),
        optionRegistered: Boolean(customElements.get("fig-select-option")),
        optionsRegistered: Boolean(customElements.get("fig-select-options")),
        easingUsesSelect: Boolean(select),
        selectedValue: select?.getAttribute("value"),
        triggerHasIcon: Boolean(
          select?.querySelector(
            ':scope > [slot="prepend-trigger"][data-fig-select-generated] svg',
          ),
        ),
      };
    });

    expect(result).toEqual({
      selectRegistered: true,
      optionRegistered: true,
      optionsRegistered: true,
      easingUsesSelect: true,
      selectedValue: "Linear",
      triggerHasIcon: true,
    });
  });

  extendedTest("fig-easing-curve preset icons include a tertiary dot grid", async ({
    page,
  }) => {
    const result = await page.evaluate(async () => {
      await import("/fig-editor.js");
      await customElements.whenDefined("fig-select");
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML =
        '<fig-easing-curve value="0, 0, 1, 1"></fig-easing-curve>';
      const easing = root.querySelector("fig-easing-curve");
      const bezierIcon = easing?.querySelector(
        'fig-select-option[value="Linear"] [slot="prepend"] svg',
      );
      const prepend = bezierIcon?.parentElement;
      const springIcon = easing?.querySelector(
        'fig-select-option[value="Gentle"] [slot="prepend"] svg',
      );
      const dots = Array.from(bezierIcon?.querySelectorAll("circle") || []);
      const springDots = Array.from(
        springIcon?.querySelectorAll("circle") || [],
      );
      return {
        prependTag: prepend?.tagName,
        dotCount: dots.length,
        firstDot: dots[0]
          ? {
              cx: dots[0].getAttribute("cx"),
              cy: dots[0].getAttribute("cy"),
              fill: dots[0].getAttribute("fill"),
            }
          : null,
        lastDot: dots.at(-1)
          ? {
              cx: dots.at(-1)?.getAttribute("cx"),
              cy: dots.at(-1)?.getAttribute("cy"),
            }
          : null,
        path: bezierIcon?.querySelector("path")?.getAttribute("d"),
        springDotCount: springDots.length,
        springDotFill: springDots[0]?.getAttribute("fill"),
      };
    });

    expect(result).toEqual({
      prependTag: "FIG-ICON",
      dotCount: 16,
      firstDot: {
        cx: "6.5",
        cy: "6.5",
        fill: "var(--figma-color-icon-tertiary)",
      },
      lastDot: { cx: "17.5", cy: "17.5" },
      path: expect.stringMatching(/^M6\.5,17\.5.*L17\.5,6\.5$/),
      springDotCount: 16,
      springDotFill: "var(--figma-color-icon-tertiary)",
    });
  });

  test("fig-easing-curve falls back to fig-dropdown without fig-editor", async ({
    page,
  }) => {
    const result = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML =
        '<fig-easing-curve value="0, 0, 1, 1"></fig-easing-curve>';
      const easing = root.querySelector("fig-easing-curve");
      const dropdown = easing?.querySelector("fig-dropdown");
      return {
        selectRegistered: Boolean(customElements.get("fig-select")),
        usesDropdown: Boolean(dropdown),
        usesSelect: Boolean(easing?.querySelector("fig-select")),
        value: dropdown?.getAttribute("value"),
        optionCount: dropdown?.querySelectorAll(
          ":scope > option, :scope > optgroup > option",
        ).length,
        groupCount: dropdown?.querySelectorAll(":scope > optgroup").length,
      };
    });

    expect(result).toEqual({
      selectRegistered: false,
      usesDropdown: true,
      usesSelect: false,
      value: "Linear",
      optionCount: 13,
      groupCount: 2,
    });
  });

  test("fig-easing-curve independently controls presets, text, and editor visibility", async ({
    page,
  }) => {
    const states = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML =
        '<fig-easing-curve value="0.42, 0, 0.58, 1"></fig-easing-curve>';
      const easing = root.querySelector("fig-easing-curve");
      if (!easing) throw new Error("Missing easing curve");

      const readState = () => ({
        presets: Boolean(easing.querySelector(".fig-easing-curve-select")),
        editor: Boolean(
          easing.querySelector(".fig-easing-curve-svg-container"),
        ),
        text: Boolean(easing.querySelector(".fig-easing-curve-value-input")),
      });

      const initial = readState();
      easing.setAttribute("presets", "false");
      easing.setAttribute("text", "false");
      const editorOnly = readState();
      easing.setAttribute("presets", "true");
      easing.setAttribute("text", "true");
      const restored = readState();
      easing.setAttribute("edit", "false");
      const presetOnly = readState();
      return { initial, editorOnly, restored, presetOnly };
    });

    expect(states).toEqual({
      initial: { presets: true, editor: true, text: true },
      editorOnly: { presets: false, editor: true, text: false },
      restored: { presets: true, editor: true, text: true },
      presetOnly: { presets: true, editor: false, text: false },
    });
  });

  test("fig-easing-curve accepts structured JSON with mode-aware type handling", async ({
    page,
  }) => {
    const states = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-easing-curve
          id="spring-with-mode"
          mode="spring"
          value='{"mass":1,"stiffness":200,"damping":12,"initialVelocity":2}'
        ></fig-easing-curve>
        <fig-easing-curve
          id="self-describing-spring"
          value='{"type":"spring","mass":2,"stiffness":150,"damping":18}'
        ></fig-easing-curve>
        <fig-easing-curve
          id="bezier-with-mode"
          mode="bezier"
          value='{"x1":0.25,"y1":-0.1,"x2":0.75,"y2":1.1}'
        ></fig-easing-curve>
        <fig-easing-curve
          id="missing-type"
          value='{"mass":1,"stiffness":200,"damping":12}'
        ></fig-easing-curve>
        <fig-easing-curve
          id="mode-mismatch"
          mode="bezier"
          value='{"type":"spring","mass":1,"stiffness":200,"damping":12}'
        ></fig-easing-curve>
      `;
      const read = (id) => {
        const easing = root.querySelector(`#${id}`);
        return { value: easing?.value, spring: easing?.spring ?? null };
      };
      return {
        springWithMode: read("spring-with-mode"),
        selfDescribingSpring: read("self-describing-spring"),
        bezierWithMode: read("bezier-with-mode"),
        missingType: read("missing-type"),
        modeMismatch: read("mode-mismatch"),
      };
    });

    expect(states).toEqual({
      springWithMode: {
        value: "spring(200, 12, 1, 2)",
        spring: {
          mass: 1,
          stiffness: 200,
          damping: 12,
          initialVelocity: 2,
        },
      },
      selfDescribingSpring: {
        value: "spring(150, 18, 2)",
        spring: {
          mass: 2,
          stiffness: 150,
          damping: 18,
          initialVelocity: 0,
        },
      },
      bezierWithMode: { value: "0.25, -0.10, 0.75, 1.10", spring: null },
      missingType: { value: "0.42, 0.00, 0.58, 1.00", spring: null },
      modeMismatch: { value: "0.42, 0.00, 0.58, 1.00", spring: null },
    });
  });

  test("fig-easing-curve value and spring properties accept structured objects", async ({
    page,
  }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = '<fig-easing-curve mode="spring"></fig-easing-curve>';
      const easing = root.querySelector("fig-easing-curve");
      if (!easing) throw new Error("Missing easing curve");

      easing.value = {
        mass: 2,
        stiffness: 150,
        damping: 18,
        initialVelocity: -1,
      };
      const fromValue = {
        value: easing.value,
        spring: easing.spring,
        attribute: JSON.parse(easing.getAttribute("value")),
      };

      easing.spring = { mass: 1, stiffness: 120, damping: 14 };
      let changeDetail = null;
      easing.addEventListener("change", (event) => {
        changeDetail = event.detail;
      });
      const select = easing.querySelector(".fig-easing-curve-select");
      select?.dispatchEvent(
        new CustomEvent("change", {
          detail: "Gentle",
          bubbles: true,
          composed: true,
        }),
      );
      return {
        fromValue,
        fromSpring: { value: easing.value, spring: easing.spring },
        changeDetail,
      };
    });

    expect(state.fromValue).toEqual({
      value: "spring(150, 18, 2, -1)",
      spring: {
        mass: 2,
        stiffness: 150,
        damping: 18,
        initialVelocity: -1,
      },
      attribute: {
        type: "spring",
        mass: 2,
        stiffness: 150,
        damping: 18,
        initialVelocity: -1,
      },
    });
    expect(state.fromSpring).toEqual({
      value: "spring(120, 14, 1)",
      spring: {
        mass: 1,
        stiffness: 120,
        damping: 14,
        initialVelocity: 0,
      },
    });
    expect(state.changeDetail).toMatchObject({
      mode: "spring",
      value: "spring(120, 14, 1)",
      preset: "Gentle",
      spring: {
        mass: 1,
        stiffness: 120,
        damping: 14,
        initialVelocity: 0,
      },
    });
  });

  test("fig-easing-curve uses a single numeric bounce input in spring mode", async ({
    page,
  }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-easing-curve
          id="spring-bounce"
          mode="spring"
          value="spring(200, 12, 1)"
        ></fig-easing-curve>
        <fig-easing-curve
          id="bezier-values"
          mode="bezier"
          value="0.42, 0, 0.58, 1"
        ></fig-easing-curve>
      `;

      const spring = root.querySelector("#spring-bounce");
      const bounceInput = spring?.querySelector(
        ".fig-easing-curve-value-input",
      );
      if (!spring || !bounceInput) throw new Error("Missing spring input");

      bounceInput.setAttribute("value", "0.42");
      bounceInput.dispatchEvent(
        new CustomEvent("input", { detail: 0.42, bubbles: true }),
      );

      return {
        springInputTag: bounceInput.tagName.toLowerCase(),
        springInputCount: spring.querySelectorAll(
          ".fig-easing-curve-value-input",
        ).length,
        springTextInputCount: spring.querySelectorAll("fig-input-text").length,
        springInputValue: bounceInput.getAttribute("value"),
        springInputMin: bounceInput.getAttribute("min"),
        springInputMax: bounceInput.getAttribute("max"),
        springInputLabel: bounceInput.getAttribute("aria-label"),
        springInputSlots: bounceInput.querySelectorAll("[slot]").length,
        springValue: spring.value,
        springDamping: spring.spring?.damping,
        bezierInputTag: root
          .querySelector("#bezier-values .fig-easing-curve-value-input")
          ?.tagName.toLowerCase(),
      };
    });

    expect(state).toEqual({
      springInputTag: "fig-input-number",
      springInputCount: 1,
      springTextInputCount: 0,
      springInputValue: "0.42",
      springInputMin: "0",
      springInputMax: "1",
      springInputLabel: "Spring bounce",
      springInputSlots: 0,
      springValue: "spring(200, 16.4049, 1)",
      springDamping: 16.4049,
      bezierInputTag: "fig-input-text",
    });
  });

  test("fig-easing-curve keeps the bounce handle at the first peak at full bounce", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-easing-curve
          mode="spring"
          value="spring(200, 0.2828, 1)"
          style="width: 240px"
        ></fig-easing-curve>
      `;
      await new Promise(requestAnimationFrame);

      const easing = root.querySelector("fig-easing-curve");
      const bounce = easing?.querySelector(
        '[data-handle="bounce"]',
      ) as SVGForeignObjectElement | null;
      const duration = easing?.querySelector(
        '[data-handle="duration"]',
      ) as SVGForeignObjectElement | null;
      const handle = bounce?.querySelector("fig-handle");
      if (!easing || !bounce || !duration || !handle) {
        throw new Error("Missing spring handles");
      }

      const rect = handle.getBoundingClientRect();
      handle.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          button: 0,
          buttons: 1,
          pointerId: 91,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2,
        }),
      );
      document.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          buttons: 1,
          pointerId: 91,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2 - 10,
        }),
      );
      const duringX = Number(bounce.getAttribute("x"));
      document.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          button: 0,
          buttons: 0,
          pointerId: 91,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2 - 10,
        }),
      );

      return {
        bounce: easing.querySelector(
          ".fig-easing-curve-value-input",
        )?.getAttribute("value"),
        duringX,
        afterX: Number(bounce.getAttribute("x")),
        durationX: Number(duration.getAttribute("x")),
      };
    });

    expect(state.bounce).toBe("1.00");
    expect(state.afterX).toBe(state.duringX);
    expect(state.afterX).toBeLessThan(state.durationX / 2);
  });

  for (const selectorCase of [
    { name: "fallback dropdown", selector: "fig-dropdown", loadEditor: false },
    { name: "internal fig-select", selector: "fig-select", loadEditor: true },
  ]) {
    const selectorTest = selectorCase.loadEditor ? extendedTest : test;
    selectorTest(`fig-easing-curve normalizes ${selectorCase.name} events at the host`, async ({
      page,
    }) => {
      const events = await page.evaluate(async ({ selector, loadEditor }) => {
        if (loadEditor) {
          await import("/fig-editor.js");
          await customElements.whenDefined("fig-select");
        }
        const root = document.querySelector("#fixture-root");
        if (!root) throw new Error("Missing #fixture-root");
        root.innerHTML =
          '<fig-easing-curve value="0, 0, 1, 1"></fig-easing-curve>';
        const select = root.querySelector(`fig-easing-curve ${selector}`);
        if (!select) throw new Error(`Missing internal ${selector}`);

        const received = [];
        for (const type of ["input", "optionhover", "change"]) {
          root.addEventListener(type, (event) => {
            received.push({
              type: event.type,
              target: event.target?.tagName,
              detail: event.detail,
            });
          });
          select.dispatchEvent(
            new CustomEvent(type, {
              detail: "Ease in",
              bubbles: true,
              composed: true,
            }),
          );
        }
        return received;
      }, selectorCase);

      const detail = {
        mode: "bezier",
        value: "0.42, 0.00, 1.00, 1.00",
        cssValue: "cubic-bezier(0.42, 0.00, 1.00, 1.00)",
        preset: "Ease in",
      };
      expect(events).toEqual([
        { type: "input", target: "FIG-EASING-CURVE", detail },
        { type: "change", target: "FIG-EASING-CURVE", detail },
      ]);
    });
  }

  for (const contract of componentContracts) {
    test(`${contract.tag}: mounts without runtime errors`, async ({ page }) => {
      const errors = collectPageErrors(page);
      await mountContract(page, contract);

      await expect
        .poll(async () => getContractElementCount(page, contract), {
          message: `${contract.tag} fixture should create its target element`,
        })
        .toBeGreaterThan(0);

      expect(errors.pageErrors, `${contract.tag} page errors`).toEqual([]);
      expect(errors.consoleErrors, `${contract.tag} console errors`).toEqual([]);
    });

    for (const attribute of contract.attributes ?? []) {
      test(`${contract.tag}: ${attribute.name} attribute`, async ({ page }) => {
        await mountContract(page, contract);
        const actual = await runAttributeContract(
          page,
          contract,
          attribute.attribute,
          attribute.value,
        );

        expect(actual).toBe(attribute.expected ?? attribute.value);
      });
    }

    for (const property of contract.properties ?? []) {
      test(`${contract.tag}: ${property.name}`, async ({ page }) => {
        await mountContract(page, contract);
        const actual = await runPropertyContract(
          page,
          contract,
          property.property,
          property.value,
        );

        if (typeof property.expected === "boolean") {
          expect(Boolean(actual)).toBe(property.expected);
        } else {
          expect(String(actual)).toBe(String(property.expected));
        }
      });
    }

    for (const eventContract of contract.events ?? []) {
      test(`${contract.tag}: ${eventContract.name}`, async ({ page }) => {
        await mountContract(page, contract);
        const events = await runEventContract(page, contract, eventContract);

        expect(events.length).toBeGreaterThan(0);
        const last = events[events.length - 1];
        expect(last.type).toBe(eventContract.event);
        if ("expectedDetail" in eventContract) {
          expect(last.detail).toEqual(eventContract.expectedDetail);
        }
      });
    }
  }
});

test("fig-button destructive variants use danger colors", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-button id="destructive" variant="destructive">Delete</fig-button>
      <fig-button id="destructive-secondary" variant="destructiveSecondary">Destructive secondary</fig-button>
      <fig-button id="destructive-ghost" variant="destructiveGhost">Destructive ghost</fig-button>
      <fig-button id="destructive-link" variant="destructiveLink">Destructive link</fig-button>
    `;
  });

  const button = page.locator("#destructive");
  const styles = () =>
    button.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        backgroundColor: style.backgroundColor,
        color: style.color,
      };
    });
  const resolveTokens = async (backgroundToken: string, colorToken: string) =>
    page.evaluate(
      ([background, color]) => {
        const probe = document.createElement("div");
        probe.style.backgroundColor = `var(${background})`;
        probe.style.color = `var(${color})`;
        document.body.append(probe);
        const style = getComputedStyle(probe);
        const resolved = {
          backgroundColor: style.backgroundColor,
          color: style.color,
        };
        probe.remove();
        return resolved;
      },
      [backgroundToken, colorToken],
    );

  expect(await styles()).toEqual(
    await resolveTokens("--figma-color-bg-danger", "--figma-color-text-ondanger"),
  );

  await button.hover();
  expect(await styles()).toEqual(
    await resolveTokens(
      "--figma-color-bg-danger-hover",
      "--figma-color-text-ondanger",
    ),
  );

  await page.mouse.down();
  expect(await styles()).toEqual(
    await resolveTokens(
      "--figma-color-bg-danger-pressed",
      "--figma-color-text-ondanger-secondary",
    ),
  );
  await page.mouse.up();

  const secondary = page.locator("#destructive-secondary");
  await secondary.hover();
  const secondaryStyles = await secondary.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundColor: style.backgroundColor,
      color: style.color,
    };
  });
  expect(secondaryStyles).toEqual(
    await resolveTokens(
      "--figma-color-bg-danger-tertiary",
      "--figma-color-text-danger",
    ),
  );

  const ghost = page.locator("#destructive-ghost");
  await ghost.hover();
  const ghostStyles = await ghost.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundColor: style.backgroundColor,
      color: style.color,
    };
  });
  expect(ghostStyles).toEqual(
    await resolveTokens(
      "--figma-color-bg-danger-tertiary",
      "--figma-color-text-danger",
    ),
  );

  const link = page.locator("#destructive-link");
  await link.hover();
  await page.mouse.down();
  const linkStyles = await link.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundColor: style.backgroundColor,
      color: style.color,
    };
  });
  expect(linkStyles).toEqual(
    await resolveTokens(
      "--figma-color-bg-danger-tertiary",
      "--figma-color-text-danger-secondary",
    ),
  );
  await page.mouse.up();
});

test("fig-icon maps chevron to size-specific tokens", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-icon id="medium-chevron" name="chevron"></fig-icon>
      <fig-icon id="small-chevron" name="chevron" size="small"></fig-icon>
    `;
  });

  const iconVars = await page.evaluate(() => ({
    medium: (document.querySelector("#medium-chevron") as HTMLElement).style
      .getPropertyValue("--icon"),
    small: (document.querySelector("#small-chevron") as HTMLElement).style
      .getPropertyValue("--icon"),
  }));

  expect(iconVars).toEqual({
    medium: "var(--icon-24-chevron)",
    small: "var(--icon-16-chevron)",
  });
});

test("core scalar controls share the authored default contract", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);

    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="slider" value="75" default="25"></fig-slider>
        <fig-input-number id="number" value="16" default="4"></fig-input-number>
        <fig-input-text id="text" value="Hello" default="Untitled"></fig-input-text>
        <fig-checkbox id="checkbox" checked default-checked="false"></fig-checkbox>
        <fig-switch id="switch" checked default-checked="false"></fig-switch>
        <fig-input-color id="color" value="#0D99FF" default="#D9D9D9"></fig-input-color>
      `;
      const results: Record<string, unknown> = {};
      for (const id of [
        "slider",
        "number",
        "text",
        "checkbox",
        "switch",
        "color",
      ]) {
        const control = root.querySelector(`#${id}`) as HTMLElement & {
          value: unknown;
          checked?: boolean;
          default: unknown;
          defaultValue: unknown;
          isDefault: boolean;
          resetToDefault(): void;
        };
        const events: Array<{ type: string; detail: unknown }> = [];
        control.addEventListener("input", (event) =>
          events.push({
            type: event.type,
            detail: (event as CustomEvent).detail,
          }),
        );
        control.addEventListener("change", (event) =>
          events.push({
            type: event.type,
            detail: (event as CustomEvent).detail,
          }),
        );
        const before = {
          value: control.value,
          checked: control.checked,
          default: control.default,
          defaultValue: control.defaultValue,
          isDefault: control.isDefault,
        };
        control.resetToDefault();
        results[id] = {
          before,
          after: {
            value: control.value,
            checked: control.checked,
            isDefault: control.isDefault,
          },
          events,
        };
      }

      const number = root.querySelector("#number") as HTMLElement & {
        value: unknown;
        default: number;
        resetToDefault(): void;
      };
      number.setAttribute("value", "8");
      number.setAttribute("default", "6");
      const runtimeDefault = {
        value: number.value,
        default: number.default,
      };
      number.setAttribute("disabled", "");
      const disabledEvents: string[] = [];
      number.addEventListener("input", () => disabledEvents.push("input"));
      number.addEventListener("change", () => disabledEvents.push("change"));
      number.resetToDefault();
      results.runtimeDefault = {
        ...runtimeDefault,
        afterDisabledReset: number.value,
        disabledEvents,
      };
      number.removeAttribute("disabled");
      number.setAttribute("min", "5");
      number.setAttribute("default", "invalid");
      results.invalidNumericDefault = {
        value: number.value,
        default: number.default,
      };
      return results;
    });

    expect(state.slider).toMatchObject({
      before: { value: "75", default: 25, defaultValue: 25, isDefault: false },
      after: { value: "25", isDefault: true },
    });
    expect(state.number).toMatchObject({
      before: { value: 16, default: 4, defaultValue: 4, isDefault: false },
      after: { value: 4, isDefault: true },
    });
    expect(state.text).toMatchObject({
      before: {
        value: "Hello",
        default: "Untitled",
        defaultValue: "Untitled",
        isDefault: false,
      },
      after: { value: "Untitled", isDefault: true },
    });
    expect(state.switch).toMatchObject({
      before: { checked: true, default: false, defaultValue: false },
      after: { checked: false, isDefault: true },
    });
    expect(state.checkbox).toMatchObject({
      before: { checked: true, default: false, defaultValue: false },
      after: { checked: false, isDefault: true },
    });
    expect(state.color).toMatchObject({
      before: {
        value: "#0D99FF",
        default: "#D9D9D9",
        defaultValue: "#D9D9D9",
      },
      after: { value: "#D9D9D9", isDefault: true },
    });
    for (const id of [
      "slider",
      "number",
      "text",
      "checkbox",
      "switch",
      "color",
    ]) {
      expect(
        (state[id] as { events: Array<{ type: string }> }).events.map(
          (event) => event.type,
        ),
      ).toEqual(["input", "change"]);
    }
    expect(state.runtimeDefault).toEqual({
      value: 8,
      default: 6,
      afterDisabledReset: 8,
      disabledEvents: [],
    });
    expect(state.invalidNumericDefault).toEqual({
      value: 8,
      default: 5,
    });
  });

test("serialized controls reset canonically and file resets clear local files", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);

    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-palette id="palette" value='["#0D99FF"]' default='["#D9D9D9"]'></fig-input-palette>
        <fig-input-gradient id="gradient"
          value='{"type":"gradient","gradient":{"type":"linear","angle":45,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#9747FF","opacity":100}]}}'
          default='{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#D9D9D9","opacity":100},{"position":100,"color":"#737373","opacity":100}]}}'>
        </fig-input-gradient>
        <fig-easing-curve id="easing" value="0, 0, 1, 1" default="0.42, 0, 0.58, 1"></fig-easing-curve>
        <fig-input-file id="file"
          url="/current.png"
          filename="current.png"
          default-url="/default.png"
          default-filename="default.png">
        </fig-input-file>
      `;
    });
    await page.waitForTimeout(80);

    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const results: Record<string, unknown> = {};
      for (const id of ["palette", "gradient", "easing"]) {
        const control = root.querySelector(`#${id}`) as HTMLElement & {
          value: unknown;
          default: unknown;
          defaultValue: unknown;
          isDefault: boolean;
          resetToDefault(): void;
        };
        const defaultValue = control.defaultValue;
        if (Array.isArray(defaultValue)) defaultValue.push("mutation");
        if (defaultValue && typeof defaultValue === "object") {
          Object.assign(defaultValue, { mutation: true });
        }
        const events: string[] = [];
        control.addEventListener("input", () => events.push("input"));
        control.addEventListener("change", () => events.push("change"));
        const before = {
          isDefault: control.isDefault,
          aliasUnaffected:
            JSON.stringify(control.default) ===
            JSON.stringify(control.defaultValue),
        };
        control.resetToDefault();
        results[id] = {
          before,
          isDefault: control.isDefault,
          events,
        };
      }

      const file = root.querySelector("#file") as HTMLElement & {
        files: FileList | null;
        default: { url: string; filename: string };
        defaultValue: { url: string; filename: string };
        isDefault: boolean;
        resetToDefault(): void;
      };
      const nativeInput = file.querySelector(
        'input[type="file"]',
      ) as HTMLInputElement;
      const transfer = new DataTransfer();
      transfer.items.add(new File(["local"], "local.png", { type: "image/png" }));
      nativeInput.files = transfer.files;
      nativeInput.dispatchEvent(new Event("change", { bubbles: true }));
      const fileEvents: string[] = [];
      file.addEventListener("input", () => fileEvents.push("input"));
      file.addEventListener("change", () => fileEvents.push("change"));
      const beforeFileReset = {
        value: (file as unknown as { value: string }).value,
        isDefault: file.isDefault,
        defaultsEqual:
          JSON.stringify(file.default) === JSON.stringify(file.defaultValue),
      };
      file.resetToDefault();
      results.file = {
        beforeFileReset,
        files: file.files,
        url: file.getAttribute("url"),
        filename: file.getAttribute("filename"),
        isDefault: file.isDefault,
        events: fileEvents,
      };
      return results;
    });

    for (const id of ["palette", "gradient", "easing"]) {
      expect(state[id]).toEqual({
        before: { isDefault: false, aliasUnaffected: true },
        isDefault: true,
        events: ["input", "change"],
      });
    }
    expect(state.file).toEqual({
      beforeFileReset: {
        value: "local.png",
        isDefault: false,
        defaultsEqual: true,
      },
      files: null,
      url: "/default.png",
      filename: "default.png",
      isDefault: true,
      events: ["input", "change"],
    });
  });

test("fig-icon maps audio to its 24px token", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `<fig-icon id="audio-icon" name="audio"></fig-icon>`;
  });

  const result = await page.evaluate(() => ({
    iconVar: (document.querySelector("#audio-icon") as HTMLElement).style
      .getPropertyValue("--icon"),
    token: getComputedStyle(document.documentElement)
      .getPropertyValue("--icon-24-audio")
      .trim(),
  }));

  expect(result.iconVar).toBe("var(--icon-24-audio)");
  expect(result.token.startsWith('url("data:image/svg+xml,')).toBe(true);
});

test("fig-icon maps angle to its 24px token", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `<fig-icon id="angle-icon" name="angle"></fig-icon>`;
  });

  const result = await page.evaluate(() => ({
    iconVar: (document.querySelector("#angle-icon") as HTMLElement).style
      .getPropertyValue("--icon"),
    token: getComputedStyle(document.documentElement)
      .getPropertyValue("--icon-24-angle")
      .trim(),
  }));

  expect(result.iconVar).toBe("var(--icon-24-angle)");
  expect(result.token.startsWith('url("data:image/svg+xml,')).toBe(true);
});

test("fig-icon maps rotate3d to its 24px token", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `<fig-icon id="rotate3d-icon" name="rotate3d"></fig-icon>`;
  });

  const result = await page.evaluate(() => ({
    iconVar: (document.querySelector("#rotate3d-icon") as HTMLElement).style
      .getPropertyValue("--icon"),
    token: getComputedStyle(document.documentElement)
      .getPropertyValue("--icon-24-rotate3d")
      .trim(),
  }));

  expect(result.iconVar).toBe("var(--icon-24-rotate3d)");
  expect(result.token.startsWith('url("data:image/svg+xml,')).toBe(true);
});

test("fig-icon maps globe to size-specific tokens", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-icon id="medium-globe" name="globe"></fig-icon>
      <fig-icon id="small-globe" name="globe" size="small"></fig-icon>
    `;
  });

  const iconVars = await page.evaluate(() => ({
    medium: (document.querySelector("#medium-globe") as HTMLElement).style
      .getPropertyValue("--icon"),
    small: (document.querySelector("#small-globe") as HTMLElement).style
      .getPropertyValue("--icon"),
  }));

  expect(iconVars).toEqual({
    medium: "var(--icon-24-globe)",
    small: "var(--icon-16-globe)",
  });
});

test("fig-icon maps warning to size-specific tokens", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-icon id="medium-warning" name="warning"></fig-icon>
      <fig-icon id="small-warning" name="warning" size="small"></fig-icon>
    `;
  });

  const iconVars = await page.evaluate(() => ({
    medium: (document.querySelector("#medium-warning") as HTMLElement).style
      .getPropertyValue("--icon"),
    small: (document.querySelector("#small-warning") as HTMLElement).style
      .getPropertyValue("--icon"),
  }));

  expect(iconVars).toEqual({
    medium: "var(--icon-24-warning)",
    small: "var(--icon-16-warning)",
  });

  const resolved = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement);
    return {
      medium: styles.getPropertyValue("--icon-24-warning").trim(),
      small: styles.getPropertyValue("--icon-16-warning").trim(),
    };
  });

  expect(resolved.medium.startsWith('url("data:image/svg+xml,')).toBe(true);
  expect(resolved.small.startsWith('url("data:image/svg+xml,')).toBe(true);
});

test("fig-icon maps trash to size-specific tokens", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-icon id="medium-trash" name="trash"></fig-icon>
      <fig-icon id="small-trash" name="trash" size="small"></fig-icon>
    `;
  });

  const result = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement);
    return {
      iconVars: {
        medium: (document.querySelector("#medium-trash") as HTMLElement).style
          .getPropertyValue("--icon"),
        small: (document.querySelector("#small-trash") as HTMLElement).style
          .getPropertyValue("--icon"),
      },
      resolved: {
        medium: styles.getPropertyValue("--icon-24-trash").trim(),
        small: styles.getPropertyValue("--icon-16-trash").trim(),
      },
    };
  });

  expect(result.iconVars).toEqual({
    medium: "var(--icon-24-trash)",
    small: "var(--icon-16-trash)",
  });
  expect(result.resolved.medium.startsWith('url("data:image/svg+xml,')).toBe(
    true,
  );
  expect(result.resolved.small.startsWith('url("data:image/svg+xml,')).toBe(
    true,
  );
});

test("fig-icon maps copy to size-specific tokens", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-icon id="medium-copy" name="copy"></fig-icon>
      <fig-icon id="small-copy" name="copy" size="small"></fig-icon>
    `;
  });

  const result = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement);
    return {
      iconVars: {
        medium: (document.querySelector("#medium-copy") as HTMLElement).style
          .getPropertyValue("--icon"),
        small: (document.querySelector("#small-copy") as HTMLElement).style
          .getPropertyValue("--icon"),
      },
      resolved: {
        medium: styles.getPropertyValue("--icon-24-copy").trim(),
        small: styles.getPropertyValue("--icon-16-copy").trim(),
      },
    };
  });

  expect(result.iconVars).toEqual({
    medium: "var(--icon-24-copy)",
    small: "var(--icon-16-copy)",
  });
  expect(result.resolved.medium.startsWith('url("data:image/svg+xml,')).toBe(
    true,
  );
  expect(result.resolved.small.startsWith('url("data:image/svg+xml,')).toBe(
    true,
  );
});

test("fig-icon maps color aliases to icon color tokens", async ({ page }) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-icon id="primary-icon" name="add" color="primary"></fig-icon>
      <fig-icon id="secondary-icon" name="add" color="secondary"></fig-icon>
      <fig-icon id="tertiary-icon" name="add" color="tertiary"></fig-icon>
      <fig-icon id="disabled-icon" name="add" color="disabled"></fig-icon>
      <fig-icon id="brand-icon" name="add" color="brand"></fig-icon>
      <fig-icon id="component-icon" name="add" color="component"></fig-icon>
      <fig-icon id="danger-icon" name="add" color="danger"></fig-icon>
      <fig-icon id="success-icon" name="add" color="success"></fig-icon>
      <fig-icon id="warning-icon" name="add" color="warning"></fig-icon>
      <fig-icon id="selected-icon" name="add" color="selected"></fig-icon>
      <fig-icon id="variable-icon" name="add" color="var(--custom-icon-color)"></fig-icon>
      <fig-icon id="literal-icon" name="add" color="#ff0000"></fig-icon>
    `;
  });

  const colors = await page.evaluate(() => {
    const background = (id: string) =>
      (document.querySelector(`#${id}`) as HTMLElement).style.backgroundColor;
    return {
      primary: background("primary-icon"),
      secondary: background("secondary-icon"),
      tertiary: background("tertiary-icon"),
      disabled: background("disabled-icon"),
      brand: background("brand-icon"),
      component: background("component-icon"),
      danger: background("danger-icon"),
      success: background("success-icon"),
      warning: background("warning-icon"),
      selected: background("selected-icon"),
      variable: background("variable-icon"),
      literal: background("literal-icon"),
    };
  });

  expect(colors).toEqual({
    primary: "var(--figma-color-icon)",
    secondary: "var(--figma-color-icon-secondary)",
    tertiary: "var(--figma-color-icon-tertiary)",
    disabled: "var(--figma-color-icon-disabled)",
    brand: "var(--figma-color-icon-brand)",
    component: "var(--figma-color-icon-component)",
    danger: "var(--figma-color-icon-danger)",
    success: "var(--figma-color-icon-success)",
    warning: "var(--figma-color-icon-warning)",
    selected: "var(--figma-color-icon-selected)",
    variable: "var(--custom-icon-color)",
    literal: "rgb(255, 0, 0)",
  });
});

test("fig-icon applies color to slotted svg instead of painting a background", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(() => {
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-icon id="slotted-colored" color="secondary"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 6h12v12H6z" fill="currentColor"></path></svg></fig-icon>
      <fig-icon id="slotted-plain"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 6h12v12H6z" fill="currentColor"></path></svg></fig-icon>
      <fig-icon id="masked-colored" name="add" color="secondary"></fig-icon>
    `;
  });

  const result = await page.evaluate(() => {
    const read = (id: string) => {
      const el = document.querySelector(`#${id}`) as HTMLElement;
      const styles = getComputedStyle(el);
      const svg = el.querySelector("svg");
      return {
        backgroundColor: styles.backgroundColor,
        maskImage: styles.maskImage,
        svgColor: svg ? getComputedStyle(svg).color : null,
      };
    };
    const secondary = getComputedStyle(document.documentElement)
      .getPropertyValue("--figma-color-icon-secondary")
      .trim();
    const probe = document.createElement("span");
    probe.style.color = secondary;
    document.body.append(probe);
    const secondaryRgb = getComputedStyle(probe).color;
    probe.remove();
    return {
      slottedColored: read("slotted-colored"),
      slottedPlain: read("slotted-plain"),
      maskedColored: read("masked-colored"),
      secondaryRgb,
    };
  });

  // Slotted SVGs paint themselves: no background block, color drives currentColor.
  expect(result.slottedColored.backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(result.slottedColored.maskImage).toBe("none");
  expect(result.slottedColored.svgColor).toBe(result.secondaryRgb);

  // Without a color attribute the slotted SVG keeps inheriting from its context.
  expect(result.slottedPlain.backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(result.slottedPlain.svgColor).not.toBe(result.secondaryRgb);

  // Masked icons still tint via background-color.
  expect(result.maskedColored.backgroundColor).toBe(result.secondaryRgb);
  expect(result.maskedColored.maskImage).not.toBe("none");
});

extendedDescribe("AI lab styling components", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.addStyleTag({ url: "/fig-lab.css" });
    await page.addStyleTag({ url: "/fig-editor.css" });
    await page.evaluate(async () => {
      await Promise.all([
        import("/fig-editor.js"),
        import("/fig-lab.js"),
      ]);
      await Promise.all([
        customElements.whenDefined("fig-ai-prompt"),
        customElements.whenDefined("fig-ai-context"),
        customElements.whenDefined("fig-attachment"),
        customElements.whenDefined("fig-attachments"),
        customElements.whenDefined("fig-chat-message"),
        customElements.whenDefined("fig-select"),
      ]);
    });
  });

  test("registers as a presentation-only prompt layout", async ({ page }) => {
    await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="width:240px">
          <fig-ai-prompt>
            <fig-input-text multiline placeholder="Describe your idea" aria-label="Describe your idea"></fig-input-text>
            <fig-footer>
              <fig-button variant="ghost" icon aria-label="Add attachment">
                <fig-icon name="add"></fig-icon>
              </fig-button>
              <fig-stack>
                <fig-select value="auto" aria-label="Model">
                  <fig-select-options>
                    <fig-select-option value="auto">Auto</fig-select-option>
                    <fig-select-option value="fast">Fast</fig-select-option>
                  </fig-select-options>
                </fig-select>
                <fig-button icon aria-label="Send prompt">
                  <fig-icon name="send"></fig-icon>
                </fig-button>
              </fig-stack>
            </fig-footer>
          </fig-ai-prompt>
        </div>
      `;
    });

    const prompt = page.locator("fig-ai-prompt");
    const layout = await prompt.evaluate((element) => {
      const input = element.querySelector("fig-input-text");
      const textarea = input?.querySelector("textarea");
      const footer = element.querySelector("fig-footer");
      const model = element.querySelector("fig-select");
      const sendIcon = element.querySelector(
        'fig-button[aria-label="Send prompt"] fig-icon',
      );
      const buttons = element.querySelectorAll("fig-button");
      const hostRect = element.getBoundingClientRect();
      const inputRect = input?.getBoundingClientRect();
      const textareaRect = textarea?.getBoundingClientRect();
      const footerRect = footer?.getBoundingClientRect();
      const addRect = buttons[0]?.getBoundingClientRect();
      const settingsRect = buttons[1]?.getBoundingClientRect();
      return {
        registered: Boolean(customElements.get("fig-ai-prompt")),
        directChildren: Array.from(element.children).map((child) =>
          child.tagName.toLowerCase(),
        ),
        width: hostRect.width,
        marginInline: getComputedStyle(element).marginInline,
        minHeight: hostRect.height,
        inputFontSize: textarea ? getComputedStyle(textarea).fontSize : null,
        inputPosition: input ? getComputedStyle(input).position : null,
        inputPadding: textarea
          ? getComputedStyle(textarea).paddingLeft
          : null,
        inputPaddingBottom: textarea
          ? getComputedStyle(textarea).paddingBottom
          : null,
        inputReachesPromptEdges:
          Boolean(inputRect) &&
          Math.abs((inputRect?.left ?? 0) - hostRect.left) <= 2 &&
          Math.abs((inputRect?.right ?? 0) - hostRect.right) <= 2 &&
          Math.abs((inputRect?.top ?? 0) - hostRect.top) <= 2,
        inputEndsAboveFooter:
          Boolean(inputRect && footerRect) &&
          inputRect.bottom <= footerRect.top,
        textareaFillsInputHeight:
          Boolean(inputRect && textareaRect) &&
          Math.abs((textareaRect?.top ?? 0) - (inputRect?.top ?? 0)) <= 1 &&
          Math.abs((textareaRect?.bottom ?? 0) - (inputRect?.bottom ?? 0)) <= 1,
        modelValue: model?.getAttribute("value"),
        sendIconVar: (sendIcon as HTMLElement | null)?.style.getPropertyValue(
          "--icon",
        ),
        actionsSeparated:
          Boolean(addRect && settingsRect) && addRect.left < settingsRect.left,
      };
    });

    expect(layout).toEqual({
      registered: true,
      directChildren: ["fig-input-text", "fig-footer"],
      width: 208,
      marginInline: "16px",
      minHeight: 128,
      inputFontSize: "13px",
      inputPosition: "static",
      inputPadding: "16px",
      inputPaddingBottom: "0px",
      inputReachesPromptEdges: true,
      inputEndsAboveFooter: true,
      textareaFillsInputHeight: true,
      modelValue: "auto",
      sendIconVar: "var(--icon-24-send)",
      actionsSeparated: true,
    });

    await prompt.locator("textarea").focus();
    await expect
      .poll(() =>
        prompt.evaluate((element) => getComputedStyle(element).outlineStyle),
      )
      .not.toBe("none");

    await prompt.locator("fig-footer fig-button").first().focus();
    await expect
      .poll(() =>
        prompt.evaluate((element) => getComputedStyle(element).outlineStyle),
      )
      .toBe("none");

    await prompt.locator("fig-input-text").evaluate((input) => {
      input.setAttribute("disabled", "");
    });
    await expect
      .poll(() =>
        prompt
          .locator("fig-input-text")
          .evaluate((input) => getComputedStyle(input).boxShadow),
      )
      .toBe("none");
  });

  test("stacks fig-ai-context as an open container above the prompt", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="width:240px">
          <fig-ai-context aria-label="Prompt context">
            <fig-attachments aria-label="Prompt attachments">
              <fig-attachment name="reference.png"></fig-attachment>
              <fig-attachment name="brief.pdf"></fig-attachment>
            </fig-attachments>
            <fig-stack>
              <fig-icon name="checkmark"></fig-icon>
              <span>Indexed 24 files</span>
            </fig-stack>
          </fig-ai-context>
          <fig-ai-prompt>
            <fig-input-text multiline aria-label="Describe your idea"></fig-input-text>
            <fig-footer>
              <fig-button icon aria-label="Send prompt">
                <fig-icon name="send"></fig-icon>
              </fig-button>
            </fig-footer>
          </fig-ai-prompt>
        </div>
      `;
    });

    const result = await page.evaluate(() => {
      const context = document.querySelector("fig-ai-context");
      const prompt = document.querySelector("fig-ai-prompt");
      const attachments = context?.querySelector("fig-attachments");
      const contextRect = context?.getBoundingClientRect();
      const promptRect = prompt?.getBoundingClientRect();
      return {
        registered: Boolean(customElements.get("fig-ai-context")),
        isSiblingOfPrompt: context?.nextElementSibling === prompt,
        display: context ? getComputedStyle(context).display : null,
        flexDirection: context
          ? getComputedStyle(context).flexDirection
          : null,
        attachmentsVisible: Boolean(
          attachments && (attachments as HTMLElement).offsetHeight > 0,
        ),
        startsAbovePrompt:
          Boolean(contextRect && promptRect) &&
          (contextRect?.top ?? 0) < (promptRect?.top ?? 0),
        tucksUnderPrompt:
          Boolean(contextRect && promptRect) &&
          (contextRect?.bottom ?? 0) > (promptRect?.top ?? 0) + 8,
        negativeMargin: context
          ? parseFloat(getComputedStyle(context).marginBottom) < 0
          : false,
      };
    });

    expect(result).toEqual({
      registered: true,
      isSiblingOfPrompt: true,
      display: "flex",
      flexDirection: "column",
      attachmentsVisible: true,
      startsAbovePrompt: true,
      tucksUnderPrompt: true,
      negativeMargin: true,
    });
  });

  test("composes square attachment previews with wrapping and fallback states", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-attachments aria-label="Prompt attachments" style="width:100px">
          <fig-attachment id="image-attachment" name="reference.png" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Crect width='16' height='16' fill='red'/%3E%3C/svg%3E"></fig-attachment>
          <fig-attachment id="file-attachment" name="brief.pdf"></fig-attachment>
          <fig-attachment name="notes.txt"></fig-attachment>
        </fig-attachments>
      `;
    });

    const result = await page.evaluate(async () => {
      const container = document.querySelector("fig-attachments");
      const imageAttachment = document.querySelector("#image-attachment");
      const fileAttachment = document.querySelector("#file-attachment");
      const image = imageAttachment?.querySelector("fig-image");
      const mediaImage = image?.querySelector("img");
      const tooltip = imageAttachment?.querySelector("fig-tooltip");
      const items = Array.from(
        container?.querySelectorAll(":scope > fig-attachment") || [],
      );
      const rects = items.map((item) => item.getBoundingClientRect());
      const heightBeforeLoading =
        imageAttachment?.getBoundingClientRect().height ?? 0;
      const spinner = document.createElement("fig-spinner");
      spinner.setAttribute("slot", "overlay");
      spinner.setAttribute("data-loading-indicator", "");
      spinner.setAttribute("data-generated", "");
      image?.append(spinner);
      await new Promise(requestAnimationFrame);
      const heightWhileLoading =
        imageAttachment?.getBoundingClientRect().height ?? 0;
      return {
        registered:
          Boolean(customElements.get("fig-attachment")) &&
          Boolean(customElements.get("fig-attachments")),
        containerRole: container?.getAttribute("role"),
        itemRoles: items.map((item) => item.getAttribute("role")),
        aspectRatio: image?.getAttribute("aspect-ratio"),
        fit: image?.getAttribute("fit"),
        full: image?.hasAttribute("full"),
        alt: mediaImage?.getAttribute("alt"),
        tooltip: tooltip?.getAttribute("text"),
        imageSize: imageAttachment?.getBoundingClientRect().width,
        isSquare:
          Math.abs(
            (imageAttachment?.getBoundingClientRect().width ?? 0) -
              (imageAttachment?.getBoundingClientRect().height ?? 0),
          ) <= 0.5,
        loadingHeightStable:
          Math.abs(heightBeforeLoading - heightWhileLoading) <= 0.5,
        spinnerFlexShrink: getComputedStyle(spinner).flexShrink,
        wrapped:
          rects.length === 3 &&
          Math.abs(rects[0].top - rects[1].top) <= 0.5 &&
          rects[2].top > rects[0].top,
        fallback:
          fileAttachment?.hasAttribute("data-fallback") &&
          fileAttachment.querySelector(".fig-attachment-fallback")?.textContent,
      };
    });

    expect(result).toEqual({
      registered: true,
      containerRole: "list",
      itemRoles: ["listitem", "listitem", "listitem"],
      aspectRatio: "1/1",
      fit: "cover",
      full: true,
      alt: "reference.png",
      tooltip: "reference.png",
      imageSize: 40,
      isSquare: true,
      loadingHeightStable: true,
      spinnerFlexShrink: "0",
      wrapped: true,
      fallback: "PDF",
    });

    await page.locator("#image-attachment").evaluate((attachment) => {
      attachment.setAttribute("src", "data:image/png;base64,broken");
    });
    await expect
      .poll(() =>
        page
          .locator("#image-attachment")
          .evaluate((attachment) => attachment.hasAttribute("data-fallback")),
      )
      .toBe(true);
  });

  test("reveals a keyboard-accessible remove control and emits a cancelable request", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-attachment id="removable" value="asset-1" name="reference.png" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'/%3E"></fig-attachment>
        <fig-attachment id="fixed" name="fixed.png" removable="false"></fig-attachment>
        <fig-attachment id="disabled" name="disabled.png" disabled></fig-attachment>
      `;
      const attachment = document.querySelector("#removable");
      attachment?.addEventListener("remove", (event) => {
        const customEvent = event as CustomEvent;
        customEvent.preventDefault();
        (window as typeof window & { attachmentRemove?: unknown }).attachmentRemove = {
          defaultPrevented: customEvent.defaultPrevented,
          value: customEvent.detail.value,
          name: customEvent.detail.name,
          src: customEvent.detail.src,
          attachmentMatches: customEvent.detail.attachment === attachment,
        };
      });
    });

    const removeButton = page.locator("#removable .fig-attachment-remove");
    await expect(removeButton).toHaveCSS("opacity", "0");
    await page.locator("#removable").hover();
    await expect(removeButton).toHaveCSS("opacity", "1");
    await expect(removeButton).toHaveAttribute("aria-label", "Remove reference.png");
    await expect(removeButton).toHaveAttribute("variant", "overlay");
    await expect(
      page.locator("#removable .fig-attachment-remove-tooltip"),
    ).toHaveAttribute("text", "Remove attachment");
    await expect(removeButton.locator("fig-icon")).toHaveAttribute("name", "close");
    await expect(removeButton.locator("fig-icon")).toHaveAttribute("size", "small");
    expect(await removeButton.boundingBox()).toMatchObject({
      width: 20,
      height: 20,
    });

    await removeButton.focus();
    await expect(removeButton).toHaveCSS("opacity", "1");
    await removeButton.press("Enter");

    const event = await page.evaluate(
      () =>
        (window as typeof window & { attachmentRemove?: unknown })
          .attachmentRemove,
    );
    expect(event).toEqual({
      defaultPrevented: true,
      value: "asset-1",
      name: "reference.png",
      src: expect.stringContaining("data:image/svg+xml"),
      attachmentMatches: true,
    });
    await expect(page.locator("#removable")).toHaveCount(1);
    await expect(page.locator("#fixed .fig-attachment-remove")).toBeHidden();
    await expect(page.locator("#disabled .fig-attachment-remove")).toHaveAttribute(
      "disabled",
      "",
    );
    expect(
      await page.locator("#disabled .fig-attachment-remove").evaluate(
        (button) =>
          (button as HTMLElement & { disabled?: boolean }).disabled,
      ),
    ).toBe(true);
  });

  test("styles user and agent chat messages without changing content", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.setAttribute("style", "width:240px");
      root.innerHTML = `
        <fig-chat-message id="user-message" from="user">User message<fig-avatar name="Rogie King"></fig-avatar></fig-chat-message>
        <fig-chat-message id="agent-message" from="agent">Agent message</fig-chat-message>
        <fig-chat-message from="agent"><fig-shimmer><span id="thinking">Thinking…</span></fig-shimmer></fig-chat-message>
      `;
    });

    const result = await page.evaluate(() => {
      const user = document.querySelector("#user-message");
      const agent = document.querySelector("#agent-message");
      if (!user || !agent) throw new Error("Missing chat messages");
      const avatar = user.querySelector("fig-avatar");
      const userStyle = getComputedStyle(user);
      const agentStyle = getComputedStyle(agent);
      const thinking = document.querySelector("#thinking");
      const userRect = user.getBoundingClientRect();
      const avatarRect = avatar?.getBoundingClientRect();
      return {
        registered: Boolean(customElements.get("fig-chat-message")),
        userText: user.textContent,
        agentText: agent.textContent,
        userNarrower:
          user.getBoundingClientRect().width <
          agent.getBoundingClientRect().width,
        userFontSize: userStyle.fontSize,
        agentFontSize: agentStyle.fontSize,
        userPaddingLeft: userStyle.paddingLeft,
        userPaddingRight: userStyle.paddingRight,
        userMarginLeft: userStyle.marginLeft,
        avatarFontSize: avatar
          ? getComputedStyle(avatar, "::after").fontSize
          : null,
        avatarAlignedOutside:
          Boolean(avatarRect) &&
          (avatarRect?.left ?? 0) > userRect.right &&
          Math.abs((avatarRect?.bottom ?? 0) - userRect.bottom) <= 0.5,
        differentBackground:
          userStyle.backgroundColor !== agentStyle.backgroundColor,
        thinkingAnimation: thinking
          ? getComputedStyle(thinking).animationName
          : null,
      };
    });

    expect(result).toEqual({
      registered: true,
      userText: "User message",
      agentText: "Agent message",
      userNarrower: true,
      userFontSize: "13px",
      agentFontSize: "13px",
      userPaddingLeft: "12px",
      userPaddingRight: "12px",
      userMarginLeft: "24px",
      avatarFontSize: "11px",
      avatarAlignedOutside: true,
      differentBackground: true,
      thinkingAnimation: "fig-shimmer-text",
    });
  });
});

test.describe("duplicate module registration", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
  });

  extendedTest("re-evaluating package modules preserves existing definitions", async ({
    page,
  }) => {
    const result = await page.evaluate(async () => {
      await import("/fig-lab.js");
      await import("/fig-editor.js");
      const before = {
        button: customElements.get("fig-button"),
        inputWheel: customElements.get("fig-input-wheel"),
        fillPicker: customElements.get("fig-fill-picker"),
      };

      await import("/fig.js?duplicate-registration=1");
      await import("/fig-lab.js?duplicate-registration=1");
      await import("/fig-editor.js?duplicate-registration=1");

      return {
        button: before.button === customElements.get("fig-button"),
        inputWheel:
          before.inputWheel === customElements.get("fig-input-wheel"),
        fillPicker:
          before.fillPicker === customElements.get("fig-fill-picker"),
      };
    });

    expect(result).toEqual({
      button: true,
      inputWheel: true,
      fillPicker: true,
    });
  });
});

extendedDescribe("fig-input-wheel", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.addStyleTag({ url: "/fig-lab.css" });
    await page.evaluate(async () => {
      await import("/fig-lab.js");
      await customElements.whenDefined("fig-input-wheel");
    });
  });

  test("defaults its numeric contract and renders wheel geometry", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `
        <fig-input-wheel id="omitted"></fig-input-wheel>
        <fig-input-number id="input-reference"></fig-input-number>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const omitted = root.querySelector("#omitted") as HTMLElement & {
        value: number | null;
        step: number;
      };
      const inputReference = root.querySelector("#input-reference")!;
      const wheelStyle = getComputedStyle(omitted);
      const inputStyle = getComputedStyle(inputReference);
      const wheelRect = omitted.getBoundingClientRect();
      const centerX = wheelRect.left + wheelRect.width / 2;
      const viewport = omitted.querySelector(".fig-input-wheel-viewport")!;
      const viewportRect = viewport.getBoundingClientRect();
      const viewportStyle = getComputedStyle(viewport);
      const handleRect = omitted
        .querySelector(".fig-input-wheel-handle")!
        .getBoundingClientRect();
      const ticks = [
        ...omitted.querySelectorAll(".fig-input-wheel-ring > .fig-input-wheel-tick"),
      ]
        .map((tick) => {
          const rect = tick.getBoundingClientRect();
          return {
            distance: Math.abs(rect.left + rect.width / 2 - centerX),
            width: rect.width,
            height: rect.height,
            color: getComputedStyle(tick).backgroundColor,
          };
        })
        .sort((left, right) => left.distance - right.distance);
      const centerTick = ticks[0];
      const edgeTick = ticks.at(-1)!;
      return {
        value: Number(omitted.value),
        step: omitted.step,
        hasUnitsProperty: "units" in omitted,
        wheelRole: omitted.getAttribute("role"),
        ariaText: omitted.getAttribute("aria-valuetext"),
        wheelBackground: wheelStyle.backgroundColor,
        inputBackground: inputStyle.backgroundColor,
        wheelRadius: wheelStyle.borderRadius,
        inputRadius: inputStyle.borderRadius,
        tickCount: ticks.length,
        centerTick,
        edgeTick,
        handleHeight: handleRect.height,
        handleCenterDelta: handleRect.left + handleRect.width / 2 - centerX,
        viewportInsetLeft: viewportRect.left - wheelRect.left,
        viewportInsetRight: wheelRect.right - viewportRect.right,
        viewportMargin: Number.parseFloat(viewportStyle.marginInlineStart),
        wheelMask: viewportStyle.maskImage,
        tickColor: viewportStyle.color,
      };
    });

    expect(state.value).toBe(0);
    expect(state.step).toBe(1);
    expect(state.hasUnitsProperty).toBe(false);
    expect(state.wheelRole).toBe("spinbutton");
    expect(state.ariaText).toBe("0");
    expect(state.wheelBackground).toBe(state.inputBackground);
    expect(state.wheelRadius).toBe(state.inputRadius);
    expect(state.tickCount).toBe(12);
    expect(state.centerTick.distance).toBeCloseTo(0, 5);
    expect(state.edgeTick.distance).toBeGreaterThan(0);
    expect(state.centerTick.height).toBeGreaterThan(state.edgeTick.height);
    expect(state.centerTick.width).toBeGreaterThan(state.edgeTick.width);
    expect(state.edgeTick.width).toBeGreaterThan(0);
    expect(state.centerTick.width).toBeCloseTo(2, 1);
    expect(state.centerTick.height).toBeCloseTo(state.handleHeight - 4, 1);
    expect(state.handleCenterDelta).toBeCloseTo(0, 5);
    expect(state.viewportInsetLeft).toBeCloseTo(state.viewportMargin, 5);
    expect(state.viewportInsetRight).toBeCloseTo(state.viewportMargin, 5);
    expect(state.wheelMask).toContain("rgba(0, 0, 0, 0.1)");
    expect(state.wheelMask).toContain("rgba(0, 0, 0, 0.5)");
    expect(state.centerTick.color).toBe(state.tickColor);
    expect(state.centerTick.color).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("spin false keeps ticks stationary while values keep updating", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `
        <fig-input-wheel value="0" step="0.25" spin="false"></fig-input-wheel>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const wheel = root.querySelector("fig-input-wheel") as HTMLElement & {
        value: string;
      };
      const ring = wheel.querySelector(".fig-input-wheel-ring")!;
      const initialTransform = getComputedStyle(ring).transform;
      const events: number[] = [];
      wheel.addEventListener("input", (event) => {
        events.push((event as CustomEvent<number>).detail);
      });

      wheel.value = "0.625";
      await new Promise(requestAnimationFrame);
      const staticTransform = getComputedStyle(ring).transform;
      wheel.focus();
      wheel.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
        }),
      );
      await new Promise(requestAnimationFrame);
      const interactionTransform = getComputedStyle(ring).transform;
      const interactionValue = wheel.value;

      wheel.value = "0.625";
      wheel.removeAttribute("spin");
      await new Promise(requestAnimationFrame);
      return {
        initialTransform,
        staticTransform,
        interactionTransform,
        interactionValue,
        spinningTransform: getComputedStyle(ring).transform,
        events,
      };
    });

    expect(state.staticTransform).toBe(state.initialTransform);
    expect(state.interactionTransform).toBe(state.initialTransform);
    expect(Number(state.interactionValue)).toBeGreaterThan(0.625);
    expect(state.events.length).toBeGreaterThan(0);
    expect(state.spinningTransform).not.toBe(state.initialTransform);
  });

  test("coalesces tick rendering into one ring transform per frame", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `<fig-input-wheel value="0"></fig-input-wheel>`;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const host = root.querySelector("fig-input-wheel")!;
      const ring = host.querySelector(".fig-input-wheel-ring")!;
      const initialTransform = getComputedStyle(ring).transform;
      let ringUpdates = 0;
      const observer = new MutationObserver((records) => {
        ringUpdates += records.length;
      });
      observer.observe(ring, { attributeFilter: ["style"] });

      // Whole steps look identical after a complete tick rotation.
      for (let value = 1; value <= 100; value += 1) {
        host.setAttribute("value", String(value / 101));
      }
      await new Promise(requestAnimationFrame);
      await Promise.resolve();
      observer.disconnect();

      return {
        ringUpdates,
        rotated: getComputedStyle(ring).transform !== initialTransform,
        sameRing: host.querySelector(".fig-input-wheel-ring") === ring,
      };
    });

    expect(state).toEqual({ ringUpdates: 1, rotated: true, sameRing: true });
  });

  test("keeps a tick centered at every snapped step", async ({ page }) => {
    const deltas = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `<fig-input-wheel value="0" step="0.1"></fig-input-wheel>`;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const wheel = root.querySelector("fig-input-wheel") as HTMLElement;
      const ticks = [
        ...wheel.querySelectorAll(".fig-input-wheel-ring > .fig-input-wheel-tick"),
      ];
      const readCenterDelta = () => {
        const rect = wheel.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        return Math.min(
          ...ticks.map((tick) => {
            const bounds = tick.getBoundingClientRect();
            return Math.abs(bounds.left + bounds.width / 2 - centerX);
          }),
        );
      };

      const result = [readCenterDelta()];
      for (const value of ["0.1", "0.2", "-0.1", "1"]) {
        wheel.setAttribute("value", value);
        await new Promise(requestAnimationFrame);
        result.push(readCenterDelta());
      }
      return result;
    });

    for (const delta of deltas) expect(delta).toBeCloseTo(0, 2);
  });

  test("rotates continuously between snapped tick values", async ({ page }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `<fig-input-wheel value="0" step="1"></fig-input-wheel>`;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const wheel = root.querySelector("fig-input-wheel") as HTMLElement & {
        value: string;
      };
      const ring = wheel.querySelector(".fig-input-wheel-ring")!;
      const rect = wheel.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const initialTransform = getComputedStyle(ring).transform;

      wheel.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: centerX,
          clientY: centerY,
        }),
      );
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          clientX: centerX + (rect.width / 11) * 0.4,
          clientY: centerY,
        }),
      );
      await new Promise(requestAnimationFrame);
      const movingTransform = getComputedStyle(ring).transform;
      const movingValue = Number(wheel.value);

      window.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          pointerId: 1,
          clientX: centerX + (rect.width / 11) * 0.4,
          clientY: centerY,
        }),
      );
      await new Promise(requestAnimationFrame);

      return {
        movingValue,
        rotated: movingTransform !== initialTransform,
        returnedToSnappedTransform:
          getComputedStyle(ring).transform === initialTransform,
      };
    });

    expect(state).toEqual({
      movingValue: 0,
      rotated: true,
      returnedToSnappedTransform: true,
    });
  });

  test("dragging left moves value and tick wheel left by step", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `
        <fig-input-wheel value="0" step="0.25"></fig-input-wheel>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const wheel = root.querySelector("fig-input-wheel") as HTMLElement & {
        value: string;
      };
      const rect = wheel.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dragDistance = rect.width / 11;
      wheel.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: centerX,
          clientY: centerY,
        }),
      );
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          clientX: centerX - dragDistance / 4,
          clientY: centerY,
        }),
      );
      await new Promise(requestAnimationFrame);
      // Sample before a whole-step rotation returns the tick pattern to center.
      const tickOffsets = [
        ...wheel.querySelectorAll(".fig-input-wheel-ring > .fig-input-wheel-tick"),
      ].map((tick) => {
        const bounds = tick.getBoundingClientRect();
        return bounds.left + bounds.width / 2 - centerX;
      });
      const closestTickOffset = tickOffsets.reduce(
        (closest, offset) =>
          Math.abs(offset) < Math.abs(closest) ? offset : closest,
      );
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          clientX: centerX - dragDistance,
          clientY: centerY,
        }),
      );
      const valueDuringInput = Number(wheel.value);
      window.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          pointerId: 1,
          clientX: centerX - dragDistance,
          clientY: centerY,
        }),
      );

      return {
        valueDuringInput,
        valueAfterChange: Number(wheel.value),
        closestTickOffset,
      };
    });

    expect(state.valueDuringInput).toBe(-0.25);
    expect(state.valueAfterChange).toBe(-0.25);
    expect(state.closestTickOffset).toBeLessThan(-0.1);
  });

  test("shift-drag scrubs at ten times the step speed", async ({ page }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `
        <fig-input-wheel value="0" step="0.25"></fig-input-wheel>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const wheel = root.querySelector("fig-input-wheel") as HTMLElement & {
        value: string;
      };
      const rect = wheel.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dragDistance = rect.width / 11;

      wheel.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: centerX,
          clientY: centerY,
        }),
      );
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          shiftKey: true,
          clientX: centerX + dragDistance,
          clientY: centerY,
        }),
      );
      window.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          pointerId: 1,
          shiftKey: true,
          clientX: centerX + dragDistance,
          clientY: centerY,
        }),
      );
      return Number(wheel.value);
    });

    expect(state).toBe(2.5);
  });

  test("focused wheel supports every arrow and shift multiplies step", async ({
    page,
  }) => {
    const events = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `<fig-input-wheel value="0" step="0.1"></fig-input-wheel>`;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const wheel = root.querySelector("fig-input-wheel") as HTMLElement & {
        value: string;
      };
      const received: Array<{
        type: string;
        detail: unknown;
        targetIsWheel: boolean;
        composed: boolean;
      }> = [];
      wheel.addEventListener("input", (event) => {
        received.push({
          type: event.type,
          detail: (event as CustomEvent).detail,
          targetIsWheel: event.target === wheel,
          composed: event.composed,
        });
      });
      wheel.addEventListener("change", (event) => {
        received.push({
          type: event.type,
          detail: (event as CustomEvent).detail,
          targetIsWheel: event.target === wheel,
          composed: event.composed,
        });
      });
      wheel.focus();
      const focusedAfterFocus = document.activeElement === wheel;
      const press = (key: string, shiftKey = false) => {
        wheel.dispatchEvent(
          new KeyboardEvent("keydown", { key, shiftKey, bubbles: true }),
        );
        return Number(wheel.value);
      };
      const arrows = {
        up: press("ArrowUp"),
        down: press("ArrowDown"),
        right: press("ArrowRight"),
        left: press("ArrowLeft"),
        shiftUp: press("ArrowUp", true),
        shiftDown: press("ArrowDown", true),
        shiftRight: press("ArrowRight", true),
        shiftLeft: press("ArrowLeft", true),
      };
      const startBox = wheel.getBoundingClientRect();
      wheel.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: startBox.left + startBox.width / 2,
          clientY: startBox.top + startBox.height / 2,
        }),
      );
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          clientX: startBox.left + startBox.width / 2 + 80,
          clientY: startBox.top + startBox.height / 2,
        }),
      );
      window.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          pointerId: 1,
          clientX: startBox.left + startBox.width / 2 + 80,
          clientY: startBox.top + startBox.height / 2,
        }),
      );
      const afterDrag = Number(wheel.value);
      const focusedAfterDrag = document.activeElement === wheel;
      wheel.setAttribute("disabled", "");
      const disabledEvents = received.length;
      wheel.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
      return {
        arrows,
        afterDrag,
        focusedAfterFocus,
        focusedAfterDrag,
        emittedAfterDisable: received.length - disabledEvents,
        types: received.map((entry) => entry.type),
        targetAndComposed: received.every(
          (entry) => entry.targetIsWheel && entry.composed,
        ),
      };
    });

    expect(events.arrows).toEqual({
      up: 0.1,
      down: 0,
      right: 0.1,
      left: 0,
      shiftUp: 1,
      shiftDown: 0,
      shiftRight: 1,
      shiftLeft: 0,
    });
    expect(events.afterDrag).toBeGreaterThan(0);
    expect(events.focusedAfterFocus).toBe(true);
    expect(events.focusedAfterDrag).toBe(true);
    expect(events.emittedAfterDisable).toBe(0);
    expect(events.types).toContain("input");
    expect(events.types).toContain("change");
    expect(events.targetAndComposed).toBe(true);
  });

  test("keyboard travel rotates ticks and nudges the handle", async ({ page }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `<fig-input-wheel value="0" step="1"></fig-input-wheel>`;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const wheel = root.querySelector("fig-input-wheel") as HTMLElement & {
        value: string;
      };
      const ticks = [
        ...wheel.querySelectorAll(".fig-input-wheel-ring > .fig-input-wheel-tick"),
      ];
      const handle = wheel.querySelector<HTMLElement>(".fig-input-wheel-handle")!;
      const wheelBounds = wheel.getBoundingClientRect();
      const centerX = wheelBounds.left + wheelBounds.width / 2;
      const centerDelta = () => {
        return Math.min(
          ...ticks.map((tick) => {
            const bounds = tick.getBoundingClientRect();
            return Math.abs(bounds.left + bounds.width / 2 - centerX);
          }),
        );
      };
      const handleOffset = () => {
        const bounds = handle.getBoundingClientRect();
        return bounds.left + bounds.width / 2 - centerX;
      };

      wheel.focus();
      wheel.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          shiftKey: true,
          bubbles: true,
        }),
      );
      let movingRight = {
        value: Number(wheel.value),
        active: false,
        centerDelta: 0,
        handleOffset: 0,
      };
      for (let frame = 0; frame < 8; frame += 1) {
        await new Promise(requestAnimationFrame);
        movingRight = {
          value: Number(wheel.value),
          active: wheel.hasAttribute("data-fig-input-wheel-keyboard-moving"),
          centerDelta: centerDelta(),
          handleOffset: handleOffset(),
        };
        if (movingRight.centerDelta > 0.1 && movingRight.handleOffset > 0) break;
      }
      wheel.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          shiftKey: true,
          bubbles: true,
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
      const repeatedRightOffset = handleOffset();
      await new Promise((resolve) => setTimeout(resolve, 180));
      const settled = {
        active: wheel.hasAttribute("data-fig-input-wheel-keyboard-moving"),
        centerDelta: centerDelta(),
        hasHandleOffset: Boolean(handle.style.transform),
      };

      wheel.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowLeft",
          shiftKey: true,
          bubbles: true,
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
      const movingLeftOffset = handleOffset();

      return { movingRight, repeatedRightOffset, settled, movingLeftOffset };
    });

    expect(state.movingRight.value).toBe(10);
    expect(state.movingRight.active).toBe(true);
    expect(state.movingRight.centerDelta).toBeGreaterThan(0.1);
    expect(state.movingRight.handleOffset).toBeGreaterThan(0);
    expect(state.repeatedRightOffset).toBeGreaterThanOrEqual(
      state.movingRight.handleOffset,
    );
    expect(state.settled.active).toBe(false);
    expect(state.settled.centerDelta).toBeCloseTo(0, 5);
    expect(state.settled.hasHandleOffset).toBe(false);
    expect(state.movingLeftOffset).toBeLessThan(0);
  });

  test("omitted min/max stay unbounded and authored bounds clamp", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `
        <fig-input-wheel id="free" value="0" step="0.1"></fig-input-wheel>
        <fig-input-wheel id="bounded" value="50" min="0" max="100" step="10"></fig-input-wheel>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const free = root.querySelector("#free") as HTMLElement & {
        value: string;
        min: number | null;
        max: number | null;
      };
      const bounded = root.querySelector("#bounded") as HTMLElement & {
        value: string;
        min: number | null;
        max: number | null;
      };
      free.focus();
      free.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
      );
      const freeAfterLeft = Number(free.value);
      bounded.focus();
      for (let index = 0; index < 20; index += 1) {
        bounded.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
        );
      }
      const atMin = Number(bounded.value);
      for (let index = 0; index < 30; index += 1) {
        bounded.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
        );
      }
      const atMax = Number(bounded.value);
      bounded.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
      );
      const afterHome = Number(bounded.value);
      bounded.dispatchEvent(
        new KeyboardEvent("keydown", { key: "End", bubbles: true }),
      );
      const afterEnd = Number(bounded.value);
      bounded.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
      );
      bounded.min = 20;
      const afterRaiseMin = Number(bounded.value);
      bounded.max = null;
      bounded.value = "500";
      const afterClearMax = Number(bounded.value);
      return {
        freeAfterLeft,
        freeMin: free.min,
        freeMax: free.max,
        freeAriaMin: free.getAttribute("aria-valuemin"),
        freeAriaMax: free.getAttribute("aria-valuemax"),
        atMin,
        atMax,
        afterHome,
        afterEnd,
        afterRaiseMin,
        afterClearMax,
        ariaMin: bounded.getAttribute("aria-valuemin"),
        ariaMax: bounded.getAttribute("aria-valuemax"),
        ariaNow: bounded.getAttribute("aria-valuenow"),
        ariaText: bounded.getAttribute("aria-valuetext"),
        minProp: bounded.min,
      };
    });

    expect(state.freeAfterLeft).toBe(-0.1);
    expect(state.freeMin).toBeNull();
    expect(state.freeMax).toBeNull();
    expect(state.freeAriaMin).toBeNull();
    expect(state.freeAriaMax).toBeNull();
    expect(state.atMin).toBe(0);
    expect(state.atMax).toBe(100);
    expect(state.afterHome).toBe(0);
    expect(state.afterEnd).toBe(100);
    expect(state.afterRaiseMin).toBe(20);
    expect(state.afterClearMax).toBe(500);
    expect(state.ariaMin).toBe("20");
    expect(state.ariaMax).toBeNull();
    expect(state.ariaNow).toBe("500");
    expect(state.ariaText).toBe("500");
    expect(state.minProp).toBe(20);
  });

  test("dragging stops at bounds and emits bounded values", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `
        <fig-input-wheel id="min-time" value="50" min="0" max="100" step="1"></fig-input-wheel>
        <fig-input-wheel id="max-time" value="50" min="0" max="100" step="1"></fig-input-wheel>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const minHost = root.querySelector("#min-time") as HTMLElement & {
        value: string;
      };
      const maxHost = root.querySelector("#max-time") as HTMLElement & {
        value: string;
      };
      const ring = minHost.querySelector(".fig-input-wheel-ring")!;
      const inputSnapshots: number[] = [];
      minHost.addEventListener("input", (event) => {
        inputSnapshots.push((event as CustomEvent<number>).detail);
      });
      maxHost.addEventListener("input", (event) => {
        inputSnapshots.push((event as CustomEvent<number>).detail);
      });

      const minRect = minHost.getBoundingClientRect();
      const minCenterX = minRect.left + minRect.width / 2;
      const minCenterY = minRect.top + minRect.height / 2;
      minHost.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: minCenterX,
          clientY: minCenterY,
        }),
      );
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          clientX: minCenterX - minRect.width * 5,
          clientY: minCenterY,
        }),
      );
      await new Promise(requestAnimationFrame);
      const minValue = Number(minHost.value);
      const minTransform = getComputedStyle(ring).transform;

      window.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          clientX: minCenterX - minRect.width * 6,
          clientY: minCenterY,
        }),
      );
      await new Promise(requestAnimationFrame);
      const stoppedMinTransform = getComputedStyle(ring).transform;
      window.dispatchEvent(
        new PointerEvent("pointerup", {
          bubbles: true,
          pointerId: 1,
          clientX: minCenterX - minRect.width * 6,
          clientY: minCenterY,
        }),
      );

      maxHost.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          key: "End",
        }),
      );
      await new Promise(requestAnimationFrame);
      const maxValue = Number(maxHost.value);

      return {
        minValue,
        maxValue,
        minTransform,
        stoppedMinTransform,
        inputSnapshots,
      };
    });

    expect(state.minValue).toBe(0);
    expect(state.maxValue).toBe(100);
    expect(state.stoppedMinTransform).toBe(state.minTransform);
    expect(state.inputSnapshots).toContain(0);
    expect(state.inputSnapshots).toContain(100);
  });

  test("handle pulls without stretching the host", async ({
    page,
  }) => {
    await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `
        <fig-input-wheel id="default-wheel" value="0" step="0.1"></fig-input-wheel>
        <fig-input-wheel id="legacy-elastic" value="0" step="0.1" elastic="false"></fig-input-wheel>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    });

    const dragHandle = async (id: string) => {
      const wheel = page.locator(`#${id}`);
      const rect = await wheel.boundingBox();
      if (!rect) throw new Error(`Missing wheel bounds for #${id}`);
      await page.mouse.move(
        rect.x + rect.width / 2,
        rect.y + rect.height / 2,
      );
      const hoverCursor = await wheel.evaluate(
        (element) => getComputedStyle(element).cursor,
      );
      await page.mouse.down();
      const pressed = await wheel.evaluate((element) => ({
        cursor: getComputedStyle(element).cursor,
        bodyDragging: document.body.classList.contains(
          "fig-input-wheel-dragging",
        ),
      }));
      await page.mouse.move(rect.x + rect.width + 40, rect.y + rect.height / 2);
      const dragging = await wheel.evaluate((element) => {
        const handleEl = element.querySelector(".fig-input-wheel-handle")!;
        const wheelRect = element.getBoundingClientRect();
        const handleRect = handleEl.getBoundingClientRect();
        const hostTransform = getComputedStyle(element).transform;
        return {
          stretchMarker: element.hasAttribute(
            "data-fig-input-wheel-elastic-dragging",
          ),
          centerDelta:
            handleRect.left +
            handleRect.width / 2 -
            (wheelRect.left + wheelRect.width / 2),
          hostTransform,
          hostScale:
            hostTransform === "none" ? 1 : new DOMMatrix(hostTransform).a,
          stretchScale: (element as HTMLElement).style.getPropertyValue(
            "--fig-input-wheel-elastic-scale",
          ),
          stretchOrigin: (element as HTMLElement).style.getPropertyValue(
            "--fig-input-wheel-elastic-origin",
          ),
          cursor: getComputedStyle(element).cursor,
          bodyDragging: document.body.classList.contains(
            "fig-input-wheel-dragging",
          ),
        };
      });
      await page.mouse.up();
      const releaseStartDelta = await wheel.evaluate((element) => {
        const wheelRect = element.getBoundingClientRect();
        const handleRect = element
          .querySelector(".fig-input-wheel-handle")!
          .getBoundingClientRect();
        return (
          handleRect.left +
          handleRect.width / 2 -
          (wheelRect.left + wheelRect.width / 2)
        );
      });
      await page.waitForTimeout(350);
      const released = await wheel.evaluate((element) => {
        const wheelRect = element.getBoundingClientRect();
        const handle = element.querySelector<HTMLElement>(
          ".fig-input-wheel-handle",
        )!;
        const handleRect = handle.getBoundingClientRect();
        const hostTransform = getComputedStyle(element).transform;
        return {
          stretchMarker: element.hasAttribute(
            "data-fig-input-wheel-elastic-dragging",
          ),
          handleTransform: handle.style.transform,
          centerDelta:
            handleRect.left +
            handleRect.width / 2 -
            (wheelRect.left + wheelRect.width / 2),
          transitionDuration: getComputedStyle(handle).transitionDuration,
          hostScale:
            hostTransform === "none" ? 1 : new DOMMatrix(hostTransform).a,
          cursor: getComputedStyle(element).cursor,
          bodyDragging: document.body.classList.contains(
            "fig-input-wheel-dragging",
          ),
        };
      });
      return { hoverCursor, pressed, dragging, releaseStartDelta, released };
    };

    const defaultWheel = await dragHandle("default-wheel");
    const legacyElastic = await dragHandle("legacy-elastic");

    expect(defaultWheel.hoverCursor).toBe("ew-resize");
    expect(defaultWheel.pressed.cursor).toBe("ew-resize");
    expect(defaultWheel.pressed.bodyDragging).toBe(false);
    expect(defaultWheel.dragging.cursor).toBe("grabbing");
    expect(defaultWheel.dragging.bodyDragging).toBe(true);
    expect(defaultWheel.released.cursor).toBe("ew-resize");
    expect(defaultWheel.released.bodyDragging).toBe(false);
    expect(defaultWheel.dragging.stretchMarker).toBe(false);
    expect(defaultWheel.dragging.centerDelta).toBeGreaterThan(0);
    expect(defaultWheel.dragging.centerDelta).toBeLessThanOrEqual(8);
    expect(defaultWheel.dragging.hostTransform).toBe("none");
    expect(defaultWheel.dragging.hostScale).toBe(1);
    expect(defaultWheel.dragging.stretchScale).toBe("");
    expect(defaultWheel.dragging.stretchOrigin).toBe("");
    expect(defaultWheel.releaseStartDelta).toBeGreaterThan(0);
    expect(defaultWheel.released.stretchMarker).toBe(false);
    expect(defaultWheel.released.handleTransform).toBe("");
    expect(defaultWheel.released.centerDelta).toBeCloseTo(0, 1);
    expect(defaultWheel.released.transitionDuration).toBe("0.28s");
    expect(defaultWheel.released.hostScale).toBeCloseTo(1, 2);
    expect(legacyElastic.dragging.stretchMarker).toBe(false);
    expect(legacyElastic.dragging.centerDelta).toBeGreaterThan(0);
    expect(legacyElastic.dragging.hostScale).toBe(1);
  });

  test("slightly blurs ticks only during very fast movement", async ({
    page,
  }) => {
    await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.style.width = "240px";
      root.innerHTML = `<fig-input-wheel value="0" step="0.1"></fig-input-wheel>`;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    });

    // Scrub velocity and blur expiry depend on elapsed time between frames.
    await page.clock.install({ time: 0 });
    await page.clock.pauseAt(10_000);
    const wheel = page.locator("fig-input-wheel");
    await wheel.evaluate((element) => {
      (
        element as HTMLElement & {
          beginScrub(start: { clientX: number }): boolean;
        }
      ).beginScrub({ clientX: 0 });
    });
    await page.clock.runFor(100);
    await wheel.evaluate((element) => {
      (
        element as HTMLElement & {
          updateScrub(position: number): string;
        }
      ).updateScrub(1);
    });
    await page.clock.runFor(16);
    const slow = await wheel.evaluate((element) => ({
      active: element.hasAttribute("data-fig-input-wheel-fast"),
      filter: getComputedStyle(
        element.querySelector(".fig-input-wheel-viewport")!,
      ).filter,
    }));

    await wheel.evaluate((element) => {
      (
        element as HTMLElement & {
          updateScrub(position: number): string;
        }
      ).updateScrub(121);
    });
    await page.clock.runFor(16);
    const fast = await wheel.evaluate((element) => ({
      active: element.hasAttribute("data-fig-input-wheel-fast"),
      filter: getComputedStyle(
        element.querySelector(".fig-input-wheel-viewport")!,
      ).filter,
    }));

    await page.clock.runFor(220);
    await expect(wheel).not.toHaveAttribute("data-fig-input-wheel-fast");
    // CSS transitions still run on the browser's real clock.
    await expect(wheel.locator(".fig-input-wheel-viewport")).toHaveCSS("filter", "none");
    await wheel.evaluate((element) => {
      (
        element as HTMLElement & {
          endScrub(commit?: boolean): string;
        }
      ).endScrub(false);
    });

    expect(slow.active).toBe(false);
    expect(slow.filter).toBe("none");
    expect(fast.active).toBe(true);
    expect(fast.filter).toBe("blur(2px)");
  });

  test("wheel input honors shift and disabled blocks interaction", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-wheel aria-label="Delay" value="1" step="0.1"
          min="0" max="20"></fig-input-wheel>
      `;
      await new Promise(requestAnimationFrame);
      const wheel = root.querySelector("fig-input-wheel") as HTMLElement & {
        value: string;
      };
      const events: Array<{ type: string; detail: number }> = [];
      for (const type of ["input", "change"]) {
        wheel.addEventListener(type, (event) => {
          events.push({
            type,
            detail: (event as CustomEvent<number>).detail,
          });
        });
      }
      wheel.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 1, bubbles: true, cancelable: true }),
      );
      wheel.dispatchEvent(
        new WheelEvent("wheel", {
          deltaY: 1,
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      const beforeDisable = {
        value: Number(wheel.value),
        events: [...events],
      };
      wheel.setAttribute("disabled", "");
      const disabledEventCount = events.length;
      wheel.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 1, bubbles: true, cancelable: true }),
      );
      wheel.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
      return {
        beforeDisable,
        finalValue: Number(wheel.value),
        disabledEmits: events.length - disabledEventCount,
        role: wheel.getAttribute("role"),
        name: wheel.getAttribute("aria-label"),
        now: wheel.getAttribute("aria-valuenow"),
        text: wheel.getAttribute("aria-valuetext"),
        min: wheel.getAttribute("aria-valuemin"),
        max: wheel.getAttribute("aria-valuemax"),
        disabled: wheel.getAttribute("aria-disabled"),
        tabIndex: wheel.getAttribute("tabindex"),
      };
    });

    expect(state.beforeDisable).toEqual({
      value: 2.1,
      events: [
        { type: "input", detail: 1.1 },
        { type: "change", detail: 1.1 },
        { type: "input", detail: 2.1 },
        { type: "change", detail: 2.1 },
      ],
    });
    expect(state.finalValue).toBe(2.1);
    expect(state.disabledEmits).toBe(0);
    expect(state).toMatchObject({
      role: "spinbutton",
      name: "Delay",
      now: "2.1",
      text: "2.1",
      min: "0",
      max: "20",
      disabled: "true",
      tabIndex: "-1",
    });
  });
});

extendedDescribe("fig-canvas-control value synchronization", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await import("/fig-lab.js");
    });
  });

  test("color value objects synchronize fig-canvas-control color", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="position:relative;width:200px;height:100px">
          <fig-canvas-control id="canvas" type="color"
            value='{"x":20,"y":30,"color":"#FF00BF"}'></fig-canvas-control>
        </div>
      `;
      await new Promise(requestAnimationFrame);
      const canvas = root.querySelector("#canvas") as HTMLElement & {
        value: Record<string, unknown>;
      };
      canvas.value = { x: 40, y: 60, color: "#0D99FF" };
      await new Promise(requestAnimationFrame);
      return {
        value: canvas.value,
        color: canvas.getAttribute("color"),
        handleColor: canvas.querySelector("fig-handle")?.getAttribute("color"),
      };
    });

    expect(state).toEqual({
      value: { x: 40, y: 60, color: "#0D99FF" },
      color: "#0D99FF",
      handleColor: "#0D99FF",
    });
  });

  test("precision passes through to canvas handles and rounds all numeric values", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="position:relative;width:200px;height:100px">
          <fig-canvas-control id="point" precision="2"
            value='{"x":20,"y":30}'></fig-canvas-control>
          <fig-canvas-control id="angle" type="point-radius-angle" precision="3"
            value='{"x":50.12345,"y":49.98765,"radius":30.12345,"angle":45.67891}'></fig-canvas-control>
          <fig-canvas-control id="points" type="point-point" precision="0"
            value='{"x":25,"y":25,"x2":75,"y2":75}'></fig-canvas-control>
        </div>
      `;
      await new Promise(requestAnimationFrame);

      const point = root.querySelector("#point") as HTMLElement & {
        value: Record<string, unknown>;
      };
      const pointHandle = point.querySelector("fig-handle");
      pointHandle?.dispatchEvent(
        new CustomEvent("input", {
          bubbles: true,
          detail: { px: 0.123456, py: 0.654321 },
        }),
      );

      const angle = root.querySelector("#angle");
      const points = root.querySelector("#points");
      const precisions = (control: Element | null) =>
        Array.from(control?.querySelectorAll("fig-handle") ?? []).map((handle) =>
          handle.getAttribute("precision"),
        );
      const angleValue = (angle as HTMLElement & {
        value: Record<string, unknown>;
      }).value;
      const anglePrecisions = precisions(angle);
      angle?.setAttribute("precision", "0");
      const wholeAngleValue = (angle as HTMLElement & {
        value: Record<string, unknown>;
      }).value;

      points?.setAttribute("precision", "4");
      const updatedPointPrecisions = precisions(points);
      points?.removeAttribute("precision");

      return {
        pointValue: point.value,
        pointPrecisions: precisions(point),
        angleValue,
        anglePrecisions,
        wholeAngleValue,
        updatedPointPrecisions,
        removedPointPrecisions: precisions(points),
      };
    });

    expect(state).toEqual({
      pointValue: { x: 12.35, y: 65.43 },
      pointPrecisions: ["2"],
      angleValue: {
        x: 50.123,
        y: 49.988,
        radius: 30.123,
        angle: 45.679,
      },
      anglePrecisions: ["3", "3"],
      wholeAngleValue: {
        x: 50,
        y: 50,
        radius: 30,
        angle: 46,
      },
      updatedPointPrecisions: ["4", "4"],
      removedPointPrecisions: [null, null],
    });
  });
});

extendedTest("fig-select-options spaces its first option when overflow buttons are adjacent", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await customElements.whenDefined("fig-select-options");
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-select-options>
        <fig-select-option value="one">One</fig-select-option>
        <fig-select-option value="two">Two</fig-select-option>
      </fig-select-options>
    `;
    const panel = root.querySelector("fig-select-options");
    const start = panel?.querySelector(".fig-overflow-start");
    const end = panel?.querySelector(".fig-overflow-end");
    if (!panel || !start || !end) throw new Error("Missing overflow controls");
    panel.prepend(end);
    panel.prepend(start);
  });

  const options = page.locator("fig-select-option");
  await expect(options.first()).toHaveCSS("margin-top", "8px");
  await expect(options.nth(1)).toHaveCSS("margin-top", "0px");
});

extendedTest("fig-select-option and fig-menu-item share canonical row styles", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await Promise.all([
      customElements.whenDefined("fig-select-option"),
      customElements.whenDefined("fig-menu-item"),
    ]);
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <div style="width:240px;color:var(--figma-color-text-menu)">
        <fig-menu-item id="menu-row" value="menu">
          <fig-icon name="add" slot="prepend"></fig-icon>
          <div><h3>Menu title</h3><label>Menu label</label></div>
          <fig-icon name="chevron" slot="append"></fig-icon>
        </fig-menu-item>
        <fig-select-option id="select-row" value="select">
          <fig-icon name="add" slot="prepend"></fig-icon>
          <div><h3>Select title</h3><label>Select label</label></div>
          <fig-icon name="chevron" slot="append"></fig-icon>
        </fig-select-option>
      </div>
    `;
  });

  const menuRow = page.locator("#menu-row");
  const selectRow = page.locator("#select-row");
  const sharedSignature = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const style = getComputedStyle(element);
      const before = getComputedStyle(element, "::before");
      const prepend = element.querySelector('[slot="prepend"]');
      const append = element.querySelector('[slot="append"]');
      const heading = element.querySelector("h3");
      const label = element.querySelector("label");
      const prependStyle = prepend ? getComputedStyle(prepend) : null;
      const appendStyle = append ? getComputedStyle(append) : null;
      const headingStyle = heading ? getComputedStyle(heading) : null;
      const labelStyle = label ? getComputedStyle(label) : null;
      return {
        display: style.display,
        boxSizing: style.boxSizing,
        flexShrink: style.flexShrink,
        alignItems: style.alignItems,
        gap: style.gap,
        width: style.width,
        padding: [
          style.paddingTop,
          style.paddingRight,
          style.paddingBottom,
          style.paddingLeft,
        ],
        minHeight: style.minHeight,
        height: style.height,
        borderRadius: style.borderRadius,
        cursor: style.cursor,
        fontWeight: style.fontWeight,
        position: style.position,
        isolation: style.isolation,
        before: {
          inset: [
            before.top,
            before.right,
            before.bottom,
            before.left,
          ],
          borderRadius: before.borderRadius,
          backgroundColor: before.backgroundColor,
        },
        prepend: prependStyle
          ? {
              marginTop: prependStyle.marginTop,
              marginBottom: prependStyle.marginBottom,
            }
          : null,
        append: appendStyle
          ? {
              marginTop: appendStyle.marginTop,
              marginRight: appendStyle.marginRight,
              marginBottom: appendStyle.marginBottom,
              marginLeft: appendStyle.marginLeft,
              flex: appendStyle.flex,
            }
          : null,
        headingMargin: headingStyle?.margin,
        labelColor: labelStyle?.color,
      };
    });

  expect(await sharedSignature("#select-row")).toEqual(
    await sharedSignature("#menu-row"),
  );

  await menuRow.hover();
  const menuHover = await menuRow.evaluate(
    (element) => getComputedStyle(element, "::before").backgroundColor,
  );
  await selectRow.hover();
  const selectHover = await selectRow.evaluate(
    (element) => getComputedStyle(element, "::before").backgroundColor,
  );
  expect(selectHover).toBe(menuHover);

  await menuRow.focus();
  const menuFocus = await menuRow.evaluate((element) => ({
    outline: getComputedStyle(element).outline,
    background: getComputedStyle(element, "::before").backgroundColor,
  }));
  await selectRow.focus();
  const selectFocus = await selectRow.evaluate((element) => ({
    outline: getComputedStyle(element).outline,
    background: getComputedStyle(element, "::before").backgroundColor,
  }));
  expect(selectFocus).toEqual(menuFocus);

  await menuRow.evaluate((element) => element.setAttribute("subtle", ""));
  await selectRow.evaluate((element) => element.setAttribute("subtle", ""));
  await menuRow.hover();
  const menuSubtle = await menuRow.evaluate(
    (element) => getComputedStyle(element, "::before").backgroundColor,
  );
  await selectRow.hover();
  const selectSubtle = await selectRow.evaluate(
    (element) => getComputedStyle(element, "::before").backgroundColor,
  );
  expect(selectSubtle).toBe(menuSubtle);

  await menuRow.evaluate((element) => element.setAttribute("disabled", ""));
  await selectRow.evaluate((element) => element.setAttribute("disabled", ""));
  const disabledSignature = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        opacity: style.opacity,
        pointerEvents: style.pointerEvents,
      };
    });
  expect(await disabledSignature("#select-row")).toEqual(
    await disabledSignature("#menu-row"),
  );

  const checkmark = selectRow.locator(
    ':scope > fig-icon[data-fig-select-checkmark]',
  );
  await expect(checkmark).toHaveCount(1);
  await expect(checkmark).toHaveAttribute("name", "checkmark");
  await expect(checkmark).toHaveAttribute("size", "small");
  await expect(checkmark).toHaveAttribute("slot", "prepend");
  await expect(checkmark).toHaveCSS("visibility", "hidden");
  await selectRow.evaluate((element) => element.setAttribute("selected", ""));
  await expect(checkmark).toHaveCSS("visibility", "visible");
});

extendedTest("fig-select-options keeps overflow controls at the edges after delayed option writes", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await customElements.whenDefined("fig-select-options");
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = "<fig-select-options></fig-select-options>";
  });

  const panel = page.locator("fig-select-options");
  const appendOptions = (start: number, count: number) =>
    panel.evaluate(
      (element, { start, count }) => {
        const fragment = document.createDocumentFragment();
        for (let index = start; index < start + count; index += 1) {
          const option = document.createElement("fig-select-option");
          option.value = String(index);
          option.textContent = `Option ${index}`;
          fragment.append(option);
        }
        element.append(fragment);
      },
      { start, count },
    );

  await appendOptions(0, 20);
  await expect(panel.locator(":scope > :first-child")).toHaveClass(
    /fig-overflow-start/,
  );
  await expect(panel.locator(":scope > :last-child")).toHaveClass(
    /fig-overflow-end/,
  );

  await appendOptions(20, 20);
  await expect(panel.locator(":scope > fig-select-option")).toHaveCount(40);
  await expect(panel).toHaveClass(/overflow-end/);
  await expect(panel.locator(":scope > :first-child")).toHaveClass(
    /fig-overflow-start/,
  );
  await expect(panel.locator(":scope > :last-child")).toHaveClass(
    /fig-overflow-end/,
  );
});

extendedTest("fig-select aligns inset separators with option hover edges despite label padding", async ({ page }) => {
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    document.querySelector("#fixture-root")!.innerHTML = `
      <fig-select label="Colors" value="red" style="width: 240px">
        <fig-select-options>
          <fig-separator label="Warm" border="inset"></fig-separator>
          <fig-select-option value="red">Red</fig-select-option>
          <fig-separator label="Cool" border="inset"></fig-separator>
          <fig-select-option value="blue">Blue</fig-select-option>
        </fig-select-options>
      </fig-select>`;
  });
  const select = page.locator("fig-select");
  await select.click();
  const separators = select.locator("fig-separator");
  await expect(separators.last()).toBeVisible();
  const rule = (el: Element) => {
    const line = getComputedStyle(el, "::after");
    return [line.left, line.right, line.backgroundColor];
  };
  const transparent = "rgba(0, 0, 0, 0)";
  expect((await separators.first().evaluate(rule))[2]).toBe(transparent);
  const second = separators.last();
  const option = select.locator('fig-select-option[value="blue"]');
  await option.hover();
  const edges = await option.evaluate(el => {
    const hover = getComputedStyle(el, "::before");
    return [hover.left, hover.right];
  });
  const [left, right, color] = await second.evaluate(rule);
  expect([left, right]).toEqual(edges);
  expect(color).not.toBe(transparent);
  await second.evaluate(el => el.style.setProperty("--fig-separator-padding-inline", "32px 8px"));
  await expect(second).toHaveCSS("padding-left", "32px");
  expect(await second.evaluate(rule)).toEqual([...edges, color]);
  await option.click();
  await expect(select).toHaveJSProperty("value", "blue");
});

extendedTest("sticky fig-separator sits below overflow-start in select and menu lists", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await customElements.whenDefined("fig-separator");
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-select-options style="height:96px">
        <fig-separator sticky label="Models"></fig-separator>
        ${Array.from({ length: 16 }, (_, index) => `<fig-select-option value="${index}">Item ${index}</fig-select-option>`).join("")}
      </fig-select-options>
      <div class="fig-menu-options" style="height:96px;overflow:auto">
        <fig-separator sticky label="Actions"></fig-separator>
        ${Array.from({ length: 16 }, (_, index) => `<fig-menu-item value="${index}">Item ${index}</fig-menu-item>`).join("")}
      </div>
    `;
  });

  const selectPanel = page.locator("fig-select-options");
  const menuPanel = page.locator(".fig-menu-options");
  const selectSeparator = selectPanel.locator("fig-separator");
  const menuSeparator = menuPanel.locator("fig-separator");

  const leadingSelectSeparator = await selectSeparator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      previousNav:
        element.previousElementSibling?.getAttribute("data-fig-select-nav"),
      borderTopColor: style.borderTopColor,
      paddingTop: style.paddingTop,
      marginTop: style.marginTop,
      marginVariable: style
        .getPropertyValue("--fig-separator-margin-block")
        .trim(),
    };
  });
  expect(leadingSelectSeparator).toEqual({
    previousNav: "start",
    borderTopColor: "rgba(0, 0, 0, 0)",
    paddingTop: "8px",
    marginTop: "0px",
    marginVariable: "0",
  });

  await expect(selectSeparator).toHaveCSS("top", "0px");
  await expect(menuSeparator).toHaveCSS("top", "0px");

  await selectPanel.evaluate((panel) => {
    panel.scrollTop = 48;
    panel.syncOverflow?.();
  });
  await menuPanel.evaluate((panel) => {
    panel.scrollTop = 48;
    panel.classList.add("overflow-start");
  });

  const expectedTop = await selectPanel.evaluate((panel) => {
    const probe = document.createElement("div");
    probe.style.position = "absolute";
    probe.style.top = "var(--fig-vertical-overflow-size)";
    panel.append(probe);
    const top = getComputedStyle(probe).top;
    probe.remove();
    return top;
  });
  await expect(selectSeparator).toHaveCSS("top", expectedTop);
  await expect(menuSeparator).toHaveCSS("top", expectedTop);
});

extendedDescribe("fig-select viewport edge repositioning", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.addStyleTag({ url: "/fig-lab.css" });
    await page.evaluate(async () => {
      await import("/fig-editor.js");
      await customElements.whenDefined("fig-select");
    });
  });

  test("menu-anchor selector matches anchor width and aligns its selected row", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 480 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <span id="menu-anchor" style="position:fixed;left:180px;top:120px;width:220px;height:36px">Anchor</span>
        <fig-select
          id="anchored-select"
          label="Greek"
          value="Beta"
          options="Alpha,Beta,Gamma"
          menu-anchor="#menu-anchor"
          style="position:fixed;left:24px;top:220px;width:6rem"
        ></fig-select>
      `;
    });

    const select = page.locator("#anchored-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");

    const geometry = await select.evaluate((host) => {
      const popup = host.shadowRoot?.querySelector("dialog");
      const selected = host.querySelector("fig-select-option[selected]");
      const anchor = document.querySelector("#menu-anchor");
      if (
        !(popup instanceof HTMLElement) ||
        !(selected instanceof HTMLElement) ||
        !(anchor instanceof HTMLElement)
      ) {
        throw new Error("Missing menu geometry");
      }
      const menuRect = popup.getBoundingClientRect();
      const selectedRect = selected.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      return {
        attr: host.getAttribute("menu-anchor"),
        menuWidth: menuRect.width,
        anchorWidth: anchorRect.width,
        menuLeft: menuRect.left,
        anchorLeft: anchorRect.left,
        selectedCenter:
          selectedRect.top + selectedRect.height / 2,
        anchorCenter: anchorRect.top + anchorRect.height / 2,
        triggerWidth: host.getBoundingClientRect().width,
      };
    });

    expect(geometry.attr).toBe("#menu-anchor");
    expect(geometry.triggerWidth).toBeLessThan(geometry.anchorWidth);
    expect(Math.abs(geometry.menuWidth - geometry.anchorWidth)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(geometry.menuLeft - geometry.anchorLeft)).toBeLessThanOrEqual(0.5);
    expect(
      Math.abs(geometry.selectedCenter - geometry.anchorCenter),
    ).toBeLessThanOrEqual(1);
  });

  test("menuAnchor property keeps a wider menu centered over a small anchor", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 480 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <span id="small-menu-anchor" style="position:fixed;left:280px;top:140px;width:48px;height:32px">Anchor</span>
        <fig-select
          id="small-anchor-select"
          label="Greek"
          value="Beta"
          options="Alpha,Beta,Gamma"
          style="position:fixed;left:24px;top:220px;width:7rem"
        ></fig-select>
      `;
      const select = root.querySelector("#small-anchor-select");
      const anchor = root.querySelector("#small-menu-anchor");
      if (!(select instanceof HTMLElement) || !(anchor instanceof Element)) {
        throw new Error("Missing select or anchor");
      }
      (select as HTMLElement & { menuAnchor?: Element }).menuAnchor = anchor;
    });

    const select = page.locator("#small-anchor-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");

    const geometry = await select.evaluate((host) => {
      const popup = host.shadowRoot?.querySelector("dialog");
      const selected = host.querySelector("fig-select-option[selected]");
      const anchor = document.querySelector("#small-menu-anchor");
      if (
        !(popup instanceof HTMLElement) ||
        !(selected instanceof HTMLElement) ||
        !(anchor instanceof HTMLElement)
      ) {
        throw new Error("Missing menu geometry");
      }
      const menuRect = popup.getBoundingClientRect();
      const selectedRect = selected.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      return {
        propertyIsElement:
          (host as HTMLElement & { menuAnchor?: Element }).menuAnchor instanceof
          Element,
        menuWidth: menuRect.width,
        anchorWidth: anchorRect.width,
        menuCenter: menuRect.left + menuRect.width / 2,
        anchorCenterX: anchorRect.left + anchorRect.width / 2,
        selectedCenter: selectedRect.top + selectedRect.height / 2,
        anchorCenterY: anchorRect.top + anchorRect.height / 2,
      };
    });

    expect(geometry.propertyIsElement).toBe(true);
    expect(geometry.menuWidth).toBeGreaterThan(geometry.anchorWidth);
    expect(
      Math.abs(geometry.menuCenter - geometry.anchorCenterX),
    ).toBeLessThanOrEqual(0.5);
    expect(
      Math.abs(geometry.selectedCenter - geometry.anchorCenterY),
    ).toBeLessThanOrEqual(1);
  });

  test("menuAnchor follows anchor movement and resizing, then restores trigger alignment", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 720, height: 520 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <span id="moving-menu-anchor" style="position:fixed;left:160px;top:120px;width:180px;height:36px">Anchor</span>
        <fig-select
          id="moving-anchor-select"
          label="Greek"
          value="Beta"
          options="Alpha,Beta,Gamma"
          style="position:fixed;left:24px;top:300px;width:7rem"
        ></fig-select>
      `;
      const select = root.querySelector("#moving-anchor-select");
      const anchor = root.querySelector("#moving-menu-anchor");
      if (!(select instanceof HTMLElement) || !(anchor instanceof Element)) {
        throw new Error("Missing select or anchor");
      }
      (select as HTMLElement & { menuAnchor?: Element | null }).menuAnchor =
        anchor;
    });

    const select = page.locator("#moving-anchor-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");

    const anchorGeometry = () =>
      select.evaluate((host) => {
        const popup = host.shadowRoot?.querySelector("dialog");
        const selected = host.querySelector("fig-select-option[selected]");
        const anchor = document.querySelector("#moving-menu-anchor");
        if (
          !(popup instanceof HTMLElement) ||
          !(selected instanceof HTMLElement) ||
          !(anchor instanceof HTMLElement)
        ) {
          return null;
        }
        const menuRect = popup.getBoundingClientRect();
        const selectedRect = selected.getBoundingClientRect();
        const anchorRect = anchor.getBoundingClientRect();
        return {
          menuWidth: Math.round(menuRect.width),
          anchorWidth: Math.round(anchorRect.width),
          menuLeft: Math.round(menuRect.left),
          anchorLeft: Math.round(anchorRect.left),
          centerDelta: Math.round(
            selectedRect.top +
              selectedRect.height / 2 -
              (anchorRect.top + anchorRect.height / 2),
          ),
        };
      });

    await expect.poll(anchorGeometry).toEqual({
      menuWidth: 180,
      anchorWidth: 180,
      menuLeft: 160,
      anchorLeft: 160,
      centerDelta: 0,
    });

    await page.locator("#moving-menu-anchor").evaluate((anchor) => {
      (anchor as HTMLElement).style.left = "300px";
      (anchor as HTMLElement).style.top = "210px";
      (anchor as HTMLElement).style.width = "230px";
    });

    await expect.poll(anchorGeometry).toEqual({
      menuWidth: 230,
      anchorWidth: 230,
      menuLeft: 300,
      anchorLeft: 300,
      centerDelta: 0,
    });

    await select.evaluate((host) => {
      (host as HTMLElement & { menuAnchor?: Element | string | null }).menuAnchor =
        null;
    });

    await expect
      .poll(() =>
        select.evaluate((host) => {
          const popup = host.shadowRoot?.querySelector("dialog");
          const label = host.shadowRoot?.querySelector(".fig-select-label");
          const selected = host.querySelector("fig-select-option[selected]");
          if (
            !(popup instanceof HTMLElement) ||
            !(label instanceof HTMLElement) ||
            !(selected instanceof HTMLElement)
          ) {
            return null;
          }
          const range = document.createRange();
          range.selectNodeContents(selected);
          const textRect =
            [...range.getClientRects()].find(
              (rect) => rect.width > 0 && rect.height > 0,
            ) ?? selected.getBoundingClientRect();
          const labelRect = label.getBoundingClientRect();
          return {
            property: (host as HTMLElement & { menuAnchor?: unknown })
              .menuAnchor,
            textLeftDelta: Math.round(textRect.left - labelRect.left),
            textTopDelta: Math.round(textRect.top - labelRect.top),
            exactAnchorWidthStillApplied:
              popup.style.width === "230px" ||
              popup.style.minWidth === "230px" ||
              popup.style.maxWidth === "230px",
          };
        }),
      )
      .toEqual({
        property: null,
        textLeftDelta: 0,
        textTopDelta: 0,
        exactAnchorWidthStillApplied: false,
      });
  });

  test("menu-anchor geometry clamps at viewport edges after alignment", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 320 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <span id="edge-menu-anchor" style="position:fixed;left:330px;top:2px;width:120px;height:32px">Anchor</span>
        <fig-select
          id="edge-anchor-select"
          value="Beta"
          options="Alpha,Beta,Gamma"
          menu-anchor="#edge-menu-anchor"
          style="position:fixed;left:24px;top:180px;width:6rem"
        ></fig-select>
      `;
    });

    const select = page.locator("#edge-anchor-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");

    const geometry = await select.evaluate((host) => {
      const popup = host.shadowRoot?.querySelector("dialog");
      const anchor = document.querySelector("#edge-menu-anchor");
      if (!(popup instanceof HTMLElement) || !(anchor instanceof HTMLElement)) {
        throw new Error("Missing menu geometry");
      }
      const menuRect = popup.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      return {
        menuWidth: menuRect.width,
        anchorWidth: anchorRect.width,
        menuLeft: menuRect.left,
        anchorLeft: anchorRect.left,
        menuTop: menuRect.top,
        menuRight: menuRect.right,
      };
    });

    expect(Math.abs(geometry.menuWidth - geometry.anchorWidth)).toBeLessThanOrEqual(0.5);
    expect(geometry.menuLeft).toBeGreaterThanOrEqual(7.5);
    expect(geometry.menuTop).toBeGreaterThanOrEqual(7.5);
    expect(geometry.menuRight).toBeLessThanOrEqual(352.5);
    expect(geometry.menuLeft).not.toBe(geometry.anchorLeft);
  });

  test("explicit position keeps popup placement when menu-anchor is present", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 480 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <span id="position-anchor" style="position:fixed;left:220px;top:260px;width:220px;height:32px">Anchor</span>
        <fig-select
          id="positioned-select"
          label="Greek"
          value="Beta"
          options="Alpha,Beta,Gamma"
          menu-anchor="#position-anchor"
          position="top center"
          style="position:fixed;left:24px;top:360px;width:8rem"
        ></fig-select>
      `;
    });

    const select = page.locator("#positioned-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");

    await expect
      .poll(async () =>
        select.evaluate((host) => {
          const popup = host.shadowRoot?.querySelector("dialog");
          const anchor = document.querySelector("#position-anchor");
          if (
            !(popup instanceof HTMLElement) ||
            !(anchor instanceof HTMLElement)
          ) {
            return null;
          }
          const anchorRect = anchor.getBoundingClientRect();
          const menu = popup.getBoundingClientRect();
          const anchorCenter = (anchorRect.left + anchorRect.right) / 2;
          const menuCenter = (menu.left + menu.right) / 2;
          return {
            aboveAnchor: menu.bottom <= anchorRect.top + 2,
            centered: Math.abs(menuCenter - anchorCenter) <= 1,
            inheritedAnchorWidth:
              Math.abs(menu.width - anchorRect.width) <= 0.5,
          };
        }),
      )
      .toEqual({
        aboveAnchor: true,
        centered: true,
        inheritedAnchorWidth: true,
      });
  });

  test("all explicit position values place a wider menu against menuAnchor", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 720, height: 600 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <span id="position-matrix-anchor" style="position:fixed;left:300px;top:250px;width:48px;height:32px">Anchor</span>
        <fig-select
          id="position-matrix-select"
          label="Greek"
          value="Beta"
          options="Alpha,Beta,Gamma"
          menu-anchor="#position-matrix-anchor"
          position="bottom left"
          style="position:fixed;left:24px;top:420px;width:7rem"
        ></fig-select>
      `;
    });

    const select = page.locator("#position-matrix-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");

    const positions = [
      "top left",
      "top center",
      "top right",
      "bottom left",
      "bottom center",
      "bottom right",
    ] as const;

    for (const position of positions) {
      await select.evaluate((host, value) => {
        host.setAttribute("position", value);
      }, position);

      await page.waitForTimeout(50);
      const geometry = await select.evaluate((host, value) => {
            const popup = host.shadowRoot?.querySelector("dialog");
            const anchor = document.querySelector("#position-matrix-anchor");
            if (
              !(popup instanceof HTMLElement) ||
              !(anchor instanceof HTMLElement)
            ) {
              return null;
            }
            const menu = popup.getBoundingClientRect();
            const target = anchor.getBoundingClientRect();
            const [vertical, horizontal] = value.split(" ");
            const verticalDelta =
              vertical === "top"
                ? menu.bottom - target.top
                : menu.top - target.bottom;
            const horizontalDelta =
              horizontal === "left"
                ? menu.left - target.left
                : horizontal === "right"
                  ? menu.right - target.right
                  : menu.left +
                    menu.width / 2 -
                    (target.left + target.width / 2);
            return {
              position: value,
              menuTop: Math.round(menu.top),
              menuBottom: Math.round(menu.bottom),
              targetTop: Math.round(target.top),
              targetBottom: Math.round(target.bottom),
              widerThanAnchor: menu.width > target.width,
              verticalDelta: Math.round(verticalDelta),
              horizontalDelta: Math.round(horizontalDelta),
            };
          }, position);
      expect(geometry).not.toBeNull();
      expect(geometry!.widerThanAnchor).toBe(true);
      expect(geometry!.horizontalDelta, JSON.stringify(geometry)).toBe(0);
      expect(geometry!.verticalDelta, JSON.stringify(geometry)).toBe(0);
    }
  });

  const edgeCases = [
    {
      id: "top-left",
      style: "position:fixed;left:8px;top:8px;width:7rem",
      value: "Omega",
    },
    {
      id: "top-right",
      style: "position:fixed;right:8px;top:8px;width:7rem",
      value: "Omega",
    },
    {
      id: "bottom-left",
      style: "position:fixed;left:8px;bottom:8px;width:7rem",
      value: "Alpha",
    },
    {
      id: "bottom-right",
      style: "position:fixed;right:8px;bottom:8px;width:7rem",
      value: "Alpha",
    },
    {
      id: "mid-left",
      // Avoid transform on the host — it makes position:fixed listboxes
      // resolve against the host box instead of the viewport.
      style: "position:fixed;left:8px;top:198px;width:7rem",
      value: "Mu",
    },
    {
      id: "mid-right",
      style: "position:fixed;right:8px;top:198px;width:7rem",
      value: "Mu",
    },
  ] as const;

  for (const edge of edgeCases) {
    test(`keeps listbox fully in viewport near ${edge.id}`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 420 });
      await page.evaluate((fixture) => {
        const root = document.querySelector("#fixture-root");
        if (!root) throw new Error("Missing #fixture-root");
        const options = [
          "Alpha",
          "Beta",
          "Gamma",
          "Delta",
          "Epsilon",
          "Zeta",
          "Eta",
          "Theta",
          "Iota",
          "Kappa",
          "Lambda",
          "Mu",
          "Nu",
          "Xi",
          "Omicron",
          "Pi",
          "Rho",
          "Sigma",
          "Tau",
          "Upsilon",
          "Phi",
          "Chi",
          "Psi",
          "Omega",
        ];
        root.innerHTML = `
          <fig-select
            id="edge-select"
            label="Greek"
            value="${fixture.value}"
            options="${options.join(",")}"
            style="${fixture.style}"
          ></fig-select>
        `;
      }, edge);

      const select = page.locator("#edge-select");
      await select.locator("fig-button.fig-select-trigger").click();
      await expect(select).toHaveAttribute("open");

      const popup = select.locator('dialog[is="fig-popup"]');
      await expect(popup).toHaveAttribute("open");

      // Wait for open-time rAF align + clamp.
      await page.waitForTimeout(50);

      const state = await popup.evaluate((dialog) => {
        const rect = dialog.getBoundingClientRect();
        const margin = 8;
        const vv = window.visualViewport;
        const width = vv?.width ?? window.innerWidth;
        const height = vv?.height ?? window.innerHeight;
        const offsetLeft = vv?.offsetLeft ?? 0;
        const offsetTop = vv?.offsetTop ?? 0;
        return {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
          minLeft: offsetLeft + margin,
          minTop: offsetTop + margin,
          maxRight: offsetLeft + width - margin,
          maxBottom: offsetTop + height - margin,
        };
      });

      expect(state.width, `${edge.id} menu width`).toBeGreaterThan(0);
      expect(state.height, `${edge.id} menu height`).toBeGreaterThan(0);
      expect(state.left, `${edge.id} left`).toBeGreaterThanOrEqual(state.minLeft - 0.5);
      expect(state.top, `${edge.id} top`).toBeGreaterThanOrEqual(state.minTop - 0.5);
      expect(state.right, `${edge.id} right`).toBeLessThanOrEqual(state.maxRight + 0.5);
      expect(state.bottom, `${edge.id} bottom`).toBeLessThanOrEqual(
        state.maxBottom + 0.5,
      );
    });
  }

  test("clamps a wide menu when trigger sits on the far right", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-select
          id="wide-edge-select"
          label="Wide"
          value="Short"
          style="position:fixed;right:4px;top:40%;width:4rem"
        >
          <fig-select-options slot="panel">
            <fig-select-option value="Short">Short</fig-select-option>
            <fig-select-option value="Wide">
              Extremely long option label that should force horizontal clamp
            </fig-select-option>
          </fig-select-options>
        </fig-select>
      `;
    });

    const select = page.locator("#wide-edge-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");
    await page.waitForTimeout(50);

    const state = await select
      .locator('dialog[is="fig-popup"]')
      .evaluate((dialog) => {
        const rect = dialog.getBoundingClientRect();
        return {
          left: rect.left,
          right: rect.right,
          width: rect.width,
          viewportWidth: window.visualViewport?.width ?? window.innerWidth,
        };
      });

    expect(state.width).toBeGreaterThan(0);
    expect(state.left).toBeGreaterThanOrEqual(7.5);
    expect(state.right).toBeLessThanOrEqual(state.viewportWidth - 7.5);
  });

  test("truncates a clamped option label with ellipsis", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    await page.addStyleTag({ url: "/fig-editor.css" });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-select
          id="wide-edge-select"
          label="Wide"
          value="Short"
          style="position:fixed;right:4px;top:40%;width:4rem"
        >
          <fig-select-options slot="panel">
            <fig-select-option value="Short">Short</fig-select-option>
            <fig-select-option value="Wide">
              Extremely long option label that should force horizontal clamp
            </fig-select-option>
          </fig-select-options>
        </fig-select>
      `;
    });

    const select = page.locator("#wide-edge-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");
    await page.waitForTimeout(50);

    const option = select.locator('fig-select-option[value="Wide"]');
    await expect(option).toHaveCSS("text-overflow", "ellipsis");
    await expect(option).toHaveCSS("overflow-x", "hidden");
    await expect(option).toHaveCSS("white-space", "nowrap");

    const state = await select.evaluate((host) => {
      const optionEl = host.querySelector('fig-select-option[value="Wide"]');
      const popup = host.shadowRoot?.querySelector("dialog");
      if (!(optionEl instanceof HTMLElement) || !(popup instanceof HTMLElement)) {
        throw new Error("Missing option or popup");
      }
      const optionRect = optionEl.getBoundingClientRect();
      const popupRect = popup.getBoundingClientRect();
      return {
        optionWidth: optionRect.width,
        popupWidth: popupRect.width,
        scrollWidth: optionEl.scrollWidth,
        clientWidth: optionEl.clientWidth,
      };
    });

    expect(state.popupWidth).toBeGreaterThan(0);
    expect(state.optionWidth).toBeLessThanOrEqual(state.popupWidth + 0.5);
    expect(state.scrollWidth).toBeGreaterThan(state.clientWidth);
  });

  test("repositions open listbox when the window is resized", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 480 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-select
          id="resize-select"
          label="Resize"
          value="Center"
          style="position:fixed;left:40%;top:40%;width:7rem"
        >
          <fig-select-options slot="panel">
            <fig-select-option value="Top">Top</fig-select-option>
            <fig-select-option value="Center">Center</fig-select-option>
            <fig-select-option value="Bottom">Bottom</fig-select-option>
          </fig-select-options>
        </fig-select>
      `;
    });

    const select = page.locator("#resize-select");
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open");
    await page.waitForTimeout(50);

    const before = await select.evaluate((host) => {
      const popup = host.shadowRoot?.querySelector('dialog[is="fig-popup"]');
      const label = host.shadowRoot?.querySelector(".fig-select-label");
      const popupRect = popup?.getBoundingClientRect();
      const labelRect = label?.getBoundingClientRect();
      return {
        popupTop: popupRect?.top ?? null,
        popupLeft: popupRect?.left ?? null,
        labelTop: labelRect?.top ?? null,
        labelLeft: labelRect?.left ?? null,
      };
    });

    await page.setViewportSize({ width: 360, height: 420 });
    await page.waitForTimeout(80);

    const after = await select.evaluate((host) => {
      const popup = host.shadowRoot?.querySelector('dialog[is="fig-popup"]');
      const label = host.shadowRoot?.querySelector(".fig-select-label");
      const popupRect = popup?.getBoundingClientRect();
      const labelRect = label?.getBoundingClientRect();
      const margin = 8;
      const vv = window.visualViewport;
      const width = vv?.width ?? window.innerWidth;
      const height = vv?.height ?? window.innerHeight;
      const offsetLeft = vv?.offsetLeft ?? 0;
      const offsetTop = vv?.offsetTop ?? 0;
      return {
        popupTop: popupRect?.top ?? null,
        popupLeft: popupRect?.left ?? null,
        popupRight: popupRect?.right ?? null,
        popupBottom: popupRect?.bottom ?? null,
        labelTop: labelRect?.top ?? null,
        labelLeft: labelRect?.left ?? null,
        minLeft: offsetLeft + margin,
        minTop: offsetTop + margin,
        maxRight: offsetLeft + width - margin,
        maxBottom: offsetTop + height - margin,
      };
    });

    expect(before.popupTop).not.toBeNull();
    expect(after.popupTop).not.toBeNull();
    // Trigger moved with the % positioning; menu must follow.
    expect(Math.abs((after.labelLeft ?? 0) - (before.labelLeft ?? 0))).toBeGreaterThan(1);
    expect(Math.abs((after.popupLeft ?? 0) - (before.popupLeft ?? 0))).toBeGreaterThan(1);
    expect(after.popupLeft!).toBeGreaterThanOrEqual(after.minLeft - 0.5);
    expect(after.popupTop!).toBeGreaterThanOrEqual(after.minTop - 0.5);
    expect(after.popupRight!).toBeLessThanOrEqual(after.maxRight + 0.5);
    expect(after.popupBottom!).toBeLessThanOrEqual(after.maxBottom + 0.5);
  });
});

test.describe("dropdown keyboard behavior", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await customElements.whenDefined("fig-dropdown");
    });
  });

  test("opens the native picker when Enter is pressed on the focused select", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-dropdown label="Residence type">
          <option>House</option>
          <option>Apartment</option>
        </fig-dropdown>
      `;
      const select = root.querySelector("fig-dropdown select");
      if (!select) throw new Error("Missing generated select");
      (select as HTMLSelectElement & { showPicker?: () => void }).showPicker = () => {
        select.setAttribute("data-show-picker-called", "true");
      };
    });

    await page.locator("fig-dropdown select").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("fig-dropdown select")).toHaveAttribute(
      "data-show-picker-called",
      "true",
    );
  });

  test("marks a wrapping select button as selected while the picker is open", async ({
    page,
  }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="wrapper" type="select">
          Choose
          <fig-dropdown>
            <option>One</option>
            <option>Two</option>
          </fig-dropdown>
        </fig-button>
        <fig-button id="authored" type="select" selected>
          Choose
          <fig-dropdown><option>One</option></fig-dropdown>
        </fig-button>
      `;

      const readLifecycle = (buttonSelector: string) => {
        const button = root.querySelector(buttonSelector)!;
        const select = button.querySelector("select")!;
        select.dispatchEvent(
          new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
        );
        const whileOpen = button.hasAttribute("selected");
        const selectWhileOpen = select.hasAttribute("selected");
        select.dispatchEvent(new Event("change", { bubbles: true }));
        const afterClose = button.hasAttribute("selected");
        const selectAfterClose = select.hasAttribute("selected");
        select.dispatchEvent(
          new KeyboardEvent("keydown", {
            bubbles: true,
            cancelable: true,
            key: "Enter",
          }),
        );
        const whileKeyboardOpen = button.hasAttribute("selected");
        const selectWhileKeyboardOpen = select.hasAttribute("selected");
        select.dispatchEvent(new FocusEvent("blur"));
        return {
          whileOpen,
          selectWhileOpen,
          afterClose,
          selectAfterClose,
          whileKeyboardOpen,
          selectWhileKeyboardOpen,
          afterKeyboardClose: button.hasAttribute("selected"),
          selectAfterKeyboardClose: select.hasAttribute("selected"),
        };
      };

      return {
        generated: readLifecycle("#wrapper"),
        authored: readLifecycle("#authored"),
      };
    });

    expect(state).toEqual({
      generated: {
        whileOpen: true,
        selectWhileOpen: true,
        afterClose: false,
        selectAfterClose: false,
        whileKeyboardOpen: true,
        selectWhileKeyboardOpen: true,
        afterKeyboardClose: false,
        selectAfterKeyboardClose: false,
      },
      authored: {
        whileOpen: true,
        selectWhileOpen: true,
        afterClose: true,
        selectAfterClose: false,
        whileKeyboardOpen: true,
        selectWhileKeyboardOpen: true,
        afterKeyboardClose: true,
        selectAfterKeyboardClose: false,
      },
    });
  });

  test("fig-dropdown keeps a single select on reconnect", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-dropdown id="dropdown-reconnect" label="Residence type" value="Apartment">
          <option>House</option>
          <option value="Apartment">Apartment</option>
        </fig-dropdown>
      `;
    });
    await page.waitForTimeout(50);

    const getState = () =>
      page.locator("#dropdown-reconnect").evaluate((host) => {
        const selects = host.querySelectorAll("select");
        const select = selects[0] as HTMLSelectElement | undefined;
        return {
          selectCount: selects.length,
          value: select?.value ?? null,
          optionCount: select?.options.length ?? 0,
        };
      });

    expect(await getState()).toEqual({
      selectCount: 1,
      value: "Apartment",
      optionCount: 2,
    });

    await page.evaluate(() => {
      const host = document.querySelector("#dropdown-reconnect");
      const parent = host?.parentElement;
      if (!host || !parent) throw new Error("Missing dropdown host");
      parent.removeChild(host);
      parent.appendChild(host);
    });
    await page.waitForTimeout(50);

    expect(await getState()).toEqual({
      selectCount: 1,
      value: "Apartment",
      optionCount: 2,
    });
  });
});

extendedTest("fig-dropdown and fig-select variants apply primary, ghost, and input styling", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await Promise.all([
      customElements.whenDefined("fig-dropdown"),
      customElements.whenDefined("fig-select"),
    ]);
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-dropdown id="dropdown-default">
        <option>One</option>
      </fig-dropdown>
      <fig-dropdown id="dropdown-ghost" variant="ghost">
        <option>One</option>
      </fig-dropdown>
      <fig-select id="select-default" value="one" options="One,Two"></fig-select>
      <fig-select id="select-primary" variant="primary" value="one" options="One,Two"></fig-select>
      <fig-select id="select-ghost" variant="ghost" value="one" options="One,Two"></fig-select>
      <fig-select id="select-input" variant="input" value="one" options="One,Two"></fig-select>
    `;
  });

  const colors = await page.evaluate(() => {
    const resolve = (token: string) => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = `var(${token})`;
      document.body.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    };
    return {
      brand: resolve("--figma-color-bg-brand"),
      brandHover: resolve("--figma-color-bg-brand-hover"),
      brandPressed: resolve("--figma-color-bg-brand-pressed"),
      disabled: resolve("--figma-color-bg-disabled"),
      iconOnBrand: resolve("--figma-color-icon-onbrand"),
      iconOnDisabled: resolve("--figma-color-icon-ondisabled"),
      textOnBrand: resolve("--figma-color-text-onbrand"),
      textOnDisabled: resolve("--figma-color-text-ondisabled"),
      secondary: resolve("--figma-color-bg-secondary"),
      transparent: resolve("--figma-color-bg-transparent"),
      selected: resolve("--figma-color-bg-selected"),
    };
  });

  await expect(page.locator("#dropdown-default select")).not.toHaveCSS(
    "box-shadow",
    "none",
  );
  await expect(page.locator("#dropdown-ghost select")).toHaveCSS(
    "box-shadow",
    "none",
  );
  await page.locator("#dropdown-ghost").hover();
  await expect(page.locator("#dropdown-ghost")).toHaveCSS(
    "background-color",
    colors.secondary,
  );

  await expect(page.locator("#select-default")).not.toHaveCSS(
    "box-shadow",
    "none",
  );
  const primary = page.locator("#select-primary");
  await expect(primary).toHaveCSS("box-shadow", "none");
  await expect(primary).toHaveCSS("background-color", colors.brand);
  await expect(primary).toHaveCSS("color", colors.textOnBrand);
  await expect
    .poll(() =>
      primary.evaluate(
        (select) => getComputedStyle(select, "::after").backgroundColor,
      ),
    )
    .toBe(colors.iconOnBrand);
  await primary.hover();
  await expect(primary).toHaveCSS("background-color", colors.brandHover);
  await primary.evaluate((select) => select.setAttribute("open", ""));
  await expect(primary).toHaveCSS("background-color", colors.brandPressed);
  await primary.evaluate((select) => {
    select.removeAttribute("open");
    select.setAttribute("disabled", "");
  });
  await expect(primary).toHaveCSS("background-color", colors.disabled);
  await expect(primary).toHaveCSS("color", colors.textOnDisabled);
  await expect
    .poll(() =>
      primary.evaluate(
        (select) => getComputedStyle(select, "::after").backgroundColor,
      ),
    )
    .toBe(colors.iconOnDisabled);

  await expect(page.locator("#select-ghost")).toHaveCSS("box-shadow", "none");
  await page.locator("#select-ghost").hover();
  await expect(page.locator("#select-ghost")).toHaveCSS(
    "background-color",
    colors.secondary,
  );
  await page.locator("#select-ghost").evaluate((select) => {
    select.setAttribute("open", "");
  });
  await expect(page.locator("#select-ghost")).toHaveCSS(
    "background-color",
    colors.selected,
  );
  await page.locator("#select-ghost").evaluate((select) => {
    select.removeAttribute("open");
  });

  await expect(page.locator("#select-input")).toHaveCSS("box-shadow", "none");
  await expect(page.locator("#select-input")).toHaveCSS(
    "background-color",
    colors.secondary,
  );
  await page.locator("#select-input").hover();
  await expect(page.locator("#select-input")).not.toHaveCSS(
    "box-shadow",
    "none",
  );
  await expect(page.locator("#select-input")).toHaveCSS(
    "background-color",
    colors.transparent,
  );
  await page.locator("#select-input").evaluate((select) => {
    select.setAttribute("open", "");
  });
  await expect(page.locator("#select-input")).toHaveCSS("box-shadow", "none");
  await expect(page.locator("#select-input")).toHaveCSS(
    "background-color",
    colors.selected,
  );
});

extendedTest('fig-dropdown and fig-select size="large" match large control height', async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await Promise.all([
      customElements.whenDefined("fig-dropdown"),
      customElements.whenDefined("fig-select"),
    ]);
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-dropdown id="dropdown-default"><option>Default</option></fig-dropdown>
      <fig-dropdown id="dropdown-large" size="large"><option>Large</option></fig-dropdown>
      <fig-select id="select-default" value="default" options="Default"></fig-select>
      <fig-select id="select-large" size="large" value="large" options="Large"></fig-select>
      <fig-select id="select-large-icon" size="large" value="large">
        <fig-icon name="add" slot="prepend-trigger"></fig-icon>
        <fig-select-options>
          <fig-select-option value="large">Large</fig-select-option>
        </fig-select-options>
      </fig-select>
      <fig-button id="button-large" size="large">Large</fig-button>
    `;
  });

  const dimensions = await page.evaluate(() => {
    const rectHeight = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect().height ?? 0;
    const largeSelect = document.querySelector("#select-large");
    const largeIconSelect = document.querySelector("#select-large-icon");
    const trigger = largeSelect?.shadowRoot?.querySelector(
      ".fig-select-trigger",
    );
    const prepend = largeIconSelect?.shadowRoot?.querySelector(
      ".fig-select-prepend",
    );
    const prependIcon = largeIconSelect?.querySelector(
      ':scope > fig-icon[slot="prepend-trigger"]',
    );
    const leadingInset = (controlSelector: string, iconSelector: string) => {
      const control = document.querySelector(controlSelector);
      const icon = document.querySelector(iconSelector);
      if (!control || !icon) return 0;
      return (
        icon.getBoundingClientRect().left - control.getBoundingClientRect().left
      );
    };
    return {
      dropdownDefault: rectHeight("#dropdown-default"),
      dropdownLarge: rectHeight("#dropdown-large"),
      dropdownNativeLarge: rectHeight("#dropdown-large > select"),
      selectDefault: rectHeight("#select-default"),
      selectLarge: rectHeight("#select-large"),
      selectTriggerLarge: trigger?.getBoundingClientRect().height ?? 0,
      selectTriggerSize: trigger?.getAttribute("size"),
      buttonLarge: rectHeight("#button-large"),
      selectLargePrependHeight: prepend?.getBoundingClientRect().height ?? 0,
      selectLargePrependWidth: prepend?.getBoundingClientRect().width ?? 0,
      selectLargeIconInset: leadingInset(
        "#select-large-icon",
        '#select-large-icon > fig-icon[slot="prepend-trigger"]',
      ),
      selectLargeIconCenterOffset:
        prepend && prependIcon
          ? prependIcon.getBoundingClientRect().left +
            prependIcon.getBoundingClientRect().width / 2 -
            (prepend.getBoundingClientRect().left +
              prepend.getBoundingClientRect().width / 2)
          : null,
      generatedCheckmarkTriggerCount: document.querySelectorAll(
        "#select-large > [slot='prepend-trigger'][data-fig-select-generated]",
      ).length,
    };
  });

  expect(dimensions).toEqual({
    dropdownDefault: 24,
    dropdownLarge: 32,
    dropdownNativeLarge: 32,
    selectDefault: 24,
    selectLarge: 32,
    selectTriggerLarge: 32,
    selectTriggerSize: "large",
    buttonLarge: 32,
    selectLargePrependHeight: 32,
    selectLargePrependWidth: 32,
    selectLargeIconInset: 4,
    selectLargeIconCenterOffset: 0,
    generatedCheckmarkTriggerCount: 0,
  });

  const reactiveDimensions = await page.evaluate(() => {
    const dropdown = document.querySelector("#dropdown-default");
    const select = document.querySelector("#select-default");
    dropdown?.setAttribute("size", "large");
    select?.setAttribute("size", "large");
    const trigger = select?.shadowRoot?.querySelector(".fig-select-trigger");
    return {
      dropdown: dropdown?.getBoundingClientRect().height ?? 0,
      select: select?.getBoundingClientRect().height ?? 0,
      triggerSize: trigger?.getAttribute("size"),
    };
  });

  expect(reactiveDimensions).toEqual({
    dropdown: 32,
    select: 32,
    triggerSize: "large",
  });
});

test('fig-button icon="compact" uses content width without inline padding', async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.evaluate(async () => {
    await import("/fig.js");
    await customElements.whenDefined("fig-button");
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-button id="icon-default" icon aria-label="Default icon"><span style="display:inline-block;width:8px;height:8px"></span></fig-button>
      <fig-button id="icon-compact" icon="compact" aria-label="Compact icon"><span style="display:inline-block;width:8px;height:8px"></span></fig-button>
      <fig-button id="icon-compact-large" icon="compact" size="large" aria-label="Large compact icon"><span style="display:inline-block;width:8px;height:8px"></span></fig-button>
    `;
  });

  const dimensions = await page.evaluate(() => {
    const read = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`Missing ${selector}`);
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return {
        height: rect.height,
        width: rect.width,
        paddingInline: [style.paddingLeft, style.paddingRight],
      };
    };
    return {
      defaultIcon: read("#icon-default"),
      compactIcon: read("#icon-compact"),
      compactLargeIcon: read("#icon-compact-large"),
    };
  });

  expect(dimensions.compactIcon.height).toBe(dimensions.defaultIcon.height);
  expect(dimensions.defaultIcon.width).toBe(24);
  expect(dimensions.compactIcon.width).toBe(8);
  expect(dimensions.compactIcon.paddingInline).toEqual(["0px", "0px"]);
  expect(dimensions.compactLargeIcon.height).toBe(32);
  expect(dimensions.compactLargeIcon.width).toBe(8);
  expect(dimensions.compactLargeIcon.paddingInline).toEqual(["0px", "0px"]);
});

extendedTest("fig-select icon mode renders a square chevron-only trigger", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await customElements.whenDefined("fig-select");
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <div style="display: block">
        <fig-select id="select" icon variant="ghost" value="duplicate" aria-label="More actions">
          <fig-select-options>
            <fig-select-option value="add">Add item</fig-select-option>
            <fig-select-option value="duplicate">Duplicate item</fig-select-option>
          </fig-select-options>
        </fig-select>
      </div>
    `;
  });

  const layout = await page.locator("#select").evaluate((element) => {
    const trigger = element.shadowRoot!.querySelector(
      '[part="trigger"]',
    ) as HTMLElement;
    const label = element.shadowRoot!.querySelector(
      '[part="label"]',
    ) as HTMLElement;
    const hostBox = element.getBoundingClientRect();
    const triggerBox = trigger.getBoundingClientRect();
    return {
      host: [hostBox.width, hostBox.height],
      trigger: [triggerBox.width, triggerBox.height],
      triggerPadding: getComputedStyle(trigger).padding,
      labelDisplay: getComputedStyle(label).display,
      ariaLabel: trigger.getAttribute("aria-label"),
    };
  });

  expect(layout).toEqual({
    host: [24, 24],
    trigger: [24, 24],
    triggerPadding: "0px",
    labelDisplay: "none",
    ariaLabel: "More actions",
  });
});

extendedTest("fig-select supports subtle hover fill per option and from the host", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await customElements.whenDefined("fig-select");
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-select id="select" value="one">
        <fig-select-options>
          <fig-select-option id="regular" value="one">One</fig-select-option>
          <fig-select-option id="subtle" value="two" subtle>Two</fig-select-option>
        </fig-select-options>
      </fig-select>
    `;
  });

  const select = page.locator("#select");
  const regular = page.locator("#regular");
  const subtle = page.locator("#subtle");
  await select.click();
  const colors = await subtle.evaluate((element) => {
    const probe = document.createElement("div");
    element.append(probe);
    const resolve = (token: string) => {
      probe.style.backgroundColor = `var(${token})`;
      return getComputedStyle(probe).backgroundColor;
    };
    const result = {
      menuHover: resolve("--figma-color-bg-menu-hover"),
      secondary: resolve("--figma-color-bg-secondary"),
    };
    probe.remove();
    return result;
  });
  const hoverFill = (locator: typeof regular) =>
    locator.evaluate(
      (element) => getComputedStyle(element, "::before").backgroundColor,
    );

  await regular.hover();
  expect(await hoverFill(regular)).toBe(colors.menuHover);
  await subtle.hover();
  expect(await hoverFill(subtle)).toBe(colors.secondary);

  await select.evaluate((element) => element.setAttribute("subtle", ""));
  await regular.hover();
  expect(await hoverFill(regular)).toBe(colors.secondary);

  await regular.evaluate((element) => element.setAttribute("subtle", "false"));
  await regular.hover();
  expect(await hoverFill(regular)).toBe(colors.menuHover);
});

extendedTest("fig-select emits optionfocus only for open-menu keyboard navigation", async ({
  page,
}) => {
  collectPageErrors(page);
  await bootFigFixture(page);
  await page.addStyleTag({ url: "/fig-editor.css" });
  await page.evaluate(async () => {
    await import("/fig-editor.js");
    await customElements.whenDefined("fig-select");
    const root = document.querySelector("#fixture-root");
    if (!root) throw new Error("Missing #fixture-root");
    root.innerHTML = `
      <fig-select id="select" value="one">
        <fig-select-options>
          <fig-select-option value="one">One</fig-select-option>
          <fig-select-option value="two" disabled>Two</fig-select-option>
          <fig-select-option value="three">Three</fig-select-option>
        </fig-select-options>
      </fig-select>
    `;
    const target = window as Window & {
      __optionFocusEvents?: Array<{
        detail: unknown;
        target: string | undefined;
        bubbles: boolean;
        composed: boolean;
      }>;
    };
    target.__optionFocusEvents = [];
    root.addEventListener("optionfocus", (event) => {
      target.__optionFocusEvents?.push({
        detail: (event as CustomEvent).detail,
        target: (event.target as Element | null)?.tagName,
        bubbles: event.bubbles,
        composed: event.composed,
      });
    });
  });

  const select = page.locator("#select");
  const trigger = select.locator("fig-button.fig-select-trigger");
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(select).toHaveAttribute("open");
  await expect(select.locator('fig-select-option[value="one"]')).toBeFocused();
  expect(
    await page.evaluate(
      () =>
        (
          window as Window & {
            __optionFocusEvents?: unknown[];
          }
        ).__optionFocusEvents,
    ),
  ).toEqual([]);

  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => resolve()),
        ),
      ),
  );
  const firstOption = select.locator('fig-select-option[value="one"]');
  const lastOption = select.locator('fig-select-option[value="three"]');
  await firstOption.press("ArrowDown");
  await expect(lastOption).toBeFocused();
  await lastOption.press("ArrowUp");
  await expect(firstOption).toBeFocused();
  await firstOption.press("Home");
  await firstOption.press("End");
  await expect(lastOption).toBeFocused();

  expect(
    await page.evaluate(
      () =>
        (
          window as Window & {
            __optionFocusEvents?: unknown[];
          }
        ).__optionFocusEvents,
    ),
  ).toEqual([
    {
      detail: "three",
      target: "FIG-SELECT",
      bubbles: true,
      composed: true,
    },
    {
      detail: "one",
      target: "FIG-SELECT",
      bubbles: true,
      composed: true,
    },
    {
      detail: "three",
      target: "FIG-SELECT",
      bubbles: true,
      composed: true,
    },
  ]);
});

test.describe("joystick axis labels", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-joystick"),
        customElements.whenDefined("fig-handle"),
      ]);
    });
  });

  test("accepts space and comma-delimited axis-labels", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-joystick id="space-labels" axis-labels="X Y"></fig-joystick>
        <fig-joystick id="comma-labels" axis-labels="X,Y"></fig-joystick>
        <fig-joystick id="comma-four-labels" axis-labels="Left, Right, Top, Bottom"></fig-joystick>
      `;
    });

    const labelsFor = (selector: string) =>
      page.locator(selector).evaluate((host) => {
        const labelText = (position: string) =>
          host
            .querySelector(`.fig-joystick-axis-label.${position}`)
            ?.textContent?.trim() ?? "";

        return {
          left: labelText("left"),
          right: labelText("right"),
          top: labelText("top"),
          bottom: labelText("bottom"),
        leftIsRotated: (() => {
          const label = host.querySelector(".fig-joystick-axis-label.left");
          if (!label) return false;
          const transform = new DOMMatrix(getComputedStyle(label).transform);
          return transform.b !== 0 && transform.c !== 0;
        })(),
        };
      });

    await expect.poll(() => labelsFor("#space-labels")).toEqual({
      left: "X",
      right: "",
      top: "",
      bottom: "Y",
      leftIsRotated: false,
    });
    await expect.poll(() => labelsFor("#comma-labels")).toEqual({
      left: "X",
      right: "",
      top: "",
      bottom: "Y",
      leftIsRotated: false,
    });
    await expect.poll(() => labelsFor("#comma-four-labels")).toEqual({
      left: "Left",
      right: "Right",
      top: "Top",
      bottom: "Bottom",
      leftIsRotated: true,
    });
  });

  test("focuses the handle and keeps focus during keyboard movement", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-joystick id="joy" style="width: 200px;"></fig-joystick>`;
    });
    await page.waitForTimeout(100);

    const plane = page.locator("#joy .fig-input-joystick-plane-container");
    const handle = page.locator("#joy fig-handle");
    await expect(plane).not.toHaveAttribute("tabindex", "0");

    await page.locator("#joy").evaluate((host: HTMLElement) => host.focus());
    await expect(handle).toBeFocused();

    const focusStyles = await page.locator("#joy").evaluate((host) => {
      const guides = host.querySelector(".fig-input-joystick-guides");
      const handle = host.querySelector("fig-handle");
      const guideStyle = guides ? getComputedStyle(guides) : null;
      const handleStyle = handle ? getComputedStyle(handle) : null;
      return {
        guideOutlineStyle: guideStyle?.outlineStyle,
        handleOutlineStyle: handleStyle?.outlineStyle,
        handleOutlineOffset: handleStyle?.outlineOffset,
      };
    });
    expect(focusStyles).toEqual({
      guideOutlineStyle: "none",
      handleOutlineStyle: "solid",
      handleOutlineOffset: "1px",
    });

    await page.keyboard.press("ArrowRight");
    await expect(handle).toBeFocused();
    await expect(page.locator("#joy")).toHaveAttribute("value", "51% 50%");
  });
});

test.describe("button accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await customElements.whenDefined("fig-button");
    });
  });

  test("toggle buttons sync aria-pressed and ignore disabled clicks", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="toggle" type="toggle">Toggle</fig-button>
        <fig-button id="disabled-toggle" type="toggle" disabled>Disabled</fig-button>
      `;
    });
    await page.waitForTimeout(50);

    const getState = (selector: string) =>
      page.locator(selector).evaluate((host) => ({
        hostPressed: host.getAttribute("aria-pressed"),
        disabled: host.getAttribute("aria-disabled"),
        selected: host.getAttribute("selected"),
      }));

    await expect.poll(() => getState("#toggle")).toEqual({
      hostPressed: "false",
      disabled: null,
      selected: null,
    });

    await page.locator("#toggle").evaluate((host: HTMLElement) => {
      host.click();
    });
    await expect.poll(() => getState("#toggle")).toEqual({
      hostPressed: "true",
      disabled: null,
      selected: "",
    });

    await expect.poll(() => getState("#disabled-toggle")).toEqual({
      hostPressed: "false",
      disabled: "true",
      selected: null,
    });
    await page.locator("#disabled-toggle").evaluate((host: HTMLElement) => {
      host.click();
    });
    await expect.poll(() => getState("#disabled-toggle")).toEqual({
      hostPressed: "false",
      disabled: "true",
      selected: null,
    });
  });

  test("button content supports logical alignment", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="default" full>Default</fig-button>
        <fig-button id="start" full align="start">Start</fig-button>
        <fig-button id="end" full align="end">End</fig-button>
      `;
    });

    const alignment = (selector: string) =>
      page.locator(selector).evaluate((host) => {
        const style = getComputedStyle(host);
        return {
          justifyContent: style.justifyContent,
          textAlign: style.textAlign,
        };
      });

    await expect.poll(() => alignment("#default")).toEqual({
      justifyContent: "center",
      textAlign: "center",
    });
    await expect.poll(() => alignment("#start")).toEqual({
      justifyContent: "flex-start",
      textAlign: "start",
    });
    await expect.poll(() => alignment("#end")).toEqual({
      justifyContent: "flex-end",
      textAlign: "end",
    });
  });
});

test.describe("selection control accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-checkbox"),
        customElements.whenDefined("fig-radio"),
        customElements.whenDefined("fig-switch"),
      ]);
    });
  });

  test("checkbox, radio, and switch sync aria-checked on initial and dynamic state", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-checkbox id="checked" checked label="Checked"></fig-checkbox>
        <fig-checkbox id="mixed" indeterminate label="Mixed"></fig-checkbox>
        <fig-radio id="radio" checked label="Radio"></fig-radio>
        <fig-switch id="switch" checked label="Switch"></fig-switch>
        <fig-checkbox id="disabled-toggle" label="Disabled"></fig-checkbox>
      `;
    });
    await page.waitForTimeout(50);

    const inputState = (selector: string) =>
      page.locator(selector).evaluate((host) => {
        const input = host.querySelector("input");
        return {
          ariaChecked: input?.getAttribute("aria-checked"),
          disabled: input?.disabled,
          indeterminate: (input as HTMLInputElement | null)?.indeterminate,
          role: input?.getAttribute("role"),
        };
      });

    await expect.poll(() => inputState("#checked")).toEqual({
      ariaChecked: "true",
      disabled: false,
      indeterminate: false,
      role: null,
    });
    await expect.poll(() => inputState("#mixed")).toEqual({
      ariaChecked: "mixed",
      disabled: false,
      indeterminate: true,
      role: null,
    });
    await expect.poll(() => inputState("#radio")).toEqual({
      ariaChecked: "true",
      disabled: false,
      indeterminate: false,
      role: null,
    });
    await expect.poll(() => inputState("#switch")).toEqual({
      ariaChecked: "true",
      disabled: false,
      indeterminate: false,
      role: "switch",
    });

    await page.locator("#mixed").evaluate((host) => host.setAttribute("checked", ""));
    await expect.poll(() => inputState("#mixed")).toEqual({
      ariaChecked: "true",
      disabled: false,
      indeterminate: false,
      role: null,
    });

    await page
      .locator("#disabled-toggle")
      .evaluate((host) => host.setAttribute("disabled", ""));
    await expect.poll(() => inputState("#disabled-toggle")).toEqual({
      ariaChecked: "false",
      disabled: true,
      indeterminate: false,
      role: null,
    });
  });
});

test.describe("text input accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await customElements.whenDefined("fig-input-text");
    });
  });

  test("fig-input-text forwards ARIA names and state to native controls", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <p id="hint">Helpful hint</p>
        <span id="message-label">Message</span>
        <fig-input-text
          id="named-input"
          aria-label="Project name"
          aria-describedby="hint"
          aria-invalid="true"
        ></fig-input-text>
        <fig-input-text
          id="named-textarea"
          multiline
          aria-labelledby="message-label"
        ></fig-input-text>
      `;
    });
    await page.waitForTimeout(50);

    const nativeAttrs = (selector: string) =>
      page.locator(selector).evaluate((host) => {
        const input = host.querySelector("input,textarea");
        return {
          ariaLabel: input?.getAttribute("aria-label"),
          ariaLabelledBy: input?.getAttribute("aria-labelledby"),
          ariaDescribedBy: input?.getAttribute("aria-describedby"),
          ariaInvalid: input?.getAttribute("aria-invalid"),
        };
      });

    await expect.poll(() => nativeAttrs("#named-input")).toEqual({
      ariaLabel: "Project name",
      ariaLabelledBy: null,
      ariaDescribedBy: "hint",
      ariaInvalid: "true",
    });
    await expect.poll(() => nativeAttrs("#named-textarea")).toEqual({
      ariaLabel: null,
      ariaLabelledBy: "message-label",
      ariaDescribedBy: null,
      ariaInvalid: null,
    });

    await page.locator("#named-input").evaluate((host) => {
      host.setAttribute("aria-label", "Renamed project");
      host.removeAttribute("aria-invalid");
    });
    await expect.poll(() => nativeAttrs("#named-input")).toEqual({
      ariaLabel: "Renamed project",
      ariaLabelledBy: null,
      ariaDescribedBy: "hint",
      ariaInvalid: null,
    });
  });

  test("fig-input-text shows focus outline only on the host", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-text
          id="search"
          type="search"
          value="Text here"
          placeholder="Placeholder text"
        ></fig-input-text>
        <fig-input-text
          id="multiline"
          multiline
          placeholder="Type here..."
        ></fig-input-text>
      `;
    });
    await page.waitForTimeout(50);

    const focusStyles = async (hostSelector: string, controlSelector: string) => {
      await page.locator(`${hostSelector} ${controlSelector}`).focus();
      return page.locator(hostSelector).evaluate((host, controlSelector) => {
        const input = host.querySelector(controlSelector);
        const hostStyle = getComputedStyle(host);
        const inputStyle = input ? getComputedStyle(input) : null;
        return {
          hostOutlineStyle: hostStyle.outlineStyle,
          hostOutlineWidth: hostStyle.outlineWidth,
          hostOutlineOffset: hostStyle.outlineOffset,
          inputOutlineStyle: inputStyle?.outlineStyle,
          inputOutlineWidth: inputStyle?.outlineWidth,
          inputBoxShadow: inputStyle?.boxShadow,
        };
      }, controlSelector);
    };

    const searchFocusStyles = await focusStyles("#search", "input");
    expect(searchFocusStyles).toEqual({
      hostOutlineStyle: "solid",
      hostOutlineWidth: "1px",
      hostOutlineOffset: "1px",
      inputOutlineStyle: "none",
      inputOutlineWidth: "0px",
      inputBoxShadow: "none",
    });

    const multilineFocusStyles = await focusStyles("#multiline", "textarea");
    expect(multilineFocusStyles).toEqual({
      hostOutlineStyle: "solid",
      hostOutlineWidth: "1px",
      hostOutlineOffset: "1px",
      inputOutlineStyle: "none",
      inputOutlineWidth: "0px",
      inputBoxShadow: "none",
    });
  });

  test("fig-input-text search icon is secondary while unfocused", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-text
          id="search-icon-color"
          type="search"
          style="
            --figma-color-icon-secondary: rgb(1, 2, 3);
            --figma-color-icon: rgb(4, 5, 6);
          "
        ></fig-input-text>
      `;
    });

    const host = page.locator("#search-icon-color");
    const icon = host.locator(
      'fig-icon[name="search"][data-generated="search-prefix"]',
    );
    const iconState = () =>
      icon.evaluate((element) => ({
        colorAttribute: element.getAttribute("color"),
        color: getComputedStyle(element).color,
        backgroundColor: getComputedStyle(element).backgroundColor,
      }));

    await expect.poll(iconState).toEqual({
      colorAttribute: null,
      color: "rgb(1, 2, 3)",
      backgroundColor: "rgb(1, 2, 3)",
    });

    await host.locator("input").focus();
    await expect.poll(iconState).toEqual({
      colorAttribute: null,
      color: "rgb(4, 5, 6)",
      backgroundColor: "rgb(4, 5, 6)",
    });

    await host.locator("input").blur();
    await expect.poll(iconState).toEqual({
      colorAttribute: null,
      color: "rgb(1, 2, 3)",
      backgroundColor: "rgb(1, 2, 3)",
    });
  });

  test('fig-input-text size="large" matches large button height and padding', async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-text id="default-size" value="Default"></fig-input-text>
        <fig-input-text id="large-size" size="large" value="Large"></fig-input-text>
        <fig-button id="large-button" size="large">Large</fig-button>
      `;
    });

    const dimensions = await page.evaluate(() => {
      const defaultInput = document.querySelector("#default-size");
      const largeInput = document.querySelector("#large-size");
      const largeButton = document.querySelector("#large-button");
      const nativeLargeInput = largeInput?.querySelector("input");
      if (!defaultInput || !largeInput || !largeButton || !nativeLargeInput) {
        throw new Error("Missing large input test nodes");
      }
      const inputStyle = getComputedStyle(nativeLargeInput);
      return {
        defaultHeight: defaultInput.getBoundingClientRect().height,
        largeHeight: largeInput.getBoundingClientRect().height,
        buttonHeight: largeButton.getBoundingClientRect().height,
        paddingBlock: [inputStyle.paddingTop, inputStyle.paddingBottom],
        paddingInline: [inputStyle.paddingLeft, inputStyle.paddingRight],
      };
    });

    expect(dimensions).toEqual({
      defaultHeight: 24,
      largeHeight: 32,
      buttonHeight: 32,
      paddingBlock: ["8px", "8px"],
      paddingInline: ["8px", "8px"],
    });
  });

  test("fig-input-text search clear icon survives reconnect", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-text
          id="search-reconnect"
          type="search"
          value="Text here"
        ></fig-input-text>
      `;
    });
    await page.waitForTimeout(50);

    const getClearIconStyle = () =>
      page
        .locator('#search-reconnect [data-generated="search-clear"] fig-icon')
        .evaluate((icon) => ({
        name: icon.getAttribute("name"),
        iconVar: icon.style.getPropertyValue("--icon"),
      }));

    expect(await getClearIconStyle()).toEqual({
      name: "close",
      iconVar: "var(--icon-16-close)",
    });

    await page.evaluate(() => {
      const host = document.querySelector("#search-reconnect");
      const parent = host?.parentElement;
      if (!host || !parent) throw new Error("Missing search host");
      parent.removeChild(host);
      parent.appendChild(host);
    });
    await page.waitForTimeout(50);

    expect(await getClearIconStyle()).toEqual({
      name: "close",
      iconVar: "var(--icon-16-close)",
    });
  });

  test("fig-input-text password toggle icon survives reconnect", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-text
          id="password-reconnect"
          type="password"
          value="secret"
        ></fig-input-text>
      `;
    });
    await page.waitForTimeout(50);

    const getToggleIcon = () =>
      page
        .locator('#password-reconnect [data-generated="password-toggle"] fig-icon')
        .evaluate((icon) => ({
          name: icon.getAttribute("name"),
          iconVar: icon.style.getPropertyValue("--icon"),
        }));

    expect(await getToggleIcon()).toEqual({
      name: "hidden",
      iconVar: "var(--icon-16-hidden)",
    });

    await page.evaluate(() => {
      const host = document.querySelector("#password-reconnect");
      const parent = host?.parentElement;
      if (!host || !parent) throw new Error("Missing password host");
      parent.removeChild(host);
      parent.appendChild(host);
    });
    await page.waitForTimeout(50);

    expect(await getToggleIcon()).toEqual({
      name: "hidden",
      iconVar: "var(--icon-16-hidden)",
    });
  });

  test("fig-input-text keeps prepend and append visually ordered across reactive child insertion", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-text id="text-slots" value="Button" style="width: 220px">
          <span id="text-append" slot="append">append</span>
        </fig-input-text>
      `;
    });
    await page.waitForTimeout(50);

    await page.locator("#text-slots").evaluate((host) => {
      const prepend = document.createElement("span");
      prepend.id = "text-prepend";
      prepend.setAttribute("slot", "prepend");
      prepend.textContent = "prepend";
      host.append(prepend);
    });
    await page.waitForTimeout(50);

    const order = await page.locator("#text-slots").evaluate((host) => {
      const prepend = host.querySelector("#text-prepend");
      const input = host.querySelector("input");
      const append = host.querySelector("#text-append");
      if (!prepend || !input || !append) throw new Error("Missing slot test nodes");
      return {
        domOrder: Array.from(host.children).map((child) => child.id || child.tagName),
        prependText: prepend.textContent,
        appendText: append.textContent,
        prependLabel: prepend.getAttribute("aria-label"),
        appendLabel: append.getAttribute("aria-label"),
        prependLeft: prepend.getBoundingClientRect().left,
        inputLeft: input.getBoundingClientRect().left,
        appendLeft: append.getBoundingClientRect().left,
      };
    });

    expect(order.domOrder).toEqual(["INPUT", "text-append", "text-prepend"]);
    expect(order.prependText).toBe("P");
    expect(order.appendText).toBe("A");
    expect(order.prependLabel).toBe("prepend");
    expect(order.appendLabel).toBe("append");
    expect(order.prependLeft).toBeLessThan(order.inputLeft);
    expect(order.inputLeft).toBeLessThan(order.appendLeft);

    await page.locator("#text-append").hover();
    await expect(page.locator('dialog[data-tooltip-managed][role="tooltip"]')).toContainText("append");
    await page.mouse.move(0, 0);

    await page.locator("#text-append").evaluate((append) => {
      append.textContent = "suffix";
    });
    await expect
      .poll(() => page.locator("#text-append").evaluate((append) => append.textContent))
      .toBe("S");
    await expect
      .poll(() => page.locator("#text-append").evaluate((append) => append.getAttribute("aria-label")))
      .toBe("suffix");
    await page.locator("#text-append").hover();
    await expect(page.locator('dialog[data-tooltip-managed][role="tooltip"]')).toContainText("suffix");
  });

  test("fig-input-text fills a header when it is the only child", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-header id="text-header" style="width:320px">
          <fig-input-text value="Search"></fig-input-text>
        </fig-header>
      `;
    });

    const layout = await page.locator("#text-header").evaluate((header) => {
      const input = header.querySelector("fig-input-text");
      if (!input) throw new Error("Missing header text input");
      const headerStyle = getComputedStyle(header);
      const headerBox = header.getBoundingClientRect();
      const inputBox = input.getBoundingClientRect();
      return {
        availableWidth:
          headerBox.width -
          parseFloat(headerStyle.paddingLeft) -
          parseFloat(headerStyle.paddingRight),
        inputWidth: inputBox.width,
      };
    });

    expect(layout.inputWidth).toBeCloseTo(layout.availableWidth, 5);
  });
});

test.describe("input focus ring consistency", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    if (hasExtended) {
      await page.addStyleTag({ url: "/fig-editor.css" });
      await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
      await page.evaluate(() => customElements.whenDefined("fig-select"));
    }
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-input-text"),
        customElements.whenDefined("fig-input-number"),
        customElements.whenDefined("fig-dropdown"),
        customElements.whenDefined("fig-checkbox"),
        customElements.whenDefined("fig-radio"),
        customElements.whenDefined("fig-switch"),
        customElements.whenDefined("fig-slider"),
        customElements.whenDefined("fig-input-file"),
        customElements.whenDefined("fig-input-fill"),
        customElements.whenDefined("fig-3d-rotate"),
      ]);
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <button id="focus-start">Start</button>
        <fig-input-text id="focus-text" aria-label="Text"></fig-input-text>
        <fig-input-number id="focus-number" aria-label="Number"></fig-input-number>
        <fig-dropdown id="focus-dropdown" label="Dropdown">
          <option>One</option>
        </fig-dropdown>
        <fig-checkbox id="focus-checkbox" label="Checkbox"></fig-checkbox>
        <fig-radio id="focus-radio" label="Radio"></fig-radio>
        <fig-switch id="focus-switch" label="Switch"></fig-switch>
        <fig-slider id="focus-slider" text="false" aria-label="Slider"></fig-slider>
        <fig-input-file id="focus-file" label="Upload"></fig-input-file>
        <fig-3d-rotate id="focus-rotate"></fig-3d-rotate>
        <fig-select id="focus-select" label="Select" options="One,Two"></fig-select>
      `;
    });
  });

  const expectTokenRing = async (locator: Locator) => {
    await expect(locator).toHaveCSS("outline-style", "solid");
    await expect(locator).toHaveCSS("outline-width", "1px");
    await expect(locator).toHaveCSS("outline-offset", "1px");
  };

  const expectNoRing = async (locator: Locator) => {
    await expect(locator).toHaveCSS("outline-style", "none");
  };

  test("keyboard focus uses one tokenized ring on each visual owner", async ({
    page,
  }) => {
    await page.locator("#focus-start").focus();

    await page.keyboard.press("Tab");
    await expectTokenRing(page.locator("#focus-text"));
    await expectNoRing(page.locator("#focus-text input"));

    await page.keyboard.press("Tab");
    await expectTokenRing(page.locator("#focus-number"));
    await expectNoRing(page.locator("#focus-number input"));

    await page.keyboard.press("Tab");
    await expectTokenRing(page.locator("#focus-dropdown select"));
    await expectNoRing(page.locator("#focus-dropdown"));

    await page.keyboard.press("Tab");
    await expectTokenRing(page.locator("#focus-checkbox input"));
    await expectNoRing(page.locator("#focus-checkbox"));

    await page.keyboard.press("Tab");
    await expectTokenRing(page.locator("#focus-radio input"));

    await page.keyboard.press("Tab");
    await expectTokenRing(page.locator("#focus-switch input"));

    await page.keyboard.press("Tab");
    await expectTokenRing(page.locator("#focus-slider"));
    await expectNoRing(page.locator('#focus-slider input[type="range"]'));

    await page.keyboard.press("Tab");
    await expectTokenRing(page.locator("#focus-file fig-button"));
    await expectNoRing(page.locator('#focus-file input[type="file"]'));

    await page.keyboard.press("Tab");
    await expectTokenRing(
      page.locator("#focus-rotate .fig-3d-rotate-container"),
    );

    if (!hasExtended) return;
    await page.keyboard.press("Tab");
    await expect(page.locator("#focus-select")).toHaveAttribute(
      "data-focus-visible",
      "",
    );
    await expectTokenRing(
      page.locator("#focus-select").locator(".fig-select-trigger"),
    );
    await expectNoRing(page.locator("#focus-select"));
  });

  test("pointer focus does not add rings to button-like inputs", async ({
    page,
  }) => {
    await page.locator("#focus-checkbox input").click();
    await expectNoRing(page.locator("#focus-checkbox input"));

    await page.locator("#focus-switch input").click();
    await expectNoRing(page.locator("#focus-switch input"));

    if (!hasExtended) return;
    await page.locator("#focus-select").locator(".fig-select-trigger").click();
    await expect(page.locator("#focus-select")).not.toHaveAttribute(
      "data-focus-visible",
      "",
    );
    await expectNoRing(
      page.locator("#focus-select").locator(".fig-select-trigger"),
    );
  });

  test("fig-input-file uses a property upload button by default", async ({
    page,
  }) => {
    const file = page.locator("#focus-file");
    const button = file.locator('fig-button[type="upload"]');
    const uploadIcon = button.locator(
      'fig-icon[slot="prepend"][name="upload"]',
    );

    await expect(button).toHaveAttribute("variant", "property");
    await expect(button).toHaveAttribute("full", "");
    await expect(button).toHaveAttribute("type", "upload");
    await expect(uploadIcon).toHaveCount(1);

    await file.evaluate((host) => host.setAttribute("filename", "asset.png"));
    await expect(button).toHaveAttribute("variant", "property");
    await expect(button).toHaveAttribute("full", "");
    await expect(button).toHaveAttribute("type", "upload");
    await expect(uploadIcon).toHaveCount(0);
    await expect(
      button.locator('fig-icon[slot="prepend"][name="image"]'),
    ).toHaveCount(1);
  });

  test("fig-input-file generates type-aware labels unless one is specified", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-file id="default-label"></fig-input-file>
        <fig-input-file id="audio-label" accepts="audio/*"></fig-input-file>
        <fig-input-file id="audio-extensions-label" accepts=".wav,.mp3,.aac"></fig-input-file>
        <fig-input-file id="image-label" accepts="image/*"></fig-input-file>
        <fig-input-file id="image-extensions-label" accepts=".png,.jpg"></fig-input-file>
        <fig-input-file id="mixed-label" accepts="audio/*,image/*"></fig-input-file>
        <fig-input-file id="blank-label" accepts="audio/*" label="  "></fig-input-file>
        <fig-input-file id="custom-label" accepts="audio/*" label="Choose sound"></fig-input-file>
      `;
    });

    const uploadButton = (id: string) =>
      page.locator(`${id} fig-button[type="upload"]`);
    await expect(uploadButton("#default-label")).toContainText("Upload file");
    await expect(uploadButton("#audio-label")).toContainText("Upload audio");
    await expect(uploadButton("#audio-extensions-label")).toContainText(
      "Upload audio",
    );
    await expect(uploadButton("#image-label")).toContainText("Upload image");
    await expect(uploadButton("#image-extensions-label")).toContainText(
      "Upload image",
    );
    await expect(uploadButton("#mixed-label")).toContainText("Upload file");
    await expect(uploadButton("#blank-label")).toContainText("Upload audio");
    await expect(uploadButton("#custom-label")).toContainText("Choose sound");
  });

  test("fig-input-file applies only explicit accept filters", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-file id="unfiltered-file"></fig-input-file>
        <fig-input-file id="filtered-file" accepts=".opus,audio/ogg"></fig-input-file>
        <fig-input-file id="empty-filter" accepts></fig-input-file>
      `;
    });

    await expect(
      page.locator("#unfiltered-file input[type=file]"),
    ).not.toHaveAttribute("accept");
    await expect(
      page.locator("#filtered-file input[type=file]"),
    ).toHaveAttribute("accept", ".opus,audio/ogg");
    await expect(
      page.locator("#empty-filter input[type=file]"),
    ).not.toHaveAttribute("accept");

    const filtered = page.locator("#filtered-file");
    await filtered.evaluate((host) => host.removeAttribute("accepts"));
    await expect(filtered.locator("input[type=file]")).not.toHaveAttribute(
      "accept",
    );
  });

  test("fig-input-file uses file-aware icons for selected files", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-file id="detected-audio"></fig-input-file>
        <fig-input-file id="detected-image"></fig-input-file>
        <fig-input-file id="extension-audio"></fig-input-file>
        <fig-input-file id="extension-image"></fig-input-file>
        <fig-input-file id="detected-video" preview></fig-input-file>
        <fig-input-file id="extension-video" preview></fig-input-file>
        <fig-input-file id="video-without-preview"></fig-input-file>
      `;
    });

    const detectedAudio = page.locator("#detected-audio");
    await detectedAudio.locator("input[type=file]").setInputFiles({
      name: "recording.bin",
      mimeType: "audio/webm",
      buffer: Buffer.from("audio"),
    });
    await expect(
      detectedAudio.locator('fig-icon[slot="prepend"]'),
    ).toHaveAttribute("name", "audio");
    await expect(detectedAudio.locator("fig-audio-waveform")).toHaveCount(0);

    const detectedImage = page.locator("#detected-image");
    await detectedImage.locator("input[type=file]").setInputFiles({
      name: "artwork.bin",
      mimeType: "image/png",
      buffer: Buffer.from("image"),
    });
    await expect(
      detectedImage.locator('fig-icon[slot="prepend"]'),
    ).toHaveAttribute("name", "image");

    const audio = page.locator("#extension-audio");
    await audio.locator("input[type=file]").setInputFiles({
      name: "track.MP3",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("audio"),
    });
    const audioIcon = audio.locator('fig-icon[slot="prepend"]');
    await expect(audioIcon).toHaveAttribute("name", "audio");
    await expect
      .poll(() =>
        audioIcon.evaluate((icon) => icon.style.getPropertyValue("--icon")),
      )
      .toBe("var(--icon-24-audio)");

    const image = page.locator("#extension-image");
    await image.locator("input[type=file]").setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("notes"),
    });
    await expect(
      image.locator('fig-icon[slot="prepend"]'),
    ).toHaveAttribute("name", "upload");

    await image.locator("input[type=file]").setInputFiles({
      name: "photo.avif",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("image"),
    });
    const imageIcon = image.locator('fig-icon[slot="prepend"]');
    await expect(imageIcon).toHaveAttribute("name", "image");
    await expect
      .poll(() =>
        imageIcon.evaluate((icon) => icon.style.getPropertyValue("--icon")),
      )
      .toBe("var(--icon-24-image)");

    const detectedVideo = page.locator("#detected-video");
    await detectedVideo.locator("input[type=file]").setInputFiles({
      name: "clip.bin",
      mimeType: "video/mp4",
      buffer: Buffer.from("video"),
    });
    const detectedVideoIcon = detectedVideo.locator(
      'fig-icon[slot="prepend"]',
    );
    await expect(detectedVideoIcon).toHaveAttribute("name", "video");
    await expect
      .poll(() =>
        detectedVideoIcon.evaluate((icon) =>
          icon.style.getPropertyValue("--icon"),
        ),
      )
      .toBe("var(--icon-24-video)");

    const extensionVideo = page.locator("#extension-video");
    await extensionVideo.locator("input[type=file]").setInputFiles({
      name: "clip.MOV",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("video"),
    });
    await expect(
      extensionVideo.locator('fig-icon[slot="prepend"]'),
    ).toHaveAttribute("name", "video");

    const videoWithoutPreview = page.locator("#video-without-preview");
    await videoWithoutPreview.locator("input[type=file]").setInputFiles({
      name: "clip.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("video"),
    });
    await expect(
      videoWithoutPreview.locator('fig-icon[slot="prepend"]'),
    ).toHaveAttribute("name", "upload");
  });

  test("fig-input-file summarizes multiple preview files and lists their names", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-file id="multiple-preview" multiple preview></fig-input-file>
        <fig-input-file id="multiple-no-preview" multiple></fig-input-file>
        <fig-input-file id="multiple-single" multiple preview></fig-input-file>
      `;
    });

    const multiplePreview = page.locator("#multiple-preview");
    await multiplePreview.locator("input[type=file]").setInputFiles([
      {
        name: "first.png",
        mimeType: "image/png",
        buffer: Buffer.from("first"),
      },
      {
        name: "second.png",
        mimeType: "image/png",
        buffer: Buffer.from("second"),
      },
    ]);
    await expect(
      multiplePreview.locator(
        ':scope > fig-tooltip[text="first.png, second.png"]',
      ),
    ).toHaveAttribute("text", "first.png, second.png");
    await expect(
      multiplePreview.locator(
        ':scope > fig-tooltip fig-icon[slot="prepend"]:not([name]) > label',
      ),
    ).toHaveText("2");
    await expect(
      multiplePreview.locator(":scope > fig-tooltip fig-truncate"),
    ).toHaveText("Multiple files");
    await expect(
      multiplePreview.locator(":scope > fig-image, :scope > fig-video"),
    ).toHaveCount(0);

    const multipleNoPreview = page.locator("#multiple-no-preview");
    await multipleNoPreview.locator("input[type=file]").setInputFiles([
      {
        name: "notes.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("notes"),
      },
      {
        name: "report.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("report"),
      },
    ]);
    await expect(
      multipleNoPreview.locator(
        ':scope > fig-tooltip[text="notes.txt, report.pdf"]',
      ),
    ).toHaveAttribute("text", "notes.txt, report.pdf");
    await expect(
      multipleNoPreview.locator('fig-icon[slot="prepend"][name="upload"]'),
    ).toHaveCount(1);

    const multipleSingle = page.locator("#multiple-single");
    await multipleSingle.locator("input[type=file]").setInputFiles({
      name: "only.png",
      mimeType: "image/png",
      buffer: Buffer.from("only"),
    });
    await expect(
      multipleSingle.locator(':scope > fig-tooltip[text="only.png"]'),
    ).toHaveAttribute("text", "only.png");
    await expect(
      multipleSingle.locator(
        ':scope > fig-tooltip fig-swatch[slot="prepend"]',
      ),
    ).toHaveCount(1);
    await expect(
      multipleSingle.locator(":scope > fig-tooltip fig-truncate"),
    ).toHaveText("only.png");
  });

  test("fig-input-file renders an image preview swatch in its property button", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-file id="preview-file" preview></fig-input-file>
        <fig-input-file id="url-preview" preview url="https://example.com/image.webp" filename="image.webp"></fig-input-file>
      `;
      window.__previewFileEvents = [];
      const input = document.querySelector("#preview-file");
      for (const type of ["input", "change"]) {
        input.addEventListener(type, (event) => {
          if (event.target !== input) return;
          window.__previewFileEvents.push({
            type,
            name: event.detail?.files?.[0]?.name || "",
            cleared: event.detail?.cleared === true,
          });
        });
      }
    });

    const input = page.locator("#preview-file");
    const image = input.locator(":scope > fig-image");
    const regularButton = input.locator(
      ':scope > fig-button[variant="property"]',
    );
    const urlPreview = page.locator("#url-preview");
    await expect(image).toHaveCount(0);
    await expect(regularButton).toHaveCount(1);
    await expect(urlPreview.locator(":scope > fig-image")).toHaveCount(0);
    await expect(
      urlPreview.locator(
        ':scope > fig-button[variant="property"] fig-swatch[slot="prepend"]',
      ),
    ).toHaveAttribute(
      "background",
      'url("https://example.com/image.webp")',
    );

    await regularButton.locator('input[type="file"]').setInputFiles({
      name: "preview.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    });

    await expect(image).toHaveCount(0);
    await expect(regularButton).toHaveCount(1);
    const swatch = regularButton.locator('fig-swatch[slot="prepend"]');
    await expect(swatch).toHaveAttribute("background", /^url\("blob:/);
    await expect(
      regularButton.locator('fig-icon[slot="prepend"]'),
    ).toHaveCount(0);
    await expect(regularButton.locator("fig-truncate")).toHaveText(
      "preview.png",
    );
    await expect
      .poll(() =>
        input.evaluate((element) => element.files?.[0]?.name || ""),
      )
      .toBe("preview.png");
    expect(await page.evaluate(() => window.__previewFileEvents)).toEqual([
      { type: "input", name: "preview.png", cleared: false },
      { type: "change", name: "preview.png", cleared: false },
    ]);

    await input.hover();
    await input.locator(".fig-input-file-clear").click();
    await expect(swatch).toHaveCount(0);
    await expect(regularButton).toHaveCount(1);
    await expect.poll(() => input.evaluate((element) => element.files)).toBeNull();
    expect(await page.evaluate(() => window.__previewFileEvents)).toEqual([
      { type: "input", name: "preview.png", cleared: false },
      { type: "change", name: "preview.png", cleared: false },
      { type: "input", name: "", cleared: true },
      { type: "change", name: "", cleared: true },
    ]);
  });

  test("fig-input-file renders large image and video upload previews", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-file id="large-image" accepts="image/*" preview="large"></fig-input-file>
        <fig-input-file id="large-video" accepts="video/*" preview="large"></fig-input-file>
        <fig-input-file id="large-image-url" preview="large" url="https://example.com/photo.webp" filename="photo.webp"></fig-input-file>
        <fig-input-file id="large-video-url" preview="large" url="https://example.com/clip.mp4" filename="clip.mp4"></fig-input-file>
        <fig-input-file id="large-audio" accepts="audio/*" preview="large"></fig-input-file>
        <fig-input-file id="large-unknown" accepts=".pdf" preview="large"></fig-input-file>
        <fig-input-file id="preview-false" preview="false" url="https://example.com/photo.webp" filename="photo.webp"></fig-input-file>
      `;
      window.__largePreviewEvents = [];
      const input = document.querySelector("#large-image");
      for (const type of ["input", "change"]) {
        input.addEventListener(type, (event) => {
          if (event.target !== input) return;
          window.__largePreviewEvents.push({
            type,
            name: event.detail?.files?.[0]?.name || "",
          });
        });
      }
    });

    const largeImage = page.locator("#large-image");
    const image = largeImage.locator(
      ":scope > fig-image[upload][full][checkerboard]",
    );
    await expect(image).toHaveCount(1);
    await expect(
      image.locator(
        ":scope > fig-preview > fig-input-file[data-generated][accepts='image/*']",
      ),
    ).toHaveCount(1);

    const largeVideo = page.locator("#large-video");
    await expect(
      largeVideo.locator(":scope > fig-video[upload][full][checkerboard]"),
    ).toHaveCount(1);
    await expect(
      largeVideo.locator(
        ":scope > fig-video > fig-preview > fig-input-file[data-generated][accepts='video/*']",
      ),
    ).toHaveCount(1);

    await expect(
      page.locator("#large-image-url > fig-image"),
    ).toHaveAttribute("src", "https://example.com/photo.webp");
    await expect(
      page.locator("#large-video-url > fig-video"),
    ).toHaveAttribute("src", "https://example.com/clip.mp4");

    await expect(
      page.locator("#large-unknown fig-button[type='upload']"),
    ).toHaveCount(1);
    await expect(
      page.locator("#preview-false > fig-button fig-swatch"),
    ).toHaveCount(0);

    const nestedImageInput = image.locator(
      ":scope > fig-preview > fig-input-file input[type=file]",
    );
    await nestedImageInput.setInputFiles({
      name: "replacement.png",
      mimeType: "image/png",
      buffer: Buffer.from("image"),
    });
    await expect(
      largeImage.locator(":scope > fig-image[src^='blob:']"),
    ).toHaveCount(1);
    await expect
      .poll(() =>
        largeImage.evaluate((element) => element.files?.[0]?.name || ""),
      )
      .toBe("replacement.png");
    expect(await page.evaluate(() => window.__largePreviewEvents)).toEqual([
      { type: "input", name: "replacement.png" },
      { type: "change", name: "replacement.png" },
    ]);

    const largeAudio = page.locator("#large-audio");
    await largeAudio.locator("input[type=file]").setInputFiles({
      name: "song.mp3",
      mimeType: "audio/mpeg",
      buffer: Buffer.from("audio"),
    });
    await expect(largeAudio.locator("fig-audio-waveform")).toHaveCount(1);
    await expect(largeAudio.locator(":scope > fig-image, :scope > fig-video")).toHaveCount(0);
  });

  test("fig-input-file uses its audio icon button for playback", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-file id="audio-preview" preview accepts="audio/*"></fig-input-file>
      `;
    });

    const input = page.locator("#audio-preview");
    await input.locator('input[type="file"]').setInputFiles({
      name: "song.bin",
      mimeType: "audio/mpeg",
      buffer: Buffer.from("audio"),
    });

    const button = input.locator(
      ":scope > fig-tooltip > .fig-input-file-filename",
    );
    const tooltip = input.locator(":scope > fig-tooltip").first();
    const fileIcon = button.locator(".fig-input-file-audio-icon");
    const icon = button.locator(".fig-input-file-audio-control");
    const filename = button.locator(".fig-input-file-audio-label");
    const waveform = button.locator(
      ":scope > fig-audio-waveform.fig-input-file-audio-waveform",
    );
    const audio = input.locator(":scope > audio");
    await expect(input.locator(":scope > fig-media-controls")).toHaveCount(0);
    await expect(audio).toHaveAttribute("src", /^blob:/);
    await expect(filename).toHaveText("song.bin");
    await expect(tooltip).toHaveAttribute("text", "song.bin");
    await expect(fileIcon).toHaveAttribute("name", "audio");
    await expect(fileIcon).toBeVisible();
    await expect(icon).toHaveAttribute("name", "play");
    await expect(icon).toHaveAttribute("slot", "prepend");
    await expect(icon).toBeHidden();
    await expect(waveform).toHaveAttribute("url", /^blob:/);
    await expect(waveform).toHaveAttribute("polarization", "3");
    await expect(waveform).toHaveAttribute("progress", "0");
    await expect(waveform).toBeHidden();
    await expect(button).toHaveAttribute("aria-label", "Play audio");
    await expect(button).not.toHaveAttribute("icon");
    await expect(button).not.toHaveAttribute("selected");
    expect(
      await button.evaluate((element) =>
        Array.from(element.children).map((child) => child.tagName),
      ),
    ).toEqual([
      "FIG-ICON",
      "FIG-ICON",
      "FIG-TRUNCATE",
      "FIG-AUDIO-WAVEFORM",
    ]);

    await input.hover();
    await expect(fileIcon).toBeHidden();
    await expect(filename).toBeHidden();
    await expect(icon).toBeVisible();
    await expect(waveform).toBeVisible();
    await expect
      .poll(async () => (await waveform.boundingBox())?.width ?? 0)
      .toBeGreaterThan(40);

    await audio.evaluate((media) => {
      window.__audioPreviewPlayed = false;
      window.__audioPreviewPaused = false;
      Object.defineProperty(media, "duration", {
        configurable: true,
        value: 8,
      });
      Object.defineProperty(media, "currentTime", {
        configurable: true,
        value: 0,
        writable: true,
      });
      media.play = () => {
        window.__audioPreviewPlayed = true;
        media.dispatchEvent(new Event("play"));
        return Promise.resolve();
      };
      media.pause = () => {
        window.__audioPreviewPaused = true;
        media.dispatchEvent(new Event("pause"));
      };
    });

    await button.click();
    await expect(icon).toHaveAttribute("name", "pause");
    await expect(button).toHaveAttribute("aria-label", "Pause audio");
    await expect(button).toHaveAttribute("selected", "");
    await expect(input).toHaveAttribute("data-audio-playing", "");
    await expectTokenRing(button);
    await page.mouse.move(700, 500);
    await expect(icon).toBeVisible();
    await expect(waveform).toBeVisible();
    await expect(fileIcon).toBeHidden();
    await expect(filename).toBeHidden();
    const playingColors = await waveform.evaluate((host) => {
      const basePath = host.querySelector(".fig-audio-waveform-path");
      const progressPath = host.querySelector(".fig-audio-waveform-progress");
      const strokeProbe = document.createElement("div");
      const progressProbe = document.createElement("div");
      strokeProbe.style.color = "var(--figma-color-bordertranslucentstrong)";
      progressProbe.style.color = "var(--figma-color-icon-selected)";
      document.body.append(strokeProbe, progressProbe);
      const colors = {
        stroke: getComputedStyle(basePath!).fill,
        expectedStroke: getComputedStyle(strokeProbe).color,
        progress: getComputedStyle(progressPath!).fill,
        expectedProgress: getComputedStyle(progressProbe).color,
      };
      strokeProbe.remove();
      progressProbe.remove();
      return colors;
    });
    expect(playingColors.stroke).toBe(playingColors.expectedStroke);
    expect(playingColors.progress).toBe(playingColors.expectedProgress);
    expect(await page.evaluate(() => window.__audioPreviewPlayed)).toBe(true);

    await audio.evaluate((media) => {
      media.currentTime = 2;
      media.dispatchEvent(new Event("timeupdate"));
    });
    await expect(waveform).toHaveAttribute("progress", "0.25");

    await button.click();
    await expect(icon).toHaveAttribute("name", "play");
    await expect(button).toHaveAttribute("aria-label", "Play audio");
    await expect(button).not.toHaveAttribute("selected");
    await expect(input).not.toHaveAttribute("data-audio-playing");
    await button.evaluate((element: HTMLElement) => element.blur());
    await page.mouse.move(700, 500);
    await expect(icon).toBeHidden();
    await expect(waveform).toBeHidden();
    await expect(fileIcon).toBeVisible();
    await expect(filename).toBeVisible();
    expect(await page.evaluate(() => window.__audioPreviewPaused)).toBe(true);

    await audio.evaluate((media) => {
      media.currentTime = 8;
      media.dispatchEvent(new Event("ended"));
    });
    await expect(waveform).toHaveAttribute("progress", "0");
  });

  test("fig-input-file only lays out its remove button on hover", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-file id="standalone-file" filename="asset.png"></fig-input-file>
        <fig-input-file id="fixed-file" filename="fixed.png" remove="false"></fig-input-file>
        <fig-field id="file-field">
          <label>File</label>
          <fig-input-file filename="asset.png"></fig-input-file>
        </fig-field>
      `;
    });

    const standalone = page.locator("#standalone-file");
    const standaloneClear = standalone.locator(".fig-input-file-clear");
    const fixed = page.locator("#fixed-file");
    await expect(standaloneClear).toHaveCSS("display", "none");
    await expect(fixed.locator(".fig-input-file-clear")).toHaveCount(0);
    await standalone.hover();
    await expect(standaloneClear).toHaveCSS("display", "flex");

    await fixed.evaluate((element) => element.setAttribute("remove", "true"));
    await expect(fixed.locator(".fig-input-file-clear")).toHaveCount(1);
    await fixed.evaluate((element) => element.setAttribute("remove", "false"));
    await expect(fixed.locator(".fig-input-file-clear")).toHaveCount(0);

    await page.mouse.move(0, 0);
    const field = page.locator("#file-field");
    const fieldClear = field.locator(".fig-input-file-clear");
    await expect(fieldClear).toHaveCSS("display", "none");
    await field.hover();
    await expect(fieldClear).toHaveCSS("display", "flex");
  });

  test("fig-input-fill uses one host ring for each internal focus target", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = '<fig-input-fill id="focus-fill"></fig-input-fill>';
    });

    const fill = page.locator("#focus-fill");
    const targets = [
      fill.locator(hasExtended ? "fig-swatch" : 'fig-swatch input[type="color"]'),
      fill.locator("fig-input-text input"),
      fill.locator("fig-input-number input"),
    ];

    for (const target of targets) {
      await target.focus();
      await expectTokenRing(fill);
      await expectNoRing(target);
    }
  });
});

test.describe("number input accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await customElements.whenDefined("fig-input-number");
    });
  });

  test("fig-input-number emits configured units alongside its numeric detail", async ({
    page,
  }) => {
    await page.locator("#fixture-root").evaluate((root) => {
      root.innerHTML = '<fig-input-number value="50" default="25" units="%"></fig-input-number>';
      const events: unknown[] = [];
      for (const type of ["input", "change"]) {
        root.addEventListener(type, (event) => {
          const { detail, units } = event as CustomEvent & { units: string };
          events.push({ type, detail, units });
        });
      }
      Object.assign(root, { events });
    });
    const number = page.locator("fig-input-number");
    await number.locator("input").press("ArrowUp");
    await number.evaluate((el) => {
      el.setAttribute("units", "px");
      (el as HTMLElementTagNameMap["fig-input-number"]).resetToDefault?.();
    });
    await expect(number.locator("input")).toHaveValue("25");
    const events = await page.locator("#fixture-root").evaluate((root) => Reflect.get(root, "events"));
    expect(events).toEqual([
      { type: "input", detail: 51, units: "%" },
      { type: "change", detail: 51, units: "%" },
      { type: "input", detail: 25, units: "px" },
      { type: "change", detail: 25, units: "px" },
    ]);
  });

  test("fig-input-number switches to allowed units only on commit", async ({ page }) => {
    await page.locator("#fixture-root").evaluate((root) => {
      root.innerHTML = '<fig-input-number value="50" units="%" units-allow="em, rem"></fig-input-number>';
      const changes: unknown[] = [];
      root.querySelector("fig-input-number")?.addEventListener("change", (event) => {
        changes.push([event.detail, event.units]);
      });
      Object.assign(root, { changes });
    });
    const number = page.locator("fig-input-number");
    const input = number.locator("input");

    await input.fill("12rem");
    await expect(number).toHaveAttribute("units", "%");
    await input.press("Enter");
    await expect(number).toHaveAttribute("units", "rem");
    await expect(input).toHaveValue("12rem");

    await input.fill("15vw");
    await input.blur();
    await expect(input).toHaveValue("15rem");
    await input.fill("16");
    await input.blur();
    await expect(input).toHaveValue("16rem");

    await number.evaluate((el) => el.setAttribute("units-allow", "EM, px"));
    await input.fill("-1.5 EM");
    await input.blur();
    await expect(number).toHaveAttribute("units", "em");
    await expect(input).toHaveValue("-1.5em");
    await input.fill("20px");
    await input.blur();
    await expect(number).toHaveAttribute("units", "px");
    await expect(input).toHaveValue("20");
    const changes = await page.locator("#fixture-root").evaluate((root) => Reflect.get(root, "changes"));
    expect(changes).toEqual([[12, "rem"], [15, "rem"], [16, "rem"], [-1.5, "em"], [20, "px"]]);
  });

  test("fig-input-number exposes spinbutton semantics and forwarded names", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <p id="number-hint">Use arrow keys to adjust.</p>
        <fig-input-number
          id="number"
          value="50"
          min="0"
          max="100"
          units="%"
          aria-label="Opacity"
          aria-describedby="number-hint"
          aria-required="true"
        ></fig-input-number>
      `;
    });
    await page.waitForTimeout(50);

    const nativeAttrs = () =>
      page.locator("#number").evaluate((host) => {
        const input = host.querySelector("input");
        return {
          role: input?.getAttribute("role"),
          ariaLabel: input?.getAttribute("aria-label"),
          ariaDescribedBy: input?.getAttribute("aria-describedby"),
          ariaRequired: input?.getAttribute("aria-required"),
          ariaValueMin: input?.getAttribute("aria-valuemin"),
          ariaValueMax: input?.getAttribute("aria-valuemax"),
          ariaValueNow: input?.getAttribute("aria-valuenow"),
          ariaValueText: input?.getAttribute("aria-valuetext"),
        };
      });

    await expect.poll(nativeAttrs).toEqual({
      role: "spinbutton",
      ariaLabel: "Opacity",
      ariaDescribedBy: "number-hint",
      ariaRequired: "true",
      ariaValueMin: "0",
      ariaValueMax: "100",
      ariaValueNow: "50",
      ariaValueText: "50%",
    });

    await page.locator("#number").evaluate((host) => {
      host.setAttribute("value", "75");
      host.setAttribute("aria-label", "Layer opacity");
      host.removeAttribute("max");
    });
    await expect.poll(nativeAttrs).toEqual({
      role: "spinbutton",
      ariaLabel: "Layer opacity",
      ariaDescribedBy: "number-hint",
      ariaRequired: "true",
      ariaValueMin: "0",
      ariaValueMax: null,
      ariaValueNow: "75",
      ariaValueText: "75%",
    });
  });

  test('fig-input-number size="large" matches large text input and button height', async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-number id="default-number" value="12">
          <fig-icon id="default-number-prepend" slot="prepend" name="add"></fig-icon>
        </fig-input-number>
        <fig-input-number id="large-number" size="large" value="12">
          <fig-icon id="number-prepend" slot="prepend" name="add"></fig-icon>
        </fig-input-number>
        <fig-input-text id="large-text" size="large" value="Large">
          <fig-icon id="text-prepend" slot="prepend" name="add"></fig-icon>
        </fig-input-text>
        <fig-button id="large-button" size="large">Large</fig-button>
      `;
    });

    const dimensions = await page.evaluate(() => {
      const defaultNumber = document.querySelector("#default-number");
      const largeNumber = document.querySelector("#large-number");
      const largeText = document.querySelector("#large-text");
      const largeButton = document.querySelector("#large-button");
      const defaultNumberPrepend = document.querySelector(
        "#default-number-prepend",
      );
      const numberPrepend = document.querySelector("#number-prepend");
      const textPrepend = document.querySelector("#text-prepend");
      const nativeLargeInput = largeNumber?.querySelector("input");
      const nativeLargeTextInput = largeText?.querySelector("input");
      if (
        !defaultNumber ||
        !largeNumber ||
        !largeText ||
        !largeButton ||
        !defaultNumberPrepend ||
        !numberPrepend ||
        !textPrepend ||
        !nativeLargeInput ||
        !nativeLargeTextInput
      ) {
        throw new Error("Missing large number input test nodes");
      }
      const inputStyle = getComputedStyle(nativeLargeInput);
      const textInputStyle = getComputedStyle(nativeLargeTextInput);
      const numberBox = largeNumber.getBoundingClientRect();
      const textBox = largeText.getBoundingClientRect();
      return {
        defaultHeight: defaultNumber.getBoundingClientRect().height,
        largeHeight: numberBox.height,
        textHeight: textBox.height,
        buttonHeight: largeButton.getBoundingClientRect().height,
        defaultPrependWidth:
          defaultNumberPrepend.getBoundingClientRect().width,
        numberPrependWidth: numberPrepend.getBoundingClientRect().width,
        textPrependWidth: textPrepend.getBoundingClientRect().width,
        paddingBlock: [inputStyle.paddingTop, inputStyle.paddingBottom],
        paddingInline: [inputStyle.paddingLeft, inputStyle.paddingRight],
        numberPrependInset:
          numberPrepend.getBoundingClientRect().left - numberBox.left,
        textPrependInset:
          textPrepend.getBoundingClientRect().left - textBox.left,
        numberContentInset:
          nativeLargeInput.getBoundingClientRect().left -
          numberBox.left +
          parseFloat(inputStyle.paddingLeft),
        textContentInset:
          nativeLargeTextInput.getBoundingClientRect().left -
          textBox.left +
          parseFloat(textInputStyle.paddingLeft),
      };
    });

    expect(dimensions).toEqual({
      defaultHeight: 24,
      largeHeight: 32,
      textHeight: 32,
      buttonHeight: 32,
      defaultPrependWidth: 24,
      numberPrependWidth: 32,
      textPrependWidth: 32,
      paddingBlock: ["8px", "8px"],
      paddingInline: ["8px", "8px"],
      numberPrependInset: 0,
      textPrependInset: 0,
      numberContentInset: 32,
      textContentInset: 32,
    });
  });

  test("fig-input-number preserves authored precision in its display", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-number id="fixed" value="2" precision="2" units="s"></fig-input-number>
        <fig-input-number id="omitted" value="2.5"></fig-input-number>
      `;
    });

    const fixedInput = page.locator("#fixed input");
    const omittedInput = page.locator("#omitted input");
    await expect(fixedInput).toHaveValue("2.00s");
    await expect(fixedInput).toHaveAttribute("aria-valuetext", "2.00s");
    await expect(omittedInput).toHaveValue("2.5");

    await page.locator("#fixed").evaluate((host) => {
      host.setAttribute("value", "3.1");
      host.setAttribute("precision", "3");
    });
    await expect(fixedInput).toHaveValue("3.100s");

    await fixedInput.fill("4");
    await fixedInput.blur();
    await expect(fixedInput).toHaveValue("4.000s");
    await expect(page.locator("#fixed")).toHaveJSProperty("value", 4);

    await page.locator("#fixed").evaluate((host) => {
      host.removeAttribute("precision");
    });
    await expect(fixedInput).toHaveValue("4s");
  });

  test("fig-input-number uses the secondary icon color for prepend icons", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-number id="number-with-icon" value="45" units="°">
          <fig-icon name="angle" slot="prepend"></fig-icon>
        </fig-input-number>
      `;
    });

    const usesSecondaryColor = await page
      .locator("#number-with-icon")
      .evaluate((host) => {
        const icon = host.querySelector('fig-icon[slot="prepend"]');
        if (!icon) throw new Error("Missing prepend icon");
        const probe = document.createElement("span");
        probe.style.color = "var(--figma-color-icon-secondary)";
        host.append(probe);
        const matches =
          getComputedStyle(icon).color === getComputedStyle(probe).color;
        probe.remove();
        return matches;
      });

    expect(usesSecondaryColor).toBe(true);
  });

  test("fig-input-number keeps slots visually around the input before steppers", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-number id="number-slots" value="12" steppers style="width: 220px">
          <span id="number-append" slot="append">pixels</span>
        </fig-input-number>
      `;
    });
    await page.waitForTimeout(50);

    await page.locator("#number-slots").evaluate((host) => {
      const prepend = document.createElement("span");
      prepend.id = "number-prepend";
      prepend.setAttribute("slot", "prepend");
      prepend.textContent = "axis";
      host.append(prepend);
    });
    await page.waitForTimeout(50);

    const order = await page.locator("#number-slots").evaluate((host) => {
      const prepend = host.querySelector("#number-prepend");
      const input = host.querySelector("input");
      const append = host.querySelector("#number-append");
      const steppers = host.querySelector(".fig-steppers");
      if (!prepend || !input || !append || !steppers) {
        throw new Error("Missing number slot test nodes");
      }
      return {
        domOrder: Array.from(host.children).map((child) => child.id || child.tagName),
        prependText: prepend.textContent,
        appendText: append.textContent,
        prependLabel: prepend.getAttribute("aria-label"),
        appendLabel: append.getAttribute("aria-label"),
        prependLeft: prepend.getBoundingClientRect().left,
        inputLeft: input.getBoundingClientRect().left,
        appendLeft: append.getBoundingClientRect().left,
        steppersLeft: steppers.getBoundingClientRect().left,
      };
    });

    expect(order.domOrder).toEqual([
      "INPUT",
      "number-append",
      "SPAN",
      "number-prepend",
    ]);
    expect(order.prependText).toBe("A");
    expect(order.appendText).toBe("P");
    expect(order.prependLabel).toBe("axis");
    expect(order.appendLabel).toBe("pixels");
    expect(order.prependLeft).toBeLessThan(order.inputLeft);
    expect(order.inputLeft).toBeLessThan(order.appendLeft);
    expect(order.appendLeft).toBeLessThan(order.steppersLeft);
  });

  test("fig-input-number only shows steppers when explicitly enabled", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-number id="default-steppers" value="12"></fig-input-number>
        <fig-input-number id="hidden-steppers" value="12" steppers="false"></fig-input-number>
      `;
    });

    const defaultInput = page.locator("#default-steppers");
    const hiddenInput = page.locator("#hidden-steppers");
    await expect(defaultInput.locator(".fig-steppers")).toHaveCount(0);
    await expect(hiddenInput.locator(".fig-steppers")).toHaveCount(0);

    await defaultInput.evaluate((host) => host.setAttribute("steppers", ""));
    await expect(defaultInput.locator(".fig-steppers")).toHaveCount(1);
    await hiddenInput.evaluate((host) => host.setAttribute("steppers", "true"));
    await expect(hiddenInput.locator(".fig-steppers")).toHaveCount(1);
    await hiddenInput.evaluate((host) => host.removeAttribute("steppers"));
    await expect(hiddenInput.locator(".fig-steppers")).toHaveCount(0);

    await defaultInput.evaluate((host) =>
      host.setAttribute("steppers", "false"),
    );
    await expect(defaultInput.locator(".fig-steppers")).toHaveCount(0);
  });

  test("fig-input-number steppers repeat while pressed and commit on release", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-number
          id="repeating-number"
          value="10"
          min="0"
          max="100"
          step="2"
          steppers
        ></fig-input-number>
      `;
      const host = root.querySelector("#repeating-number");
      if (!host) throw new Error("Missing repeating number input");
      const events: string[] = [];
      (window as typeof window & { stepperEvents: string[] }).stepperEvents =
        events;
      host.addEventListener("input", () => events.push("input"));
      host.addEventListener("change", () => events.push("change"));
    });

    const host = page.locator("#repeating-number");
    const up = host.locator(".fig-stepper-up");
    await up.hover();
    await page.mouse.down();
    await page.waitForTimeout(550);
    await page.mouse.up();
    const increasedValue = await host.evaluate(
      (element: HTMLElement & { value: number }) => element.value,
    );
    expect(increasedValue).toBeGreaterThan(12);

    const firstEvents = await page.evaluate(
      () =>
        (window as typeof window & { stepperEvents: string[] }).stepperEvents,
    );
    expect(firstEvents.filter((event) => event === "input").length).toBeGreaterThan(
      1,
    );
    expect(firstEvents.filter((event) => event === "change")).toHaveLength(1);
    expect(firstEvents.at(-1)).toBe("change");

    await page.waitForTimeout(150);
    await expect(host).toHaveJSProperty("value", increasedValue);

    const down = host.locator(".fig-stepper-down");
    await down.hover();
    await page.mouse.down();
    await page.waitForTimeout(550);
    await page.mouse.up();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              window as typeof window & { stepperEvents: string[] }
            ).stepperEvents.at(-1),
        ),
      )
      .toBe("change");
    await expect
      .poll(() =>
        host.evaluate(
          (element: HTMLElement & { value: number }) => element.value,
        ),
      )
      .toBeLessThan(increasedValue);
  });

  test('fig-input-number variant="ghost" drops the fill and uses secondary hover fill', async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-number id="number-default" value="16"></fig-input-number>
        <fig-input-number id="number-ghost" variant="ghost" value="16"></fig-input-number>
      `;
    });

    const secondary = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = "var(--figma-color-bg-secondary)";
      document.body.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    });

    await expect(page.locator("#number-default")).toHaveCSS(
      "background-color",
      secondary,
    );
    await expect(page.locator("#number-ghost")).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );

    await page.locator("#number-ghost").hover();
    await expect(page.locator("#number-ghost")).toHaveCSS(
      "background-color",
      secondary,
    );
    await expect(page.locator("#number-ghost")).toHaveCSS("box-shadow", "none");
  });

  test("fig-input-number tabular uses tabular-nums on the inner input", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-number id="number-default" value="1111"></fig-input-number>
        <fig-input-number id="number-tabular" tabular value="1111"></fig-input-number>
        <fig-input-number id="number-tabular-off" tabular="false" value="1111"></fig-input-number>
      `;
    });

    await expect(page.locator("#number-tabular input")).toHaveCSS(
      "font-variant-numeric",
      "tabular-nums",
    );
    await expect(page.locator("#number-default input")).not.toHaveCSS(
      "font-variant-numeric",
      "tabular-nums",
    );
    await expect(page.locator("#number-tabular-off input")).not.toHaveCSS(
      "font-variant-numeric",
      "tabular-nums",
    );
  });
});

test.describe("split input accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-split-input"),
        customElements.whenDefined("fig-combo-input"),
        customElements.whenDefined("fig-input-text"),
        customElements.whenDefined("fig-button"),
        customElements.whenDefined("fig-dropdown"),
      ]);
    });
  });

  test("keeps fig-combo-input as a legacy alias", async ({ page }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-combo-input
          id="combo-alias"
          options="Inter, Roboto"
          value="Inter"
        ></fig-combo-input>
      `;
      await new Promise(requestAnimationFrame);
      const host = root.querySelector("#combo-alias");
      return {
        tagName: host?.tagName,
        value: host?.getAttribute("value"),
        controls: host?.querySelectorAll(":scope > .input-combo").length,
      };
    });

    expect(state).toEqual({
      tagName: "FIG-COMBO-INPUT",
      value: "Inter",
      controls: 1,
    });
  });

  test("matches manually entered values to native dropdown options", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-split-input
          id="split-native-match"
          options="Inter,Roboto"
          value="Inter"
        ></fig-split-input>
      `;
    });
    const host = page.locator("#split-native-match");
    const readSelection = () =>
      host.evaluate((element) => {
        const dropdown = element.querySelector("fig-dropdown");
        const select = dropdown?.querySelector("select");
        return {
          value: element.getAttribute("value"),
          selectorValue: dropdown?.getAttribute("value"),
          selectedValues: select
            ? Array.from(select.selectedOptions, (option) => option.value)
            : [],
        };
      });
    const typeValue = (value: string) =>
      host.evaluate((element: any, nextValue) => {
        const input = element.querySelector("fig-input-text");
        input.value = nextValue;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }, value);

    await expect.poll(readSelection).toEqual({
      value: "Inter",
      selectorValue: "Inter",
      selectedValues: ["Inter"],
    });

    await typeValue("Roboto");
    await expect.poll(readSelection).toEqual({
      value: "Roboto",
      selectorValue: "Roboto",
      selectedValues: ["Roboto"],
    });

    await typeValue("Custom");
    await expect.poll(readSelection).toEqual({
      value: "Custom",
      selectorValue: null,
      selectedValues: [],
    });

    await host.evaluate((element) => element.setAttribute("value", "Inter"));
    await expect.poll(readSelection).toEqual({
      value: "Inter",
      selectorValue: "Inter",
      selectedValues: ["Inter"],
    });
  });

  extendedTest("prefers fig-select when the editor component is registered", async ({
    page,
  }) => {
    await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
    const state = await page.evaluate(async () => {
      await customElements.whenDefined("fig-select");
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-split-input
          id="split-editor-select"
          options="Inter,Roboto"
          aria-label="Font family"
        ></fig-split-input>
      `;
      await new Promise(requestAnimationFrame);

      const host = root.querySelector("#split-editor-select");
      const events = [];
      for (const type of ["input", "change"]) {
        host?.addEventListener(type, (event) => {
          events.push({
            type: event.type,
            target: event.target?.tagName,
            detail: event.detail,
          });
        });
      }

      const select = host?.querySelector(
        ":scope > .input-combo > fig-select",
      );
      select
        ?.querySelector('fig-select-option[value="Roboto"]')
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));

      return {
        selectCount: host?.querySelectorAll(
          ":scope > .input-combo > fig-select",
        ).length,
        dropdownCount: host?.querySelectorAll("fig-dropdown").length,
        generated: select?.hasAttribute("data-fig-split-generated"),
        icon: select?.hasAttribute("icon"),
        variant: select?.getAttribute("variant"),
        menuAnchorIsHost: select?.menuAnchor === host,
        options: select?.querySelectorAll("fig-select-option").length,
        value: host?.getAttribute("value"),
        inputValue: host
          ?.querySelector("fig-input-text")
          ?.getAttribute("value"),
        events,
      };
    });

    expect(state).toEqual({
      selectCount: 1,
      dropdownCount: 0,
      generated: true,
      icon: true,
      variant: "input",
      menuAnchorIsHost: true,
      options: 2,
      value: "Roboto",
      inputValue: "Roboto",
      events: [
        {
          type: "input",
          target: "FIG-SPLIT-INPUT",
          detail: { value: "Roboto" },
        },
        {
          type: "change",
          target: "FIG-SPLIT-INPUT",
          detail: { value: "Roboto" },
        },
      ],
    });
  });

  extendedTest("matches manually entered values to editor select options", async ({
    page,
  }) => {
    await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
    await page.evaluate(async () => {
      await customElements.whenDefined("fig-select");
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-split-input
          id="split-editor-match"
          options="Inter,Roboto"
          value="Inter"
        ></fig-split-input>
      `;
      await new Promise(requestAnimationFrame);
    });
    const host = page.locator("#split-editor-match");
    const readSelection = () =>
      host.evaluate((element) => {
        const select = element.querySelector("fig-select");
        return {
          value: element.getAttribute("value"),
          selectorValue: select?.getAttribute("value"),
          selectedValues: Array.from(
            select?.querySelectorAll("fig-select-option[selected]") || [],
            (option) => option.getAttribute("value"),
          ),
        };
      });
    const typeValue = (value: string) =>
      host.evaluate((element: any, nextValue) => {
        const input = element.querySelector("fig-input-text");
        input.value = nextValue;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }, value);

    await expect.poll(readSelection).toEqual({
      value: "Inter",
      selectorValue: "Inter",
      selectedValues: ["Inter"],
    });

    await typeValue("Roboto");
    await expect.poll(readSelection).toEqual({
      value: "Roboto",
      selectorValue: "Roboto",
      selectedValues: ["Roboto"],
    });

    await typeValue("Custom");
    await expect.poll(readSelection).toEqual({
      value: "Custom",
      selectorValue: null,
      selectedValues: [],
    });
  });

  test("uses text by default and supports number inputs", async ({ page }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-split-input
          id="split-default"
          value="12"
          placeholder="Quantity"
          aria-label="Quantity"
          disabled
        ></fig-split-input>
        <fig-split-input
          id="split-number"
          type="number"
          value="16"
          options="8,16,24"
        ></fig-split-input>
        <fig-split-input id="split-fallback" type="unsupported"></fig-split-input>
      `;
      await new Promise(requestAnimationFrame);

      const defaultHost = root.querySelector("#split-default");
      const numberHost = root.querySelector("#split-number");
      const fallbackHost = root.querySelector("#split-fallback");
      const initial = {
        defaultText: defaultHost?.querySelectorAll("fig-input-text").length,
        defaultNumber: defaultHost?.querySelectorAll("fig-input-number").length,
        numberText: numberHost?.querySelectorAll("fig-input-text").length,
        numberNumber: numberHost?.querySelectorAll("fig-input-number").length,
        fallbackText: fallbackHost?.querySelectorAll("fig-input-text").length,
      };

      defaultHost?.setAttribute("type", "number");
      const replacement = defaultHost?.querySelector("fig-input-number");
      const switched = {
        text: defaultHost?.querySelectorAll("fig-input-text").length,
        number: defaultHost?.querySelectorAll("fig-input-number").length,
        value: replacement?.getAttribute("value"),
        placeholder: replacement?.getAttribute("placeholder"),
        label: replacement?.getAttribute("aria-label"),
        disabled: replacement?.hasAttribute("disabled"),
      };

      defaultHost?.removeAttribute("type");
      return {
        initial,
        switched,
        restoredText: defaultHost?.querySelectorAll("fig-input-text").length,
      };
    });

    expect(state).toEqual({
      initial: {
        defaultText: 1,
        defaultNumber: 0,
        numberText: 0,
        numberNumber: 1,
        fallbackText: 1,
      },
      switched: {
        text: 0,
        number: 1,
        value: "12",
        placeholder: "Quantity",
        label: "Quantity",
        disabled: true,
      },
      restoredText: 1,
    });
  });

  test("full expands to the available width", async ({ page }) => {
    const widths = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="split-width-container" style="width: 400px">
          <fig-split-input id="split-full" full></fig-split-input>
          <fig-split-input id="split-default"></fig-split-input>
        </div>
      `;
      await new Promise(requestAnimationFrame);
      return {
        container: root
          .querySelector("#split-width-container")
          ?.getBoundingClientRect().width,
        full: root.querySelector("#split-full")?.getBoundingClientRect().width,
        default: root
          .querySelector("#split-default")
          ?.getBoundingClientRect().width,
      };
    });

    expect(widths.container).toBe(400);
    expect(widths.full).toBe(400);
    expect(widths.default).toBeLessThan(400);
  });

  test("forwards accessible name and state to generated controls", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <p id="combo-help">Choose or enter a font.</p>
        <fig-split-input
          id="combo"
          options="Inter, Roboto"
          placeholder="Font"
          aria-label="Font family"
          aria-describedby="combo-help"
          aria-required="true"
        ></fig-split-input>
      `;
    });
    await page.waitForTimeout(100);

    const state = await page.locator("#combo").evaluate((host) => {
      const input = host.querySelector("fig-input-text input");
      const button = host.querySelector('fig-button[type="select"]');
      const chevron = button?.querySelector(':scope > fig-icon[name="chevron"]');
      const dropdown = host.querySelector("fig-dropdown select");
      return {
        inputLabel: input?.getAttribute("aria-label"),
        inputDescribedBy: input?.getAttribute("aria-describedby"),
        inputRequired: input?.getAttribute("aria-required"),
        selectButtons: host.querySelectorAll('fig-button[type="select"]').length,
        buttonVariant: button?.getAttribute("variant"),
        buttonIcon: button?.hasAttribute("icon"),
        chevronSize: chevron?.getAttribute("size"),
        chevronSlot: chevron?.getAttribute("slot"),
        generatedChevrons: button?.querySelectorAll(
          'fig-icon[data-generated="select-chevron"]',
        ).length,
        nativeButtonInSelect: Boolean(button?.querySelector(":scope > button")),
        dropdownLabel: dropdown?.getAttribute("aria-label"),
      };
    });

    expect(state).toEqual({
      inputLabel: "Font family",
      inputDescribedBy: "combo-help",
      inputRequired: "true",
      selectButtons: 1,
      buttonVariant: "input",
      buttonIcon: true,
      chevronSize: "small",
      chevronSlot: "append",
      generatedChevrons: 0,
      nativeButtonInSelect: false,
      dropdownLabel: "Font family options",
    });

    await page.locator("#combo fig-dropdown select").evaluate((select) => {
      const el = select as HTMLSelectElement & { showPicker?: () => void };
      el.showPicker = () => {
        el.dataset.showPickerCalled = "true";
      };
    });
    await page.locator("#combo fig-dropdown select").focus();
    await expect
      .poll(() =>
        page.locator("#combo").evaluate((host) => {
          const dropdownSelect = host.querySelector("fig-dropdown select");
          const button = host.querySelector('fig-button[type="select"]');
          return {
            selectFocused: document.activeElement === dropdownSelect,
            buttonFocused: document.activeElement === button,
          };
        }),
      )
      .toEqual({ selectFocused: true, buttonFocused: false });
    await page.keyboard.press("Enter");
    await expect(page.locator("#combo fig-dropdown select")).toHaveAttribute(
      "data-show-picker-called",
      "true",
    );

    const focusRing = await page
      .locator('#combo fig-button[type="select"]')
      .evaluate((button) => {
        const style = getComputedStyle(button);
        return {
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
        };
      });
    expect(focusRing).toEqual({
      outlineStyle: "solid",
      outlineWidth: "1px",
    });
  });

  test("broadcasts dropdown input and change from the split input host only", async ({
    page,
  }) => {
    const events = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-split-input
          id="combo-events"
          options="Inter, Roboto"
          value="Inter"
        ></fig-split-input>
      `;
      await new Promise(requestAnimationFrame);

      const received = [];
      for (const type of ["input", "change"]) {
        root.addEventListener(type, (event) => {
          received.push({
            type: event.type,
            target: event.target?.tagName,
            detail: event.detail,
          });
        });
      }

      const select = root.querySelector("#combo-events fig-dropdown select");
      select.value = "Roboto";
      select.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      select.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
      return received;
    });

    expect(events).toEqual([
      {
        type: "input",
        target: "FIG-SPLIT-INPUT",
        detail: { value: "Roboto" },
      },
      {
        type: "change",
        target: "FIG-SPLIT-INPUT",
        detail: { value: "Roboto" },
      },
    ]);
  });
});

test.describe("field accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-button"),
        customElements.whenDefined("fig-field"),
        customElements.whenDefined("fig-input-fill"),
        customElements.whenDefined("fig-input-text"),
        customElements.whenDefined("fig-image"),
        customElements.whenDefined("fig-popup"),
      ]);
    });
  });

  test("fig-field associates labels with inner native controls or composite hosts", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-field id="text-field">
          <label>Name</label>
          <fig-input-text></fig-input-text>
        </fig-field>
        <fig-field id="image-field">
          <label>Preview</label>
          <fig-image alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="></fig-image>
        </fig-field>
      `;
    });
    await page.waitForTimeout(100);

    const textAssociation = await page.locator("#text-field").evaluate((field) => {
      const label = field.querySelector("label");
      const input = field.querySelector("fig-input-text input");
      return {
        labelId: label?.id || null,
        labelFor: label?.getAttribute("for"),
        inputId: input?.id || null,
        inputLabelledBy: input?.getAttribute("aria-labelledby"),
      };
    });

    expect(textAssociation.labelId).toBeTruthy();
    expect(textAssociation.inputId).toBeTruthy();
    expect(textAssociation.labelFor).toBe(textAssociation.inputId);
    expect(textAssociation.inputLabelledBy).toBe(textAssociation.labelId);

    const imageAssociation = await page.locator("#image-field").evaluate((field) => {
      const label = field.querySelector("label");
      const input = field.querySelector("fig-image");
      return {
        labelId: label?.id || null,
        labelFor: label?.getAttribute("for"),
        hostLabelledBy: input?.getAttribute("aria-labelledby"),
      };
    });

    expect(imageAssociation.labelId).toBeTruthy();
    expect(imageAssociation.labelFor).toBeNull();
    expect(imageAssociation.hostLabelledBy).toBe(imageAssociation.labelId);
  });

  test("fig-field supports accessory slots and legacy trailing icon buttons", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-field id="plain-field" style="width:320px">
          <label>Fill</label>
          <fig-input-fill value='{"type":"solid","color":"#667eea"}'></fig-input-fill>
        </fig-field>
        <fig-field id="primary-icon-field" style="width:320px">
          <label>Action</label>
          <fig-button icon aria-label="Action"><fig-icon name="add"></fig-icon></fig-button>
        </fig-field>
        <fig-field id="secondary-accessory-field" style="width:320px">
          <label>Fill</label>
          <fig-input-fill value='{"type":"solid","color":"#667eea"}'></fig-input-fill>
          <fig-button icon variant="secondary" aria-label="Action"><fig-icon name="add"></fig-icon></fig-button>
        </fig-field>
        <fig-field id="ghost-accessory-field" style="width:320px">
          <label>Fill</label>
          <fig-input-fill value='{"type":"solid","color":"#667eea"}'></fig-input-fill>
          <fig-button icon variant="ghost" aria-label="Action"><fig-icon name="add"></fig-icon></fig-button>
        </fig-field>
        <fig-field id="slotted-accessory-field" style="width:320px">
          <fig-icon slot="leading" name="drag-handle" size="small"></fig-icon>
          <label>Name</label>
          <fig-input-text value="Layer"></fig-input-text>
          <fig-button slot="trailing" icon variant="ghost" aria-label="Reset"><fig-icon name="reset"></fig-icon></fig-button>
        </fig-field>
      `;
    });

    const layout = await page.evaluate(() => {
      const measure = (id: string) => {
        const field = document.querySelector(id);
        const input = field?.querySelector("fig-input-text, fig-input-fill");
        const button = field?.querySelector("fig-button");
        const leading = field?.querySelector('[slot="leading"]');
        if (!field) throw new Error(`Missing ${id}`);
        const fieldStyle = getComputedStyle(field);
        const fieldBox = field.getBoundingClientRect();
        const labelBox = field.querySelector("label")?.getBoundingClientRect();
        const inputBox = input?.getBoundingClientRect();
        const buttonBox = button?.getBoundingClientRect();
        return {
          areas: fieldStyle.gridTemplateAreas,
          columns: fieldStyle.gridTemplateColumns
            .split(" ")
            .map((value) => parseFloat(value)),
          inputArea: input ? getComputedStyle(input).gridArea : null,
          buttonArea: button ? getComputedStyle(button).gridArea : null,
          leadingArea: leading ? getComputedStyle(leading).gridArea : null,
          labelWidth: labelBox?.width ?? null,
          inputLeft: inputBox?.left ?? null,
          gap:
            inputBox && buttonBox ? buttonBox.left - inputBox.right : null,
          rightPad: buttonBox ? fieldBox.right - buttonBox.right : null,
        };
      };
      return {
        plain: measure("#plain-field"),
        primaryIcon: measure("#primary-icon-field"),
        secondary: measure("#secondary-accessory-field"),
        ghost: measure("#ghost-accessory-field"),
        slotted: measure("#slotted-accessory-field"),
      };
    });

    expect(layout.plain.areas).toBe('"leading label input pad"');
    expect(layout.plain.inputArea).toBe("input");
    expect(layout.plain.columns).toHaveLength(4);
    expect(layout.plain.columns.at(-1)).toBeCloseTo(16, 5);
    expect(layout.primaryIcon.areas).toBe('"leading label input pad"');
    expect(layout.primaryIcon.buttonArea).toBe("input");
    expect(layout.primaryIcon.columns).toHaveLength(4);
    expect(layout.primaryIcon.columns.at(-1)).toBeCloseTo(16, 5);
    expect(layout.secondary.areas).toBe('"leading label input pad"');
    expect(layout.secondary.columns).toEqual(layout.plain.columns);
    expect(layout.secondary.inputArea).toBe("input");
    expect(layout.secondary.buttonArea).toBe("input");
    expect(layout.secondary.labelWidth).toBeCloseTo(
      layout.plain.labelWidth ?? 0,
      5,
    );
    expect(layout.secondary.inputLeft).toBeCloseTo(
      layout.plain.inputLeft ?? 0,
      5,
    );
    expect(layout.secondary.gap).toBeCloseTo(4, 5);
    expect(layout.secondary.rightPad).toBeCloseTo(16, 5);
    expect(layout.ghost.columns).toEqual(layout.plain.columns);
    expect(layout.ghost.buttonArea).toBe("input");
    expect(layout.ghost.labelWidth).toBeCloseTo(layout.plain.labelWidth ?? 0, 5);
    expect(layout.ghost.inputLeft).toBeCloseTo(layout.plain.inputLeft ?? 0, 5);
    expect(layout.ghost.gap).toBeCloseTo(4, 5);
    expect(layout.ghost.rightPad).toBeCloseTo(12, 5);
    expect(layout.slotted.areas).toBe('"leading label input pad"');
    expect(layout.slotted.leadingArea).toBe("leading");
    expect(layout.slotted.inputArea).toBe("input");
    expect(layout.slotted.buttonArea).toBe("input");
    expect(layout.slotted.gap).toBeCloseTo(4, 5);
    expect(layout.slotted.rightPad).toBeCloseTo(12, 5);

    const association = await page
      .locator("#slotted-accessory-field")
      .evaluate((field) => {
        const label = field.querySelector("label");
        const input = field.querySelector("fig-input-text input");
        return {
          labelFor: label?.getAttribute("for"),
          inputId: input?.id,
        };
      });
    expect(association.labelFor).toBe(association.inputId);
  });

  test("fig-field shows a tooltip for labels inserted after connection", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-field id="dynamic-label-field" style="width: 140px;">
          <fig-input-text></fig-input-text>
        </fig-field>
      `;
    });
    await page.waitForTimeout(50);

    await page.evaluate(() => {
      const field = document.querySelector("#dynamic-label-field");
      const input = field?.querySelector("fig-input-text");
      if (!field || !input) throw new Error("Missing dynamic field");
      const label = document.createElement("label");
      label.textContent = "A very long field label that should truncate";
      field.insertBefore(label, input);
    });

    const label = page.locator("#dynamic-label-field > label");
    await expect
      .poll(() =>
        label.evaluate((node) => node.scrollWidth > node.clientWidth),
      )
      .toBe(true);

    await label.hover();
    await expect(
      page.locator('dialog[is="fig-popup"][data-tooltip-managed]'),
    ).toHaveCount(1);
  });
});

test.describe("content layout", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
  });

  test("fig-content adds inline gutters only when padding is enabled", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-content id="content-empty" padding></fig-content>
        <fig-content id="content-text">Text</fig-content>
        <fig-content id="content-text-padded" padding>Text</fig-content>
        <fig-content id="content-default"><span>Default</span></fig-content>
        <fig-content id="content-padded" padding><span>Padded</span></fig-content>
        <fig-content id="content-padding-false" padding="false"><span>False</span></fig-content>
        <fig-content id="content-padding-none" padding="none"><span>None</span></fig-content>
      `;
    });

    const padding = await page.evaluate(() => {
      const read = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`Missing ${selector}`);
        const style = getComputedStyle(element);
        return {
          top: style.paddingTop,
          left: style.paddingLeft,
          right: style.paddingRight,
        };
      };
      return {
        empty: read("#content-empty"),
        text: read("#content-text"),
        textPadded: read("#content-text-padded"),
        default: read("#content-default"),
        padded: read("#content-padded"),
        disabled: read("#content-padding-false"),
        none: read("#content-padding-none"),
      };
    });

    expect(padding.empty).toEqual({ top: "0px", left: "0px", right: "0px" });
    expect(padding.text).toEqual(padding.empty);
    expect(padding.textPadded).toEqual({ top: "0px", left: "16px", right: "16px" });
    expect(padding.default).toEqual({ top: "12px", left: "0px", right: "0px" });
    expect(padding.padded).toEqual({ top: "12px", left: "16px", right: "16px" });
    expect(padding.disabled).toEqual({ top: "12px", left: "0px", right: "0px" });
    expect(padding.none).toEqual({ top: "0px", left: "0px", right: "0px" });
  });

  test("adjacent horizontal fig-stack fields compact only their shared gutters", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-stack id="paired-fields" style="width:400px">
          <fig-field direction="vertical" style="flex:1"><label>First</label><fig-input-text full></fig-input-text></fig-field>
          <fig-field direction="vertical" style="flex:1"><label>Last</label><fig-input-text full></fig-input-text></fig-field>
        </fig-stack>
        <fig-stack id="mixed-fields" style="width:400px">
          <fig-field direction="vertical" style="flex:1"><label>First</label><fig-input-text full></fig-input-text></fig-field>
          <span>Between</span>
          <fig-field direction="vertical" style="flex:1"><label>Last</label><fig-input-text full></fig-input-text></fig-field>
        </fig-stack>
        <fig-field id="standalone-field" direction="vertical" style="width:200px">
          <label>Name</label><fig-input-text full></fig-input-text>
        </fig-field>
      `;
    });

    const gutters = await page.evaluate(() => {
      const columns = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`Missing ${selector}`);
        return getComputedStyle(element).gridTemplateColumns
          .split(" ")
          .map((value) => parseFloat(value));
      };
      return {
        first: columns("#paired-fields > fig-field:first-child"),
        last: columns("#paired-fields > fig-field:last-child"),
        mixedFirst: columns("#mixed-fields > fig-field:first-child"),
        mixedLast: columns("#mixed-fields > fig-field:last-child"),
        standalone: columns("#standalone-field"),
        gap: getComputedStyle(
          document.querySelector("#paired-fields")!,
        ).columnGap,
      };
    });

    expect(gutters.first[0]).toBeCloseTo(16, 5);
    expect(gutters.first.at(-1)).toBeCloseTo(4, 5);
    expect(gutters.last[0]).toBeCloseTo(4, 5);
    expect(gutters.last.at(-1)).toBeCloseTo(16, 5);
    expect(gutters.gap).toBe("8px");
    expect(gutters.mixedFirst[0]).toBeCloseTo(16, 5);
    expect(gutters.mixedFirst.at(-1)).toBeCloseTo(16, 5);
    expect(gutters.mixedLast[0]).toBeCloseTo(16, 5);
    expect(gutters.mixedLast.at(-1)).toBeCloseTo(16, 5);
    expect(gutters.standalone[0]).toBeCloseTo(16, 5);
    expect(gutters.standalone.at(-1)).toBeCloseTo(16, 5);
  });

  test("fig-stack lays out horizontal, vertical, and grid directions", async ({
    page,
  }) => {
    const layout = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-stack id="h"><span>A</span><span>B</span></fig-stack>
        <fig-stack id="v" direction="vertical" gap="4" align="center"><span>A</span></fig-stack>
        <fig-stack id="g" direction="grid" columns="3" gap="0" style="width:300px">
          <span>A</span><span>B</span><span>C</span>
        </fig-stack>
        <fig-stack id="g2" direction="grid" columns="80px 1fr"><span>A</span></fig-stack>
      `;
      const style = (id: string) => getComputedStyle(document.getElementById(id)!);
      const h = style("h");
      const v = style("v");
      const g = style("g");
      return {
        defined: !!customElements.get("fig-stack"),
        h: { display: h.display, direction: h.flexDirection, align: h.alignItems, gap: h.columnGap },
        v: { direction: v.flexDirection, align: v.alignItems, gap: v.rowGap },
        g: { display: g.display, columns: g.gridTemplateColumns },
        g2: style("g2").gridTemplateColumns.split(" ")[0],
      };
    });

    expect(layout.defined).toBe(true);
    expect(layout.h).toEqual({ display: "flex", direction: "row", align: "center", gap: "8px" });
    expect(layout.v).toEqual({ direction: "column", align: "center", gap: "24px" });
    expect(layout.g.display).toBe("grid");
    expect(layout.g.columns).toBe("100px 100px 100px");
    expect(layout.g2).toBe("80px");

    const cleared = await page.evaluate(() => {
      const v = document.getElementById("v")!;
      v.removeAttribute("gap");
      return v.style.getPropertyValue("--fig-stack-gap");
    });
    expect(cleared).toBe("");
  });
});

test.describe("slider accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-slider"),
        customElements.whenDefined("fig-input-number"),
      ]);
    });
  });

  test("fig-slider hides steppers on its internal number input", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-slider id="slider" value="50"></fig-slider>`;
    });

    const number = page.locator("#slider > fig-input-number");
    await expect(number).toHaveAttribute("steppers", "false");
    await expect(number.locator(".fig-steppers")).toHaveCount(0);
  });

  test("fig-slider labels the keyboard-operable control", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="text-slider" value="50" min="0" max="100" units="%" aria-label="Opacity"></fig-slider>
        <fig-slider id="range-slider" text="false" value="12" min="0" max="24" aria-label="Frames"></fig-slider>
        <fig-slider id="default-range" aria-label="Default range"></fig-slider>
        <fig-slider id="custom-range" min="10" max="30" aria-label="Custom range"></fig-slider>
      `;
    });
    await page.waitForTimeout(100);

    const textSliderState = await page.locator("#text-slider").evaluate((host) => {
      const range = host.querySelector('input[type="range"]');
      const number = host.querySelector("fig-input-number input");
      return {
        rangeHidden: range?.getAttribute("aria-hidden"),
        rangeLabel: range?.getAttribute("aria-label"),
        rangeTabIndex: range?.getAttribute("tabindex"),
        numberLabel: number?.getAttribute("aria-label"),
        numberRole: number?.getAttribute("role"),
        numberValueText: number?.getAttribute("aria-valuetext"),
      };
    });

    expect(textSliderState).toEqual({
      rangeHidden: null,
      rangeLabel: "Opacity",
      rangeTabIndex: "-1",
      numberLabel: "Opacity",
      numberRole: "spinbutton",
      numberValueText: "50%",
    });

    await page.locator("#text-slider").evaluate((host) => {
      host.focus();
    });
    await expect
      .poll(() =>
        page.locator("#text-slider").evaluate((host) => {
          return host.querySelector("fig-input-number input") === document.activeElement;
        }),
      )
      .toBe(true);

    const rangeSliderState = await page.locator("#range-slider").evaluate((host) => {
      const range = host.querySelector('input[type="range"]');
      return {
        rangeHidden: range?.getAttribute("aria-hidden"),
        rangeLabel: range?.getAttribute("aria-label"),
        rangeValueNow: range?.getAttribute("aria-valuenow"),
      };
    });

    expect(rangeSliderState).toEqual({
      rangeHidden: null,
      rangeLabel: "Frames",
      rangeValueNow: "12",
    });

    const defaultRangeState = await page.locator("#default-range").evaluate((host) => {
      const range = host.querySelector('input[type="range"]');
      const number = host.querySelector("fig-input-number input");
      return {
        hostValue: host.getAttribute("value"),
        rangeValue: (range as HTMLInputElement | null)?.value,
        rangeValueNow: range?.getAttribute("aria-valuenow"),
        numberValue: (number as HTMLInputElement | null)?.value,
      };
    });
    expect(defaultRangeState).toEqual({
      hostValue: "50",
      rangeValue: "50",
      rangeValueNow: "50",
      numberValue: "50",
    });

    const customRangeState = await page.locator("#custom-range").evaluate((host) => {
      const range = host.querySelector('input[type="range"]');
      const number = host.querySelector("fig-input-number input");
      return {
        hostValue: host.getAttribute("value"),
        rangeValue: (range as HTMLInputElement | null)?.value,
        numberValue: (number as HTMLInputElement | null)?.value,
      };
    });
    expect(customRangeState).toEqual({
      hostValue: "20",
      rangeValue: "20",
      numberValue: "20",
    });
  });

  test("fig-slider forwards disabled to its internal controls", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="slider" disabled value="50"></fig-slider>
      `;
    });

    const readState = () =>
      page.locator("#slider").evaluate((host) => {
        const range = host.querySelector('input[type="range"]');
        const number = host.querySelector("fig-input-number");
        const numberInput = number?.querySelector("input");
        return {
          rangeDisabled: (range as HTMLInputElement | null)?.disabled,
          numberDisabledAttribute: number?.hasAttribute("disabled"),
          numberInputDisabled: (numberInput as HTMLInputElement | null)?.disabled,
        };
      });

    expect(await readState()).toEqual({
      rangeDisabled: true,
      numberDisabledAttribute: true,
      numberInputDisabled: true,
    });

    await page.locator("#slider").evaluate((host) => {
      host.removeAttribute("disabled");
    });

    expect(await readState()).toEqual({
      rangeDisabled: false,
      numberDisabledAttribute: false,
      numberInputDisabled: false,
    });
  });

  test("fig-slider text input updates the range value", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="slider" value="50" min="0" max="100" aria-label="Opacity"></fig-slider>
      `;
      const slider = root.querySelector("#slider");
      slider?.addEventListener("input", (event) => {
        slider.setAttribute(
          "data-last-input",
          String((event as CustomEvent).detail),
        );
      });
    });
    await page.waitForTimeout(100);

    await page.locator("#slider fig-input-number input").fill("75");

    await expect
      .poll(() =>
        page.locator("#slider").evaluate((host) => {
          const range = host.querySelector('input[type="range"]') as HTMLInputElement | null;
          const number = host.querySelector("fig-input-number");
          const numberInput = number?.querySelector("input") as HTMLInputElement | null;
          return {
            hostValue: host.getAttribute("value"),
            rangeValue: range?.value,
            numberValue: number?.getAttribute("value"),
            numberInputValue: numberInput?.value,
            lastInput: host.getAttribute("data-last-input"),
          };
        }),
      )
      .toEqual({
        hostValue: "75",
        rangeValue: "75",
        numberValue: "75",
        numberInputValue: "75",
        lastInput: "75",
      });
  });

  test("fig-slider types pass resolved values through to the number input", async ({
    page,
  }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const cases = [
        { type: "range", value: "42", fallback: "50", attrs: 'min="0" max="100"' },
        { type: "hue", value: "180", fallback: "0", attrs: 'min="0" max="360"' },
        { type: "delta", value: "0.08", fallback: "0.08", attrs: 'min="-2" max="2" default="0.08" step="0.01"' },
        { type: "stepper", value: "50", fallback: "0", attrs: 'min="0" max="100" step="25"' },
        { type: "opacity", value: "75", fallback: "0", attrs: 'min="0" max="100"' },
      ];
      root.innerHTML = cases
        .flatMap(({ type, value, attrs }) => [
          `<fig-slider id="${type}-valued" type="${type}" value="${value}" ${attrs} text="true"></fig-slider>`,
          `<fig-slider id="${type}-fallback" type="${type}" ${attrs} text="true"></fig-slider>`,
        ])
        .join("");

      const read = (id: string) => {
        const host = root.querySelector(`#${id}`) as HTMLElement | null;
        const number = host?.querySelector("fig-input-number") as
          | (HTMLElement & { value: string | number })
          | null;
        const input = number?.querySelector("input") as HTMLInputElement | null;
        return {
          hostValue: host?.getAttribute("value"),
          numberAttribute: number?.getAttribute("value"),
          inputValue: input?.value,
        };
      };

      return Object.fromEntries(
        cases.map(({ type, value, fallback }) => [
          type,
          {
            valued: read(`${type}-valued`),
            fallback: read(`${type}-fallback`),
            expectedValue: value,
            expectedFallback: fallback,
          },
        ]),
      );
    });

    for (const [type, result] of Object.entries(state)) {
      const typed = result as {
        valued: { hostValue: string; numberAttribute: string; inputValue: string };
        fallback: { hostValue: string; numberAttribute: string; inputValue: string };
        expectedValue: string;
        expectedFallback: string;
      };
      expect(typed.valued, type).toEqual({
        hostValue: typed.expectedValue,
        numberAttribute: typed.expectedValue,
        inputValue: typed.expectedValue,
      });
      expect(typed.fallback, type).toEqual({
        hostValue: typed.expectedFallback,
        numberAttribute: typed.expectedFallback,
        inputValue: typed.expectedFallback,
      });
    }
  });

  test("fig-slider opacity defaults to the icon color", async ({ page }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="default-opacity" type="opacity"></fig-slider>
        <fig-slider id="custom-opacity" type="opacity" color="#0D99FF"></fig-slider>
      `;

      return {
        defaultColor: (root.querySelector("#default-opacity") as HTMLElement)
          .style.getPropertyValue("--color"),
        customColor: (root.querySelector("#custom-opacity") as HTMLElement)
          .style.getPropertyValue("--color"),
      };
    });

    expect(state).toEqual({
      defaultColor: "var(--figma-color-icon)",
      customColor: "#0D99FF",
    });
  });

  test("fig-slider delta fill stays within the track when default equals an edge", async ({
    page,
  }) => {
    const geometry = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider
          id="delta-min"
          type="delta"
          value="0.75"
          default="0"
          min="0"
          max="5"
          step="0.25"
          text="false"
          variant="classic"
          style="width: 200px"
        ></fig-slider>
        <fig-slider
          id="delta-max"
          type="delta"
          value="4.25"
          default="5"
          min="0"
          max="5"
          step="0.25"
          text="false"
          variant="classic"
          style="width: 200px"
        ></fig-slider>
      `;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );

      const firstSlider = root.querySelector("#delta-min") as HTMLElement;
      const probe = document.createElement("span");
      probe.style.cssText =
        "position:absolute;width:var(--slider-height);height:0";
      firstSlider.append(probe);
      const thumbSize = probe.getBoundingClientRect().width;
      probe.remove();

      const read = (id: string) => {
        const slider = root.querySelector(`#${id}`) as HTMLElement;
        const container = slider.querySelector(
          ".fig-slider-input-container",
        ) as HTMLElement;
        const fill = getComputedStyle(container, "::before");
        const containerWidth = container.getBoundingClientRect().width;
        const complete = Number(
          getComputedStyle(slider).getPropertyValue("--slider-complete"),
        );
        const left = parseFloat(fill.left);
        const width = parseFloat(fill.width);
        return {
          left,
          right: left + width,
          containerWidth,
          expectedLeft: complete * (containerWidth - thumbSize),
          expectedRight:
          thumbSize +
            complete * (containerWidth - thumbSize),
        };
      };

      return {
        min: read("delta-min"),
        max: read("delta-max"),
      };
    });

    expect(geometry.min.left).toBe(0);
    expect(geometry.min.right).toBeCloseTo(
      geometry.min.expectedRight,
      1,
    );
    expect(geometry.max.left).toBeCloseTo(geometry.max.expectedLeft, 1);
    expect(geometry.max.right).toBeCloseTo(geometry.max.containerWidth, 1);
  });

  test("fig-slider delta default tick follows the native thumb axis", async ({
    page,
  }) => {
    const positions = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const cases = [
        { id: "min", value: 2, defaultValue: 0 },
        { id: "center-left", value: 1, defaultValue: 2.5 },
        { id: "center-right", value: 4, defaultValue: 2.5 },
        { id: "max", value: 3, defaultValue: 5 },
      ];
      root.innerHTML = cases
        .map(
          ({ id, value, defaultValue }) => `
            <fig-slider
              id="delta-tick-${id}"
              type="delta"
              value="${value}"
              default="${defaultValue}"
              min="0"
              max="5"
              text="false"
              variant="classic"
              style="width: 200px"
            ></fig-slider>
          `,
        )
        .join("");
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );

      return cases.map(({ id, defaultValue }) => {
        const slider = root.querySelector(
          `#delta-tick-${id}`,
        ) as HTMLElement;
        const container = slider.querySelector(
          ".fig-slider-input-container",
        ) as HTMLElement;
        const marker = slider.querySelector("datalist option") as HTMLElement;
        const probe = document.createElement("span");
        probe.style.cssText =
          "position:absolute;width:var(--slider-height);height:0";
        slider.append(probe);
        const thumbSize = probe.getBoundingClientRect().width;
        probe.remove();
        const containerRect = container.getBoundingClientRect();
        const markerRect = marker.getBoundingClientRect();
        return {
          id,
          actual: markerRect.left + markerRect.width / 2,
          expected:
            containerRect.left +
            thumbSize / 2 +
            (defaultValue / 5) * (containerRect.width - thumbSize),
        };
      });
    });

    for (const position of positions) {
      expect(position.actual, position.id).toBeCloseTo(position.expected, 1);
    }
  });

  test("fig-slider stepper emphasizes the default tick in both themes", async ({ page }) => {
    await page.locator("#fixture-root").evaluate(root => {
      root.innerHTML = '<fig-slider type="stepper" value="100" default="50" step="25" text="true"></fig-slider>';
    });
    const slider = page.locator("fig-slider");
    const ticks = slider.locator('datalist[data-generated="slider-stepper"] option');
    await expect(ticks).toHaveCount(5);
    for (const scheme of ["light", "dark"]) {
      await slider.evaluate((el, scheme) => el.style.colorScheme = scheme, scheme);
      const token = scheme === "light" ? "--figma-color-icon" : "--figma-color-icon-onbrand-secondary";
      const expected = await slider.evaluate((el, token) => {
        const sample = document.createElement("span");
        sample.style.color = `var(${token})`;
        el.append(sample);
        const color = getComputedStyle(sample).color;
        sample.remove();
        return color;
      }, token);
      await expect(ticks.nth(2)).toHaveCSS("background-color", expected);
      await expect(ticks.first()).not.toHaveCSS("background-color", expected);
      if (scheme === "light") {
        const shadows = await ticks.evaluateAll(options => options.map(o => getComputedStyle(o).boxShadow));
        for (const shadow of shadows) expect(shadow).toMatch(/^none$|^rgba\(0, 0, 0, 0\)/);
      }
    }
  });

  test("fig-slider stepper ticks use symmetric track insets", async ({
    page,
  }) => {
    const insets = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider
          type="stepper"
          value="50"
          default="50"
          min="0"
          max="100"
          step="25"
          text="false"
          style="width: 200px"
        ></fig-slider>
      `;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );

      const container = root.querySelector(
        ".fig-slider-input-container",
      ) as HTMLElement;
      const options = container.querySelectorAll("datalist option");
      const containerRect = container.getBoundingClientRect();
      const firstRect = options[0].getBoundingClientRect();
      const lastRect = options[options.length - 1].getBoundingClientRect();
      return {
        left: firstRect.left + firstRect.width / 2 - containerRect.left,
        right:
          containerRect.right - (lastRect.left + lastRect.width / 2),
      };
    });

    expect(insets.left).toBeCloseTo(insets.right, 1);
  });

  test("fig-slider ignores invalid defaults and keeps runtime defaults in range", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="delta-high" type="delta" default="200" min="-10" max="10"></fig-slider>
        <fig-slider id="delta-positive" type="delta" default="30" min="10" max="20"></fig-slider>
        <fig-slider id="delta-valid" type="delta" default="5" min="-10" max="10"></fig-slider>
        <fig-slider id="delta-invalid" type="delta" default="nope" min="-10" max="10"></fig-slider>
        <fig-slider id="stepper-off-step" type="stepper" value="40" default="35" min="0" max="100" step="10"></fig-slider>
        <fig-slider id="range-high" type="range" value="50" default="200" min="0" max="100"></fig-slider>
      `;
      await new Promise(requestAnimationFrame);

      type Slider = HTMLElement & { defaultValue: number };
      const read = (id: string) => {
        const slider = root.querySelector(`#${id}`) as Slider;
        const defaultOption = slider.querySelector("datalist option[default]");
        return {
          authoredDefault: slider.getAttribute("default"),
          resolvedDefault: slider.defaultValue,
          cssDefault: slider.style.getPropertyValue("--default"),
          defaultTick: defaultOption?.getAttribute("value") ?? null,
        };
      };

      const initial = Object.fromEntries(
        [
          "delta-high",
          "delta-positive",
          "delta-valid",
          "delta-invalid",
          "stepper-off-step",
          "range-high",
        ].map((id) => [id, read(id)]),
      );

      const dynamic = root.querySelector("#delta-valid") as Slider;
      const normalizationEvents: string[] = [];
      for (const type of ["input", "change"]) {
        dynamic.addEventListener(type, () => normalizationEvents.push(type));
      }
      dynamic.setAttribute("default", "20");
      const invalidDefault = read("delta-valid");
      dynamic.setAttribute("min", "8");
      const rangeExcludesZero = read("delta-valid");
      dynamic.setAttribute("max", "30");
      const expandedRange = read("delta-valid");

      const stepper = root.querySelector("#stepper-off-step") as Slider;
      stepper.setAttribute("default", "20");
      const validStep = read("stepper-off-step");
      stepper.setAttribute("step", "30");
      const invalidatedStep = read("stepper-off-step");

      return {
        initial,
        dynamic: {
          invalidDefault,
          rangeExcludesZero,
          expandedRange,
          validStep,
          invalidatedStep,
        },
        normalizationEvents,
      };
    });

    expect(state.initial).toEqual({
      "delta-high": {
        authoredDefault: "200",
        resolvedDefault: 0,
        cssDefault: "0.5",
        defaultTick: "0",
      },
      "delta-positive": {
        authoredDefault: "30",
        resolvedDefault: 10,
        cssDefault: "0",
        defaultTick: "10",
      },
      "delta-valid": {
        authoredDefault: "5",
        resolvedDefault: 5,
        cssDefault: "0.75",
        defaultTick: "5",
      },
      "delta-invalid": {
        authoredDefault: "nope",
        resolvedDefault: 0,
        cssDefault: "0.5",
        defaultTick: "0",
      },
      "stepper-off-step": {
        authoredDefault: "35",
        resolvedDefault: 0,
        cssDefault: "0",
        defaultTick: "0",
      },
      "range-high": {
        authoredDefault: "200",
        resolvedDefault: 0,
        cssDefault: "0",
        defaultTick: null,
      },
    });
    expect(state.dynamic).toEqual({
      invalidDefault: {
        authoredDefault: "20",
        resolvedDefault: 0,
        cssDefault: "0.5",
        defaultTick: "0",
      },
      rangeExcludesZero: {
        authoredDefault: "20",
        resolvedDefault: 8,
        cssDefault: "0",
        defaultTick: "8",
      },
      expandedRange: {
        authoredDefault: "20",
        resolvedDefault: 20,
        cssDefault: `${12 / 22}`,
        defaultTick: "20",
      },
      validStep: {
        authoredDefault: "20",
        resolvedDefault: 20,
        cssDefault: "0.2",
        defaultTick: "20",
      },
      invalidatedStep: {
        authoredDefault: "20",
        resolvedDefault: 0,
        cssDefault: "0",
        defaultTick: "0",
      },
    });
    expect(state.normalizationEvents).toEqual([]);
  });

  test("fig-slider renders and natively snaps to explicit defaults", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="range-default" text="false" value="0" default="50" min="0" max="100" step="1" style="width:240px"></fig-slider>
        <fig-slider id="range-inferred" text="false" value="50" min="0" max="100"></fig-slider>
        <fig-slider id="hue-default" type="hue" text="false" value="0" default="180" min="0" max="360"></fig-slider>
        <fig-slider id="hue-snapped" type="hue" text="false" value="180" default="180"></fig-slider>
        <fig-slider id="hue-zero" type="hue" text="false" value="180" default="0"></fig-slider>
        <fig-slider id="opacity-default" type="opacity" text="false" value="0" default="25" min="0" max="100"></fig-slider>
        <fig-slider id="off-step-default" text="false" value="0" default="35" min="0" max="100" step="10"></fig-slider>
      `;
    });

    const readDefaultTick = (id: string) =>
      page.locator(id).evaluate((host) => {
        const input = host.querySelector('input[type="range"]');
        const listId = input?.getAttribute("list");
        const datalist = host.querySelector(
          'datalist[data-generated="slider-default"]',
        );
        const option = datalist?.querySelector("option");
        return {
          listId,
          datalistId: datalist?.id ?? null,
          value: option?.getAttribute("value") ?? null,
          isDefault: option?.hasAttribute("default") ?? false,
        };
      });

    await expect
      .poll(() => readDefaultTick("#range-default"))
      .toEqual({
        listId: expect.any(String),
        datalistId: expect.any(String),
        value: "50",
        isDefault: true,
      });
    const rangeState = await readDefaultTick("#range-default");
    expect(rangeState.listId).toBe(rangeState.datalistId);
    const defaultPosition = await page
      .locator("#range-default")
      .evaluate((host) => {
        const track = host.querySelector(".fig-slider-input-container");
        const tick = host.querySelector(
          'datalist[data-generated="slider-default"] option',
        );
        const trackRect = track?.getBoundingClientRect();
        const tickRect = tick?.getBoundingClientRect();
        if (!trackRect || !tickRect) return null;
        return (
          (tickRect.left + tickRect.width / 2 - trackRect.left) /
          trackRect.width
        );
      });
    expect(defaultPosition).toBeCloseTo(0.5, 2);
    await expect
      .poll(() => readDefaultTick("#hue-default"))
      .toMatchObject({ value: "180", isDefault: true });
    const hueAlignment = await page.locator("#hue-snapped").evaluate((host) => {
      const input = host.querySelector('input[type="range"]');
      const tick = host.querySelector(
        'datalist[data-generated="slider-default"] option',
      );
      if (!input || !tick) throw new Error("Missing hue slider geometry");
      const probe = document.createElement("span");
      probe.style.cssText =
        "position:absolute;width:var(--slider-thumb-size);height:0";
      host.append(probe);
      const thumbWidth = probe.getBoundingClientRect().width;
      probe.remove();
      const inputRect = input.getBoundingClientRect();
      const tickRect = tick.getBoundingClientRect();
      const ratio = 180 / 255;
      const expectedCenter =
        inputRect.left +
        thumbWidth / 2 +
        ratio * (inputRect.width - thumbWidth) +
        (ratio * 0.5 - 0.25) * thumbWidth;
      return tickRect.left + tickRect.width / 2 - expectedCenter;
    });
    expect(Math.abs(hueAlignment)).toBeLessThan(0.25);
    const zeroInset = await page.locator("#hue-zero").evaluate((host) => {
      const track = host.querySelector(".fig-slider-input-container");
      const tick = host.querySelector(
        'datalist[data-generated="slider-default"] option',
      );
      if (!track || !tick) throw new Error("Missing zero tick geometry");
      const trackRect = track.getBoundingClientRect();
      const tickRect = tick.getBoundingClientRect();
      return {
        actual: tickRect.left + tickRect.width / 2 - trackRect.left,
        expected: trackRect.height / 2,
      };
    });
    expect(zeroInset.actual).toBeCloseTo(zeroInset.expected, 1);
    await expect
      .poll(() => readDefaultTick("#opacity-default"))
      .toMatchObject({ value: "25", isDefault: true });
    expect(await readDefaultTick("#range-inferred")).toEqual({
      listId: null,
      datalistId: null,
      value: null,
      isDefault: false,
    });
    expect(await readDefaultTick("#off-step-default")).toEqual({
      listId: null,
      datalistId: null,
      value: null,
      isDefault: false,
    });

    const range = page.locator("#range-default");
    const input = range.locator('input[type="range"]');
    const box = await input.boundingBox();
    if (!box) throw new Error("Missing range input bounds");
    await page.mouse.click(box.x + box.width * 0.48, box.y + box.height / 2);
    await expect(range).toHaveAttribute("value", "50");

    await range.evaluate((host) => host.setAttribute("default", "60"));
    await expect
      .poll(() => readDefaultTick("#range-default"))
      .toMatchObject({ value: "60", isDefault: true });
    await range.evaluate((host) => host.removeAttribute("default"));
    await expect
      .poll(() => readDefaultTick("#range-default"))
      .toEqual({
        listId: null,
        datalistId: null,
        value: null,
        isDefault: false,
      });
  });

  test("fig-slider range supports Shift arrow key stepping", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="slider" text="false" value="50" min="0" max="100" step="2" aria-label="Scale"></fig-slider>
      `;
    });
    await page.waitForTimeout(100);

    await page.locator("#slider input").focus();
    await page.keyboard.press("Shift+ArrowRight");

    const state = await page.locator("#slider").evaluate((host) => {
      const range = host.querySelector('input[type="range"]') as HTMLInputElement | null;
      return {
        hostValue: host.getAttribute("value"),
        rangeValue: range?.value,
        rangeValueNow: range?.getAttribute("aria-valuenow"),
      };
    });

    expect(state).toEqual({
      hostValue: "70",
      rangeValue: "70",
      rangeValueNow: "70",
    });
  });

  test("fig-slider survives reconnect without duplicate controls", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider
          id="slider-reconnect"
          value="50"
          min="0"
          max="100"
          units="%"
          aria-label="Opacity"
        ></fig-slider>
      `;
    });
    await page.waitForTimeout(50);

    const getState = () =>
      page.locator("#slider-reconnect").evaluate((host) => {
        const range = host.querySelector('input[type="range"]') as HTMLInputElement | null;
        const number = host.querySelector("fig-input-number");
        return {
          rangeCount: host.querySelectorAll('input[type="range"]').length,
          numberCount: host.querySelectorAll("fig-input-number").length,
          hostValue: host.getAttribute("value"),
          rangeValue: range?.value ?? null,
          numberValue: number?.getAttribute("value") ?? null,
        };
      });

    expect(await getState()).toEqual({
      rangeCount: 1,
      numberCount: 1,
      hostValue: "50",
      rangeValue: "50",
      numberValue: "50",
    });

    await page.evaluate(() => {
      const host = document.querySelector("#slider-reconnect");
      const parent = host?.parentElement;
      if (!host || !parent) throw new Error("Missing slider host");
      parent.removeChild(host);
      parent.appendChild(host);
    });
    await page.waitForTimeout(50);

    expect(await getState()).toEqual({
      rangeCount: 1,
      numberCount: 1,
      hostValue: "50",
      rangeValue: "50",
      numberValue: "50",
    });
  });
});

test.describe("reconnect resilience", () => {
  const reconnect = async (page: import("@playwright/test").Page, selector: string) => {
    await page.evaluate((sel) => {
      const host = document.querySelector(sel);
      const parent = host?.parentElement;
      if (!host || !parent) throw new Error(`Missing ${sel}`);
      parent.removeChild(host);
      parent.appendChild(host);
    }, selector);
    await page.waitForTimeout(50);
  };

  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
  });

  test("fig-options keeps a single segmented control on reconnect", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-options id="options-reconnect" options="One,Two,Three" value="Two"></fig-options>
      `;
    });
    await page.waitForTimeout(50);

    const getState = () =>
      page.locator("#options-reconnect").evaluate((host) => ({
        controlCount: host.querySelectorAll(
          ":scope > fig-segmented-control, :scope > fig-dropdown",
        ).length,
        value: host.getAttribute("value"),
        segmentCount: host.querySelectorAll("fig-segment").length,
      }));

    expect(await getState()).toEqual({
      controlCount: 1,
      value: "Two",
      segmentCount: 3,
    });

    await reconnect(page, "#options-reconnect");

    expect(await getState()).toEqual({
      controlCount: 1,
      value: "Two",
      segmentCount: 3,
    });
  });

  test("fig-split-input keeps a single split input on reconnect", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-split-input
          id="combo-reconnect"
          options="Alpha,Beta"
          value="Beta"
          placeholder="Type..."
        ></fig-split-input>
      `;
    });
    await page.waitForTimeout(50);

    const getState = () =>
      page.locator("#combo-reconnect").evaluate((host) => ({
        comboCount: host.querySelectorAll(":scope > .input-combo").length,
        textCount: host.querySelectorAll("fig-input-text").length,
        dropdownCount: host.querySelectorAll("fig-dropdown").length,
        value: host.getAttribute("value"),
        inputValue: host.querySelector("fig-input-text")?.getAttribute("value"),
      }));

    expect(await getState()).toEqual({
      comboCount: 1,
      textCount: 1,
      dropdownCount: 1,
      value: "Beta",
      inputValue: "Beta",
    });

    await reconnect(page, "#combo-reconnect");

    expect(await getState()).toEqual({
      comboCount: 1,
      textCount: 1,
      dropdownCount: 1,
      value: "Beta",
      inputValue: "Beta",
    });
  });

  test("fig-3d-rotate keeps axis fields at control height", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-3d-rotate
          id="rotate-fields"
          value="rotateX(0deg) rotateY(0deg) rotateZ(0deg)"
          fields="rotateX,rotateY,rotateZ"
          style="width:180px"
        ></fig-3d-rotate>
      `;
    });

    const heights = await page
      .locator("#rotate-fields > fig-input-number")
      .evaluateAll((inputs) =>
        inputs.map((input) => input.getBoundingClientRect().height),
      );

    expect(heights).toEqual([24, 24, 24]);
  });

  test("fig-3d-rotate fields hide number input steppers", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-3d-rotate
          id="rotate-fields"
          fields="rotateX,rotateY,rotateZ"
        ></fig-3d-rotate>
      `;
    });

    const inputs = page.locator("#rotate-fields fig-input-number");
    await expect(inputs).toHaveCount(3);
    for (let index = 0; index < 3; index += 1) {
      await expect(inputs.nth(index)).toHaveAttribute("steppers", "false");
    }
    await expect(inputs.locator(".fig-steppers")).toHaveCount(0);
  });

  test("fig-origin-grid keeps a single handle on reconnect", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-origin-grid id="origin-reconnect" value="50% 50%" fields></fig-origin-grid>
      `;
    });
    await page.waitForTimeout(50);

    const getState = () =>
      page.locator("#origin-reconnect").evaluate((host) => ({
        surfaceCount: host.querySelectorAll(".fig-origin-grid-surface").length,
        handleCount: host.querySelectorAll("fig-handle").length,
        value: host.getAttribute("value"),
      }));

    expect(await getState()).toEqual({
      surfaceCount: 1,
      handleCount: 1,
      value: "50% 50%",
    });

    await reconnect(page, "#origin-reconnect");

    expect(await getState()).toEqual({
      surfaceCount: 1,
      handleCount: 1,
      value: "50% 50%",
    });
  });

  test("fig-origin-grid fields share the available width equally", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-origin-grid id="origin-fields" value="50% 50%" fields style="width:240px"></fig-origin-grid>
      `;
    });

    const layout = await page.locator("#origin-fields").evaluate((host) => {
      const values = host.querySelector(".origin-values");
      const inputs = Array.from(
        host.querySelectorAll("fig-input-number"),
      );
      if (!values || inputs.length !== 2) {
        throw new Error("Missing origin value inputs");
      }
      const valuesBox = values.getBoundingClientRect();
      const [xBox, yBox] = inputs.map((input) =>
        input.getBoundingClientRect(),
      );
      return {
        containerLeft: valuesBox.left,
        containerRight: valuesBox.right,
        xLeft: xBox.left,
        xRight: xBox.right,
        xWidth: xBox.width,
        yLeft: yBox.left,
        yRight: yBox.right,
        yWidth: yBox.width,
      };
    });

    expect(layout.xWidth).toBeCloseTo(layout.yWidth, 5);
    expect(layout.xLeft).toBeCloseTo(layout.containerLeft, 5);
    expect(layout.yRight).toBeCloseTo(layout.containerRight, 5);
    expect(layout.yLeft - layout.xRight).toBeCloseTo(8, 5);
  });

  test("fig-origin-grid fields hide number input steppers", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-origin-grid id="origin-fields" value="50% 50%" fields></fig-origin-grid>
      `;
    });

    const inputs = page.locator("#origin-fields fig-input-number");
    await expect(inputs).toHaveCount(2);
    await expect(inputs.nth(0)).toHaveAttribute("steppers", "false");
    await expect(inputs.nth(1)).toHaveAttribute("steppers", "false");
    await expect(inputs.locator(".fig-steppers")).toHaveCount(0);
  });

  test("fig-joystick keeps a single plane on reconnect", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-joystick id="joystick-reconnect" value="50% 50%"></fig-joystick>
      `;
    });
    await page.waitForTimeout(100);

    const getState = () =>
      page.locator("#joystick-reconnect").evaluate((host) => ({
        planeCount: host.querySelectorAll(".fig-input-joystick-plane").length,
        handleCount: host.querySelectorAll("fig-handle").length,
        value: host.getAttribute("value"),
      }));

    expect(await getState()).toEqual({
      planeCount: 1,
      handleCount: 1,
      value: "50% 50%",
    });

    await reconnect(page, "#joystick-reconnect");
    await page.waitForTimeout(50);

    expect(await getState()).toEqual({
      planeCount: 1,
      handleCount: 1,
      value: "50% 50%",
    });
  });

  test("fig-joystick fields hide number input steppers", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-joystick id="joystick-fields" value="50% 50%" fields></fig-joystick>
      `;
    });
    await page.waitForTimeout(50);

    const inputs = page.locator("#joystick-fields fig-input-number");
    await expect(inputs).toHaveCount(2);
    await expect(inputs.nth(0)).toHaveAttribute("steppers", "false");
    await expect(inputs.nth(1)).toHaveAttribute("steppers", "false");
    await expect(inputs.locator(".fig-steppers")).toHaveCount(0);
  });

  test("fig-input-color strips hash from hex text display", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML =
        '<fig-input-color id="color-hex-display" value="#000000" text="true" full></fig-input-color>';
    });
    await page.waitForTimeout(50);

    const getHexDisplay = () =>
      page
        .locator("#color-hex-display fig-input-text input")
        .evaluate((input) => input.value);

    expect(await getHexDisplay()).toBe("000000");

    await page.locator("#color-hex-display").evaluate((host) => {
      host.setAttribute("value", "#FF0000");
    });

    expect(await getHexDisplay()).toBe("FF0000");
  });

  test("fig-input-color keeps a single combo on reconnect", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-color id="color-reconnect" value="#ff0000"></fig-input-color>
      `;
    });
    await page.waitForTimeout(50);

    const getState = () =>
      page.locator("#color-reconnect").evaluate((host) => ({
        comboCount: host.querySelectorAll(":scope > .input-combo").length,
        swatchCount: host.querySelectorAll("fig-swatch").length,
        textCount: host.querySelectorAll("fig-input-text").length,
        value: host.getAttribute("value"),
      }));

    expect(await getState()).toEqual({
      comboCount: 1,
      swatchCount: 1,
      textCount: 1,
      value: "#ff0000",
    });

    await reconnect(page, "#color-reconnect");

    expect(await getState()).toEqual({
      comboCount: 1,
      swatchCount: 1,
      textCount: 1,
      value: "#ff0000",
    });
  });

  test("fig-swatch defaults to the small internal size", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-swatch id="default-swatch"></fig-swatch>
        <fig-swatch id="small-swatch" size="small"></fig-swatch>
        <fig-swatch id="extra-small-swatch" size="extra-small"></fig-swatch>
      `;
    });

    const size = async (selector: string) =>
      page.locator(selector).evaluate((element) => {
        const style = getComputedStyle(element);
        return { width: style.width, height: style.height };
      });

    expect(await size("#default-swatch")).toEqual(await size("#small-swatch"));
    expect(await size("#default-swatch")).toEqual({
      width: "24px",
      height: "24px",
    });
    expect(await size("#extra-small-swatch")).toEqual({
      width: "20px",
      height: "20px",
    });
  });

  test("fig-swatch applies the alpha split only to solid colors", async ({
    page,
  }) => {
    const masks = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-swatch id="solid" background="#14AE5C" alpha="0.5"></fig-swatch>
        <fig-swatch id="gradient" background="linear-gradient(90deg, #0D99FF, #9747FF)" alpha="0.5"></fig-swatch>
        <fig-swatch id="palette" background="linear-gradient(to right, #0D99FF 0%, #0D99FF 50%, #14AE5C 50%, #14AE5C 100%)" alpha="0.5"></fig-swatch>
        <fig-swatch id="image" background="url(&quot;data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==&quot;)" alpha="0.5"></fig-swatch>
      `;
      return Object.fromEntries(
        ["solid", "gradient", "palette", "image"].map((id) => {
          const element = root.querySelector(`#${id}`) as HTMLElement;
          return [id, getComputedStyle(element, "::before").maskImage];
        }),
      );
    });

    expect(masks.solid).toContain("linear-gradient");
    expect(masks.gradient).toBe("none");
    expect(masks.palette).toBe("none");
    expect(masks.image).toBe("none");

    const layers = await page.locator("#gradient").evaluate((element) => ({
      checkerboard: getComputedStyle(element.querySelector("div")!).zIndex,
      fill: getComputedStyle(element, "::before").zIndex,
      border: getComputedStyle(element, "::after").zIndex,
    }));
    expect(layers).toEqual({
      checkerboard: "0",
      fill: "1",
      border: "2",
    });
  });

  test("fig-preview defaults and updates its aspect ratio", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = '<fig-preview id="ratio-preview"></fig-preview>';
    });

    const preview = page.locator("#ratio-preview");
    await expect
      .poll(() =>
        preview.evaluate((element) => getComputedStyle(element).aspectRatio),
      )
      .toBe("4 / 3");

    await preview.evaluate((element) =>
      element.setAttribute("aspect-ratio", "16/9"),
    );
    await expect
      .poll(() =>
        preview.evaluate((element) => getComputedStyle(element).aspectRatio),
      )
      .toBe("16 / 9");
  });

  test("fig-card lays out generated and authored horizontal content as list rows", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const src =
        "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
      root.innerHTML = `
        <fig-card
          id="vertical-card"
          src="${src}"
          label="Vertical"
          style="width: 12rem"
        ></fig-card>
        <fig-card
          id="generated-horizontal"
          src="${src}"
          label="Generated"
          sublabel="Horizontal card"
          direction="horizontal"
          aspect-ratio="16/9"
          size="large"
          style="width: 12rem"
        ></fig-card>
        <fig-card
          id="authored-horizontal"
          direction="horizontal"
          style="width: 12rem; --fig-card-thumbnail-width: 4rem; --fig-card-thumbnail-height: 2rem"
        >
          <fig-preview aspect-ratio="1/1"></fig-preview>
          <fig-footer>
            <label class="fig-card-label">Authored</label>
            <label class="fig-card-sublabel">Horizontal card</label>
          </fig-footer>
        </fig-card>
      `;
      await new Promise(requestAnimationFrame);

      const layout = (id: string) => {
        const card = root.querySelector(`#${id}`);
        const media = card?.querySelector(
          ":scope > fig-image, :scope > fig-media, :scope > fig-preview",
        );
        const preview =
          media?.tagName === "FIG-PREVIEW"
            ? media
            : media?.querySelector("fig-preview");
        const footer = card?.querySelector(":scope > fig-footer");
        const label = footer?.querySelector(".fig-card-label");
        const sublabel = footer?.querySelector(".fig-card-sublabel");
        if (!card || !media || !preview || !footer || !label || !sublabel) {
          throw new Error(`Missing horizontal card structure for ${id}`);
        }
        const mediaRect = media.getBoundingClientRect();
        const footerRect = footer.getBoundingClientRect();
        const labelRect = label.getBoundingClientRect();
        const sublabelRect = sublabel.getBoundingClientRect();
        return {
          direction: getComputedStyle(card).flexDirection,
          mediaWidth: mediaRect.width,
          mediaHeight: mediaRect.height,
          mediaBeforeFooter: mediaRect.right <= footerRect.left,
          labelBeforeSublabel: labelRect.bottom <= sublabelRect.top,
          aspectRatio: getComputedStyle(preview).aspectRatio,
          footerMarginTop: getComputedStyle(footer).marginTop,
        };
      };

      const verticalCard = root.querySelector("#vertical-card");
      if (!verticalCard) throw new Error("Missing vertical card");
      const verticalDirection = getComputedStyle(verticalCard).flexDirection;
      const verticalPaddingRight = getComputedStyle(verticalCard).paddingRight;
      verticalCard.setAttribute("direction", "horizontal");
      await new Promise(requestAnimationFrame);
      const updatedMedia = verticalCard.querySelector(
        ":scope > fig-image, :scope > fig-media, :scope > fig-preview",
      );
      if (!updatedMedia) throw new Error("Missing updated horizontal media");

      return {
        observesDirection: (
          customElements.get("fig-card") as
            | (CustomElementConstructor & { observedAttributes?: string[] })
            | undefined
        )?.observedAttributes?.includes("direction"),
        verticalDirection,
        verticalPaddingRight,
        updatedDirection: getComputedStyle(verticalCard).flexDirection,
        updatedPaddingRight: getComputedStyle(verticalCard).paddingRight,
        updatedMediaWidth: updatedMedia.getBoundingClientRect().width,
        generated: layout("generated-horizontal"),
        authored: layout("authored-horizontal"),
      };
    });

    expect(state.observesDirection).toBe(true);
    expect(state.verticalDirection).toBe("column");
    expect(state.verticalPaddingRight).toBe("4px");
    expect(state.updatedDirection).toBe("row");
    expect(state.updatedPaddingRight).toBe("8px");
    expect(state.updatedMediaWidth).toBe(40);
    expect(state.generated).toEqual({
      direction: "row",
      mediaWidth: 56,
      mediaHeight: 31.5,
      mediaBeforeFooter: true,
      labelBeforeSublabel: true,
      aspectRatio: "16 / 9",
      footerMarginTop: "0px",
    });
    expect(state.authored).toEqual({
      direction: "row",
      mediaWidth: 64,
      mediaHeight: 32,
      mediaBeforeFooter: true,
      labelBeforeSublabel: true,
      aspectRatio: "1 / 1",
      footerMarginTop: "0px",
    });
  });

  test("fig-card applies horizontal fade classes to generated and authored labels", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const src =
        "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
      root.innerHTML = `
        <fig-card
          id="default-overflow"
          src="${src}"
          label="Default long label"
          sublabel="Default long sublabel"
          style="width: 8rem"
        ></fig-card>
        <fig-card
          id="generated-fade"
          src="${src}"
          label="Generated long label"
          sublabel="Generated long sublabel"
          label-overflow="fade"
          direction="horizontal"
          style="width: 8rem"
        ></fig-card>
        <fig-card
          id="authored-fade"
          label-overflow="fade"
          direction="horizontal"
          style="width: 8rem"
        >
          <fig-preview aspect-ratio="1/1"></fig-preview>
          <fig-footer>
            <label class="fig-card-label">Authored long label</label>
            <label class="fig-card-sublabel">Authored long sublabel</label>
          </fig-footer>
        </fig-card>
      `;
      await new Promise(requestAnimationFrame);

      const labelState = (cardId: string) => {
        const card = root.querySelector(`#${cardId}`);
        const label = card?.querySelector(".fig-card-label");
        const sublabel = card?.querySelector(".fig-card-sublabel");
        if (!label || !sublabel) {
          throw new Error(`Missing card labels for ${cardId}`);
        }
        const signature = (element: Element) => {
          const style = getComputedStyle(element);
          return {
            verticalFade: element.classList.contains("fig-overflow-fade"),
            horizontalFade: element.classList.contains(
              "fig-overflow-fade-horizontal",
            ),
            overflowX: style.overflowX,
            overflowY: style.overflowY,
            textOverflow: style.textOverflow,
            whiteSpace: style.whiteSpace,
          };
        };
        return {
          label: signature(label),
          sublabel: signature(sublabel),
        };
      };

      const defaultState = labelState("default-overflow");
      const generatedState = labelState("generated-fade");
      const authoredState = labelState("authored-fade");

      const generatedCard = root.querySelector("#generated-fade");
      if (!generatedCard) throw new Error("Missing generated fade card");
      generatedCard.setAttribute("label-overflow", "ellipsis");
      await new Promise(requestAnimationFrame);

      return {
        observesLabelOverflow: (
          customElements.get("fig-card") as
            | (CustomElementConstructor & { observedAttributes?: string[] })
            | undefined
        )?.observedAttributes?.includes("label-overflow"),
        defaultState,
        generatedState,
        authoredState,
        restoredState: labelState("generated-fade"),
      };
    });

    const ellipsisSublabel = {
      verticalFade: false,
      horizontalFade: false,
      overflowX: "hidden",
      overflowY: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    };
    const fadeLabel = {
      verticalFade: true,
      horizontalFade: true,
      overflowX: "auto",
      overflowY: "hidden",
      textOverflow: "clip",
      whiteSpace: "nowrap",
    };

    expect(state.observesLabelOverflow).toBe(true);
    expect(state.defaultState.sublabel).toEqual(ellipsisSublabel);
    expect(state.defaultState.label.verticalFade).toBe(false);
    expect(state.defaultState.label.horizontalFade).toBe(false);
    expect(state.generatedState.label).toEqual(fadeLabel);
    expect(state.generatedState.sublabel).toEqual(fadeLabel);
    expect(state.authoredState.label).toEqual(fadeLabel);
    expect(state.authoredState.sublabel).toEqual(fadeLabel);
    expect(state.restoredState.sublabel).toEqual(ellipsisSublabel);
    expect(state.restoredState.label.verticalFade).toBe(false);
    expect(state.restoredState.label.horizontalFade).toBe(false);
  });

  test("fig-card large size increases generated and authored padding", async ({
    page,
  }) => {
    const padding = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const src =
        "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
      root.innerHTML = `
        <fig-card id="generated-default" src="${src}" label="Default"></fig-card>
        <fig-card id="generated-large" src="${src}" label="Large" size="large"></fig-card>
        <fig-card id="authored-default" label="Default"><fig-preview></fig-preview></fig-card>
        <fig-card id="authored-large" label="Large" size="large"><fig-preview></fig-preview></fig-card>
      `;
      await new Promise(requestAnimationFrame);
      const readPadding = (id: string) => {
        const card = document.querySelector(`#${id}`);
        return card ? getComputedStyle(card).padding : null;
      };
      const readFooterMarginTop = (id: string) => {
        const card = document.querySelector(`#${id}`);
        const footer = card?.querySelector("fig-footer[data-generated]");
        return footer ? getComputedStyle(footer).marginTop : null;
      };
      return {
        generatedDefault: readPadding("generated-default"),
        generatedLarge: readPadding("generated-large"),
        authoredDefault: readPadding("authored-default"),
        authoredLarge: readPadding("authored-large"),
        footerMarginDefault: readFooterMarginTop("generated-default"),
        footerMarginLarge: readFooterMarginTop("generated-large"),
        authoredFooterMarginDefault: readFooterMarginTop("authored-default"),
        authoredFooterMarginLarge: readFooterMarginTop("authored-large"),
      };
    });

    expect(padding).toEqual({
      generatedDefault: "4px",
      generatedLarge: "8px",
      authoredDefault: "4px",
      authoredLarge: "8px",
      footerMarginDefault: "0px",
      footerMarginLarge: "4px",
      authoredFooterMarginDefault: "0px",
      authoredFooterMarginLarge: "4px",
    });
  });

  test("fig-card preserves authored media as direct children without src", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const results = [];

      for (const tag of ["fig-media", "fig-preview", "fig-image"]) {
        const card = document.createElement("fig-card");
        card.setAttribute("label", tag);
        root.appendChild(card);

        const media = document.createElement(tag);
        media.setAttribute("data-authored-test", tag);
        card.appendChild(media);
        const control = document.createElement("button");
        control.textContent = "Custom control";
        card.appendChild(control);
        await new Promise(requestAnimationFrame);

        const directFooter = card.querySelector(
          ":scope > fig-footer[data-generated]",
        );
        results.push({
          tag,
          sameNode:
            card.querySelector(`[data-authored-test="${tag}"]`) === media,
          parentIsCard: media.parentElement === card,
          controlParentIsCard: control.parentElement === card,
          generatedImages: card.querySelectorAll(
            "fig-image[data-generated]",
          ).length,
          wrappers: card.querySelectorAll(".fig-card-link, .fig-card-media")
            .length,
          directLabel: Boolean(
            directFooter?.querySelector(
              ":scope > .fig-card-label[data-generated]",
            ),
          ),
          labelTag: directFooter?.querySelector(".fig-card-label")?.tagName,
          footerTag: directFooter?.tagName,
          labelIsLast: card.lastElementChild === directFooter,
          directMedia: card.querySelectorAll(
            ":scope > fig-media, :scope > fig-preview, :scope > fig-image",
          ).length,
        });
      }

      return results;
    });

    expect(state).toEqual([
      {
        tag: "fig-media",
        sameNode: true,
        parentIsCard: true,
        controlParentIsCard: true,
        generatedImages: 0,
        wrappers: 0,
        directLabel: true,
        labelTag: "LABEL",
        footerTag: "FIG-FOOTER",
        labelIsLast: true,
        directMedia: 1,
      },
      {
        tag: "fig-preview",
        sameNode: true,
        parentIsCard: true,
        controlParentIsCard: true,
        generatedImages: 0,
        wrappers: 0,
        directLabel: true,
        labelTag: "LABEL",
        footerTag: "FIG-FOOTER",
        labelIsLast: true,
        directMedia: 1,
      },
      {
        tag: "fig-image",
        sameNode: true,
        parentIsCard: true,
        controlParentIsCard: true,
        generatedImages: 0,
        wrappers: 0,
        directLabel: true,
        labelTag: "LABEL",
        footerTag: "FIG-FOOTER",
        labelIsLast: true,
        directMedia: 1,
      },
    ]);
  });

  test("fig-card generates direct media and ignores legacy link attributes", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-card
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          label="Generated card"
          sublabel="Generated details"
          href="#legacy"
          target="_blank"
        ></fig-card>
      `;
      await new Promise(requestAnimationFrame);
      const card = root.querySelector("fig-card")!;
      const staleWrapper = document.createElement("div");
      staleWrapper.className = "fig-card-link";
      while (card.firstChild) staleWrapper.appendChild(card.firstChild);
      card.appendChild(staleWrapper);
      card.remove();
      root.appendChild(card);
      await new Promise(requestAnimationFrame);

      const image = card.querySelector(
        ":scope > fig-image[data-generated]",
      );
      const footer = card.querySelector(
        ":scope > fig-footer[data-generated]",
      );
      return {
        anchors: card.querySelectorAll("a").length,
        linkWrappers: card.querySelectorAll(".fig-card-link").length,
        mediaWrappers: card.querySelectorAll(".fig-card-media").length,
        observesHref: (
          customElements.get("fig-card") as
            | (CustomElementConstructor & { observedAttributes?: string[] })
            | undefined
        )?.observedAttributes?.includes("href"),
        observesTarget: (
          customElements.get("fig-card") as
            | (CustomElementConstructor & { observedAttributes?: string[] })
            | undefined
        )?.observedAttributes?.includes("target"),
        imageIsDirect: image?.parentElement === card,
        footerIsDirect: footer?.parentElement === card,
        footerTag: footer?.tagName,
        labelTag: footer?.querySelector(".fig-card-label")?.tagName,
        sublabelTag: footer?.querySelector(".fig-card-sublabel")?.tagName,
        footerPadding: footer ? getComputedStyle(footer).padding : null,
        footerBoxShadow: footer ? getComputedStyle(footer).boxShadow : null,
        gap: getComputedStyle(card).gap,
      };
    });

    expect(state).toEqual({
      anchors: 0,
      linkWrappers: 0,
      mediaWrappers: 0,
      observesHref: false,
      observesTarget: false,
      imageIsDirect: true,
      footerIsDirect: true,
      footerTag: "FIG-FOOTER",
      labelTag: "LABEL",
      sublabelTag: "LABEL",
      footerPadding: "0px",
      footerBoxShadow: "none",
      gap: "4px",
    });
  });

  test("fig-card truncates long sublabels with an ellipsis", async ({ page }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-card
          style="width: 10rem"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          label="Shader pill"
          sublabel="Generative tools/effects very long label"
        ></fig-card>
      `;
      await new Promise(requestAnimationFrame);
      const sublabel = root.querySelector(".fig-card-sublabel");
      if (!sublabel) throw new Error("Missing fig-card sublabel");
      const style = getComputedStyle(sublabel);
      return {
        display: style.display,
        overflow: style.overflow,
        textOverflow: style.textOverflow,
        whiteSpace: style.whiteSpace,
        isTruncated: sublabel.scrollWidth > sublabel.clientWidth,
      };
    });

    expect(state).toEqual({
      display: "block",
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      isTruncated: true,
    });
  });

  test("fig-card centers loading spinners in images and previews", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-card
          id="image-card"
          style="width: 10rem"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          label="Loading"
        ></fig-card>
        <fig-card id="preview-card" style="width: 10rem">
          <fig-preview aspect-ratio="1/1">
            <fig-spinner></fig-spinner>
          </fig-preview>
        </fig-card>
      `;
      await new Promise(requestAnimationFrame);

      const image = root.querySelector("#image-card fig-image");
      const imagePreview = image?.querySelector("fig-preview");
      if (!image || !imagePreview) throw new Error("Missing generated fig-image");
      const imageSpinner = document.createElement("fig-spinner");
      imageSpinner.setAttribute("slot", "overlay");
      imageSpinner.setAttribute("data-loading-indicator", "");
      imageSpinner.setAttribute("data-generated", "");
      image.append(imageSpinner);
      await new Promise(requestAnimationFrame);

      const preview = root.querySelector("#preview-card > fig-preview");
      const previewSpinner = preview?.querySelector("fig-spinner");
      if (!preview || !previewSpinner) throw new Error("Missing authored preview");

      const centered = (container: Element, spinner: Element) => {
        const containerBox = container.getBoundingClientRect();
        const spinnerBox = spinner.getBoundingClientRect();
        return {
          x: Math.abs(
            spinnerBox.left +
              spinnerBox.width / 2 -
              (containerBox.left + containerBox.width / 2),
          ),
          y: Math.abs(
            spinnerBox.top +
              spinnerBox.height / 2 -
              (containerBox.top + containerBox.height / 2),
          ),
        };
      };

      return {
        imageDisplay: getComputedStyle(image).display,
        previewDisplay: getComputedStyle(preview).display,
        imageCenter: centered(imagePreview, imageSpinner),
        previewCenter: centered(preview, previewSpinner),
      };
    });

    expect(state.imageDisplay).toBe("grid");
    expect(state.previewDisplay).toBe("grid");
    expect(state.imageCenter.x).toBeLessThanOrEqual(0.5);
    expect(state.imageCenter.y).toBeLessThanOrEqual(0.5);
    expect(state.previewCenter.x).toBeLessThanOrEqual(0.5);
    expect(state.previewCenter.y).toBeLessThanOrEqual(0.5);
  });

  test("fig-card preserves an authored footer without generating labels", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-card id="custom-card">
          <fig-preview></fig-preview>
          <fig-footer id="custom-footer"><label>Authored label</label></fig-footer>
        </fig-card>
      `;
      await new Promise(requestAnimationFrame);

      const card = root.querySelector("#custom-card")!;
      const footer = root.querySelector("#custom-footer")!;
      const style = getComputedStyle(footer);
      return {
        footerPreserved: card.querySelector("#custom-footer") === footer,
        footerIsDirect: footer.parentElement === card,
        generatedFooters: card.querySelectorAll(
          "fig-footer[data-generated]",
        ).length,
        generatedLabels: card.querySelectorAll(
          ".fig-card-label[data-generated], .fig-card-sublabel[data-generated]",
        ).length,
        padding: style.padding,
        boxShadow: style.boxShadow,
      };
    });

    expect(state).toEqual({
      footerPreserved: true,
      footerIsDirect: true,
      generatedFooters: 0,
      generatedLabels: 0,
      padding: "0px",
      boxShadow: "none",
    });
  });

  test("selected color tips use the brand background without a visible outline", async ({
    page,
  }) => {
    const styles = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-color-tip id="unselected-tip" value="#0D99FF"></fig-color-tip>
        <fig-color-tip id="selected-tip" value="#0D99FF" selected></fig-color-tip>
      `;
      const selectedTip = root.querySelector("#selected-tip")!;
      const read = (colorScheme: "light" | "dark") => {
        document.documentElement.style.colorScheme = colorScheme;
        const selected = getComputedStyle(selectedTip);
        const selectedSwatch = getComputedStyle(
          selectedTip.querySelector("fig-swatch")!,
        );
        const selectedBefore = getComputedStyle(selectedTip, "::before");
        const selectedAfter = getComputedStyle(selectedTip, "::after");
        const tipHeight = selectedTip.getBoundingClientRect().height;
        return {
          background: selected.backgroundColor,
          outlineColor: selected.outlineColor,
          selectedStyle: selected.outlineStyle,
          selectedWidth: selected.outlineWidth,
          selectedOffset: selected.outlineOffset,
          selectedSwatchBackground: selectedSwatch.backgroundColor,
          selectedBeakOutline: selectedBefore.backgroundColor,
          selectedBeakOutlineOffset:
            parseFloat(selectedBefore.top) - tipHeight,
          selectedBeakFillOffset: parseFloat(selectedAfter.top) - tipHeight,
        };
      };
      const result = { light: read("light"), dark: read("dark") };
      document.documentElement.style.colorScheme = "";
      return result;
    });

    expect(styles.light).toEqual({
      background: "rgb(13, 153, 255)",
      outlineColor: "rgba(0, 0, 0, 0)",
      selectedStyle: "solid",
      selectedWidth: "1px",
      selectedOffset: "0px",
      selectedSwatchBackground: "rgba(0, 0, 0, 0)",
      selectedBeakOutline: "rgba(0, 0, 0, 0)",
      selectedBeakOutlineOffset: 1,
      selectedBeakFillOffset: -0.5,
    });
    expect(styles.dark).toEqual({
      ...styles.light,
      background: "rgb(12, 140, 233)",
    });
  });

  test("color tips, handles, and gradient adapters share alpha aliases", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-color-tip id="tip" value="#0D99FF"></fig-color-tip>
        <fig-handle id="handle" type="color" tip="color" color="#0D99FF"></fig-handle>
        <fig-input-gradient
          id="gradient"
          value='{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#14AE5C","opacity":100}]}}'
        ></fig-input-gradient>
      `;
      await new Promise(requestAnimationFrame);

      const tip = root.querySelector("#tip")!;
      const tipEvents: unknown[] = [];
      tip.addEventListener("input", (event) => {
        tipEvents.push((event as CustomEvent).detail);
      });
      tip.querySelector("fig-swatch")?.dispatchEvent(
        new CustomEvent("input", {
          bubbles: true,
          detail: { color: "#112233", alpha: 0.35 },
        }),
      );

      const handle = root.querySelector("#handle")!;
      const handleEvents: unknown[] = [];
      handle.addEventListener("input", (event) => {
        handleEvents.push((event as CustomEvent).detail);
      });
      handle.querySelector("fig-color-tip")?.dispatchEvent(
        new CustomEvent("input", {
          bubbles: true,
          detail: { color: "#445566", alpha: 0.35 },
        }),
      );

      const gradient = root.querySelector("#gradient")!;
      let gradientDetail: unknown;
      gradient.addEventListener("input", (event) => {
        gradientDetail = (event as CustomEvent).detail;
      });
      gradient.querySelector("fig-handle")?.dispatchEvent(
        new CustomEvent("input", {
          bubbles: true,
          detail: { color: "#778899", alpha: 0.35 },
        }),
      );

      return { tipEvents, handleEvents, gradientDetail };
    });

    expect(state.tipEvents).toEqual([
      { color: "#112233", alpha: 0.35, opacity: 35 },
    ]);
    expect(state.handleEvents).toEqual([
      { color: "#445566", opacity: 35, alpha: 0.35 },
    ]);
    expect(state.gradientDetail).toMatchObject({
      gradient: {
        stops: [
          { color: "#778899", opacity: 35 },
          { color: "#14AE5C", opacity: 100 },
        ],
      },
    });
  });
});

test.describe("render timing composition", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-field"),
        customElements.whenDefined("fig-group"),
        customElements.whenDefined("fig-input-number"),
        customElements.whenDefined("fig-input-text"),
        customElements.whenDefined("fig-slider"),
      ]);
    });
  });

  test("preserves composed children during synchronous setup", async ({ page }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-text id="text">
          <span id="text-prepend" slot="prepend">T</span>
          <button id="text-append" slot="append" type="button">Clear</button>
        </fig-input-text>
        <fig-input-number id="number" value="12" units="px" steppers>
          <span id="number-prepend" slot="prepend">N</span>
          <span id="number-append" slot="append">px</span>
        </fig-input-number>
        <fig-slider id="slider" text="false" value="5" min="0" max="10">
          <datalist id="slider-ticks">
            <option value="0"></option>
            <option value="5"></option>
          </datalist>
        </fig-slider>
        <fig-field id="field">
          <label>Name</label>
          <fig-input-text id="field-input"></fig-input-text>
        </fig-field>
        <fig-group id="group" name="Group" collapsible>
          <p id="group-body">Body</p>
        </fig-group>
      `;

      const text = document.querySelector("#text");
      const number = document.querySelector("#number");
      const slider = document.querySelector("#slider");
      const field = document.querySelector("#field");
      const group = document.querySelector("#group");
      const fieldLabel = field?.querySelector("label");
      const fieldNativeInput = field?.querySelector("fig-input-text input");
      const sliderInput = slider?.querySelector('input[type="range"]');
      const sliderDatalist = slider?.querySelector("datalist");
      const sliderAuthoredDatalist = slider?.querySelector(
        ":scope > #slider-ticks",
      );

      return {
        textChildren: Array.from(text?.children ?? []).map((child) => child.id || child.tagName.toLowerCase()),
        numberChildren: Array.from(number?.children ?? []).map((child) => child.id || child.tagName.toLowerCase()),
        textInputReady: !!text?.querySelector("input"),
        numberInputReady: !!number?.querySelector("input"),
        numberSteppersReady: !!number?.querySelector(".fig-steppers"),
        sliderInputReady: !!sliderInput,
        sliderList: sliderInput?.getAttribute("list"),
        sliderDatalistParent: sliderDatalist?.parentElement?.className,
        sliderAuthoredDatalistParent: sliderAuthoredDatalist?.parentElement?.tagName,
        fieldLabelFor: fieldLabel?.getAttribute("for"),
        fieldInputId: fieldNativeInput?.id || null,
        fieldInputLabelledBy: fieldNativeInput?.getAttribute("aria-labelledby"),
        fieldLabelId: fieldLabel?.id || null,
        groupHeaderReady: !!group?.querySelector(
          ":scope > fig-header > .fig-group-chevron + h3",
        ),
        groupBodyStillProjected: group?.querySelector("#group-body")?.parentElement?.id,
      };
    });

    expect(state.textChildren).toEqual(["text-prepend", "input", "text-append"]);
    expect(state.numberChildren).toEqual([
      "number-prepend",
      "input",
      "number-append",
      "span",
    ]);
    expect(state.textInputReady).toBe(true);
    expect(state.numberInputReady).toBe(true);
    expect(state.numberSteppersReady).toBe(true);
    expect(state.sliderInputReady).toBe(true);
    expect(state.sliderList).toBe("slider-ticks");
    expect(state.sliderDatalistParent).toContain("fig-slider-input-container");
    expect(state.sliderAuthoredDatalistParent).toBe("FIG-SLIDER");
    expect(state.fieldLabelFor).toBe(state.fieldInputId);
    expect(state.fieldInputLabelledBy).toBe(state.fieldLabelId);
    expect(state.groupHeaderReady).toBe(true);
    expect(state.groupBodyStillProjected).toBe("group");
  });

  test("fig-slider preserves React-owned datalists across regeneration", async ({
    page,
  }) => {
    const errors = collectPageErrors(page);
    const initial = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-slider id="react-slider" text="false" value="50">
          <datalist id="react-slider-ticks">
            <option value="0"></option>
            <option value="50"></option>
            <option value="100"></option>
          </datalist>
        </fig-slider>
      `;

      const slider = root.querySelector("#react-slider");
      const authored = slider?.querySelector(
        ":scope > #react-slider-ticks",
      );
      slider?.setAttribute("variant", "classic");
      const rendered = slider?.querySelector(
        'datalist[data-generated="slider-authored"]',
      );
      return {
        authoredParent: authored?.parentElement?.tagName,
        authoredPreserved:
          authored === slider?.querySelector(":scope > #react-slider-ticks"),
        renderedParent: rendered?.parentElement?.className,
        list: slider
          ?.querySelector('input[type="range"]')
          ?.getAttribute("list"),
      };
    });

    expect(initial).toEqual({
      authoredParent: "FIG-SLIDER",
      authoredPreserved: true,
      renderedParent: "fig-slider-input-container",
      list: "react-slider-ticks",
    });

    const updated = await page.evaluate(async () => {
      const slider = document.querySelector("#react-slider");
      const authored = slider?.querySelector(
        ":scope > #react-slider-ticks",
      );
      authored?.remove();
      slider?.setAttribute("type", "hue");
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

      const afterRemoval = {
        authoredCount: slider?.querySelectorAll(
          ":scope > datalist:not([data-generated])",
        ).length,
        renderedCount: slider?.querySelectorAll(
          'datalist[data-generated="slider-authored"]',
        ).length,
        list: slider
          ?.querySelector('input[type="range"]')
          ?.getAttribute("list"),
      };

      const replacement = document.createElement("datalist");
      replacement.id = "replacement-ticks";
      const option = document.createElement("option");
      option.value = "25";
      replacement.append(option);
      slider?.append(replacement);
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));

      option.value = "75";
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      const rendered = slider?.querySelector(
        'datalist[data-generated="slider-authored"]',
      );
      return {
        afterRemoval,
        replacementParent: replacement.parentElement?.tagName,
        replacementPreserved:
          replacement ===
          slider?.querySelector(":scope > #replacement-ticks"),
        renderedValue: rendered?.querySelector("option")?.value,
        list: slider
          ?.querySelector('input[type="range"]')
          ?.getAttribute("list"),
      };
    });

    expect(updated).toEqual({
      afterRemoval: {
        authoredCount: 0,
        renderedCount: 0,
        list: null,
      },
      replacementParent: "FIG-SLIDER",
      replacementPreserved: true,
      renderedValue: "75",
      list: "replacement-ticks",
    });
    expect(errors.pageErrors).toEqual([]);
    expect(errors.consoleErrors).toEqual([]);
  });

  test("fig-group custom header actions do not toggle collapsible group", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-group id="group" collapsible open chevron="end">
          <fig-header borderless>
            <h3>Export</h3>
            <fig-button id="action" variant="ghost" icon="true" aria-label="Add export">+</fig-button>
          </fig-header>
          <p>Body</p>
        </fig-group>
      `;
    });

    const group = page.locator("#group");
    const header = group.locator(":scope > fig-header");
    const heading = header.locator("h3");
    const chevron = header.locator(".fig-group-chevron");
    const action = page.locator("#action");
    await expect(group.locator(":scope > fig-header[data-generated]")).toHaveCount(0);
    await expect(header).not.toHaveAttribute("role");
    await expect(heading).toHaveAttribute("role", "button");
    expect(
      await header.evaluate((element) =>
        Array.from(element.children).map((child) => {
          if (child.matches("h3")) return "heading";
          if (child.matches(".fig-group-chevron")) return "chevron";
          return child.id;
        }),
      ),
    ).toEqual(["heading", "chevron", "action"]);
    await expect(chevron).toHaveAttribute("size", "medium");
    await expect(chevron).toHaveCSS("width", "24px");
    await expect(group).toHaveAttribute("open", "");

    const originalChevron = await chevron.elementHandle();
    await group.evaluate((element) => element.setAttribute("chevron", "start"));
    expect(
      await header.evaluate((element) =>
        Array.from(element.children).map((child) => {
          if (child.matches("h3")) return "heading";
          if (child.matches(".fig-group-chevron")) return "chevron";
          return child.id;
        }),
      ),
    ).toEqual(["chevron", "heading", "action"]);
    await expect(chevron).toHaveAttribute("size", "small");
    await expect(chevron).toHaveCSS("width", "16px");
    expect(await originalChevron?.evaluate((element) => element.isConnected)).toBe(
      true,
    );

    await group.evaluate((element) =>
      element.setAttribute("chevron", "unsupported"),
    );
    await expect(heading.locator("xpath=preceding-sibling::*[1]")).toHaveClass(
      /fig-group-chevron/,
    );
    await expect(chevron).toHaveAttribute("size", "small");

    await group.evaluate((element) => element.setAttribute("chevron", "end"));
    await expect(heading.locator("xpath=following-sibling::*[1]")).toHaveClass(
      /fig-group-chevron/,
    );
    await expect(chevron).toHaveAttribute("size", "medium");

    await action.click();
    await action.press("Enter");
    await expect(group).toHaveAttribute("open", "");
    await heading.click();
    await expect(group).toHaveAttribute("open", "false");

    await action.hover();
    const defaultIconColor = await chevron.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--figma-color-icon)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    await expect(chevron).toHaveCSS("color", defaultIconColor);
    const secondaryColor = await heading.evaluate(
      (element) => getComputedStyle(element).color,
    );
    await heading.hover();
    const primaryColor = await heading.evaluate(
      (element) => getComputedStyle(element).color,
    );
    expect(primaryColor).not.toBe(secondaryColor);
    await chevron.hover();
    await expect(heading).toHaveCSS("color", primaryColor);
    await action.hover();
    await expect(heading).toHaveCSS("color", secondaryColor);

    await chevron.click();
    await expect(group).toHaveAttribute("open", "true");
  });

  test("fig-group toggle-target binds every match and replaces default toggles", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-group
          id="group"
          collapsible
          open
          toggle-target=".group-toggle"
        >
          <fig-header borderless>
            <h3>Advanced</h3>
            <span
              id="toggle-text"
              class="group-toggle"
              role="note"
              tabindex="-1"
              aria-expanded="authored"
            >Toggle text</span>
            <button id="toggle-button" class="group-toggle" type="button">
              Toggle button
            </button>
          </fig-header>
          <p>Body</p>
        </fig-group>
      `;
    });

    const group = page.locator("#group");
    const heading = group.locator(":scope > fig-header > h3");
    const chevron = group.locator(
      ":scope > fig-header > .fig-group-chevron",
    );
    const textToggle = page.locator("#toggle-text");
    const buttonToggle = page.locator("#toggle-button");

    await expect(heading).not.toHaveAttribute("data-fig-group-toggle");
    await expect(heading).not.toHaveAttribute("role");
    await expect(heading).not.toHaveAttribute("tabindex");
    await expect(chevron).not.toHaveAttribute("data-fig-group-toggle");
    await expect(textToggle).toHaveAttribute("data-fig-group-toggle", "");
    await expect(textToggle).toHaveAttribute("role", "button");
    await expect(textToggle).toHaveAttribute("tabindex", "0");
    await expect(textToggle).toHaveAttribute("aria-expanded", "true");
    await expect(buttonToggle).toHaveAttribute("data-fig-group-toggle", "");
    await expect(buttonToggle).toHaveAttribute("aria-expanded", "true");

    await heading.click();
    await chevron.click();
    await expect(group).toHaveAttribute("open", "");

    await textToggle.click();
    await expect(group).toHaveAttribute("open", "false");
    await expect(textToggle).toHaveAttribute("aria-expanded", "false");
    await expect(buttonToggle).toHaveAttribute("aria-expanded", "false");

    await textToggle.press(" ");
    await expect(group).toHaveAttribute("open", "true");
    await buttonToggle.press("Enter");
    await expect(group).toHaveAttribute("open", "false");

    await group.evaluate((element) =>
      element.setAttribute("toggle-target", "#toggle-button"),
    );
    await expect(textToggle).not.toHaveAttribute("data-fig-group-toggle");
    await expect(textToggle).toHaveAttribute("role", "note");
    await expect(textToggle).toHaveAttribute("tabindex", "-1");
    await expect(textToggle).toHaveAttribute("aria-expanded", "authored");
    await textToggle.click();
    await expect(group).toHaveAttribute("open", "false");
    await buttonToggle.click();
    await expect(group).toHaveAttribute("open", "true");
  });

  test("fig-group toggle-target falls back for invalid or unmatched selectors", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-group
          id="unmatched"
          name="Unmatched"
          collapsible
          toggle-target=".missing"
        >
          <p>Body</p>
        </fig-group>
        <fig-group
          id="invalid"
          name="Invalid"
          collapsible
          toggle-target="["
        >
          <p>Body</p>
        </fig-group>
      `;
    });

    for (const id of ["unmatched", "invalid"]) {
      const group = page.locator(`#${id}`);
      const heading = group.locator(":scope > fig-header > h3");
      const chevron = group.locator(
        ":scope > fig-header > .fig-group-chevron",
      );
      await expect(heading).toHaveAttribute("data-fig-group-toggle", "");
      await expect(chevron).toHaveAttribute("data-fig-group-toggle", "");
      await heading.click();
      await expect(group).toHaveAttribute("open", "true");
      await chevron.click();
      await expect(group).toHaveAttribute("open", "false");
    }
  });

  test("fig-group propagates compact to generated and custom headers", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-group id="generated" name="Generated" compact>
          <p>Body</p>
        </fig-group>
        <fig-group id="custom" compact>
          <fig-header compact="false"><h3>Custom</h3></fig-header>
          <p>Body</p>
        </fig-group>
      `;
    });

    const generatedGroup = page.locator("#generated");
    const generatedHeader = generatedGroup.locator(":scope > fig-header");
    const customGroup = page.locator("#custom");
    const customHeader = customGroup.locator(":scope > fig-header");
    await expect(generatedHeader).toHaveAttribute("compact", "");
    await expect(customHeader).toHaveAttribute("compact", "");
    await expect(generatedHeader).toHaveCSS("height", "32px");

    await generatedGroup.evaluate((group) => group.removeAttribute("compact"));
    await customGroup.evaluate((group) => group.removeAttribute("compact"));
    await expect(generatedHeader).not.toHaveAttribute("compact");
    await expect(customHeader).toHaveAttribute("compact", "false");
    await expect(generatedHeader).toHaveCSS("height", "40px");

    await generatedGroup.evaluate((group) => group.setAttribute("compact", ""));
    await customGroup.evaluate((group) => group.setAttribute("compact", ""));
    await expect(generatedHeader).toHaveAttribute("compact", "");
    await expect(customHeader).toHaveAttribute("compact", "");
  });

  test("fig-group applies tokenized focus outline to collapsible header", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-group id="group" name="Advanced" collapsible>
          <p>Body</p>
        </fig-group>
      `;
    });
    await page.waitForTimeout(100);

    const group = page.locator("#group");
    const header = page.locator("#group > fig-header");
    const heading = page.locator("#group > fig-header h3");
    const headingId = await heading.getAttribute("id");
    expect(headingId).toBeTruthy();
    await expect(group).toHaveAttribute("role", "group");
    await expect(group).toHaveAttribute("aria-labelledby", headingId || "");
    await expect(page.getByRole("group", { name: "Advanced" })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Advanced" })).toHaveCount(1);
    await expect(header).not.toHaveAttribute("role");
    await expect(header).not.toHaveAttribute("tabindex");
    await expect(header).not.toHaveAttribute("aria-expanded");
    await expect(heading).toHaveAttribute("role", "button");
    await expect(heading).toHaveAttribute("tabindex", "0");
    await expect(heading).toHaveAttribute("aria-expanded", "false");
    const headingLayout = await heading.evaluate((element) => {
      const chevron = element.previousElementSibling;
      if (!chevron) throw new Error("Missing group chevron");
      if (!chevron.matches(".fig-group-chevron")) {
        throw new Error("Chevron is not immediately before heading");
      }
      const headingRect = element.getBoundingClientRect();
      const chevronRect = chevron.getBoundingClientRect();
      return {
        display: getComputedStyle(element).display,
        chevronParent: chevron.parentElement?.tagName,
        chevronSize: chevron.getAttribute("size"),
        chevronWidth: getComputedStyle(chevron).width,
        centerDelta: Math.abs(
          (headingRect.top + headingRect.bottom) / 2 -
            (chevronRect.top + chevronRect.bottom) / 2,
        ),
      };
    });
    expect(headingLayout.display).toBe("block");
    expect(headingLayout.chevronParent).toBe("FIG-HEADER");
    expect(headingLayout.chevronSize).toBe("small");
    expect(headingLayout.chevronWidth).toBe("16px");
    expect(headingLayout.centerDelta).toBeCloseTo(0, 5);

    await heading.focus();
    const focusStyle = await header.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineOffset: style.outlineOffset,
        focusOutlineRadius: style.getPropertyValue("--figma-focus-outline-radius").trim(),
        borderRadius: style.borderRadius,
      };
    });
    expect(focusStyle).toEqual({
      outlineStyle: "solid",
      outlineWidth: "1px",
      outlineOffset: "1px",
      focusOutlineRadius: "0.3125rem",
      borderRadius: "5px",
    });
    await expect(heading).toHaveCSS("outline-style", "none");

    await page.keyboard.press("Enter");
    await expect(heading).toHaveAttribute("aria-expanded", "true");
    await expect(group).toHaveAttribute("open", "true");
  });
});

test.describe("color input accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-input-color"),
        customElements.whenDefined("fig-input-text"),
        customElements.whenDefined("fig-input-number"),
      ]);
    });
  });

  test("fig-input-color labels generated hex and opacity controls", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <p id="color-hint">Use hex and opacity values.</p>
        <fig-input-color
          id="color"
          value="#0D99FF"
          aria-label="Fill"
          aria-describedby="color-hint"
          aria-required="true"
        ></fig-input-color>
      `;
    });
    await page.waitForTimeout(150);

    const state = () =>
      page.locator("#color").evaluate((host) => {
        const hex = host.querySelector("fig-input-text input");
        const alpha = host.querySelector("fig-input-number input");
        return {
          role: host.getAttribute("role"),
          hostDisabled: host.getAttribute("aria-disabled"),
          hexLabel: hex?.getAttribute("aria-label"),
          hexDescribedBy: hex?.getAttribute("aria-describedby"),
          hexRequired: hex?.getAttribute("aria-required"),
          alphaLabel: alpha?.getAttribute("aria-label"),
          alphaDescribedBy: alpha?.getAttribute("aria-describedby"),
          alphaRequired: alpha?.getAttribute("aria-required"),
          alphaValueText: alpha?.getAttribute("aria-valuetext"),
          hexDisabled: (hex as HTMLInputElement | null)?.disabled,
          alphaDisabled: (alpha as HTMLInputElement | null)?.disabled,
        };
      });

    await expect.poll(state).toEqual({
      role: "group",
      hostDisabled: null,
      hexLabel: "Fill hex color",
      hexDescribedBy: "color-hint",
      hexRequired: "true",
      alphaLabel: "Fill opacity",
      alphaDescribedBy: "color-hint",
      alphaRequired: "true",
      alphaValueText: "100%",
      hexDisabled: false,
      alphaDisabled: false,
    });

    await page.locator("#color fig-input-text input").focus();
    const hexFocusStyles = await page.locator("#color").evaluate((host) => {
      const hexHost = host.querySelector("fig-input-text");
      const hostStyle = getComputedStyle(host);
      const hexStyle = hexHost ? getComputedStyle(hexHost) : null;
      return {
        hostOutlineStyle: hostStyle.outlineStyle,
        hexOutlineStyle: hexStyle?.outlineStyle,
      };
    });
    expect(hexFocusStyles).toEqual({
      hostOutlineStyle: "solid",
      hexOutlineStyle: "none",
    });

    await page.locator("#color fig-input-number input").focus();
    const opacityFocusStyles = await page.locator("#color").evaluate((host) => {
      const opacityHost = host.querySelector("fig-input-number");
      const hostStyle = getComputedStyle(host);
      const opacityStyle = opacityHost ? getComputedStyle(opacityHost) : null;
      return {
        hostOutlineStyle: hostStyle.outlineStyle,
        opacityOutlineStyle: opacityStyle?.outlineStyle,
        opacityBoxShadow: opacityStyle?.boxShadow,
      };
    });
    expect(opacityFocusStyles.hostOutlineStyle).toBe("solid");
    expect(opacityFocusStyles.opacityOutlineStyle).toBe("none");
    expect(opacityFocusStyles.opacityBoxShadow).not.toBe("none");

    await page.locator("#color").evaluate((host) => {
      host.setAttribute("aria-label", "Stroke");
      host.setAttribute("disabled", "");
    });

    await expect.poll(state).toEqual({
      role: "group",
      hostDisabled: "true",
      hexLabel: "Stroke hex color",
      hexDescribedBy: "color-hint",
      hexRequired: "true",
      alphaLabel: "Stroke opacity",
      alphaDescribedBy: "color-hint",
      alphaRequired: "true",
      alphaValueText: "100%",
      hexDisabled: true,
      alphaDisabled: true,
    });
  });
});

extendedDescribe("gradient popup availability", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.addStyleTag({ url: "/fig-editor.css" });
    await page.evaluate(() =>
      customElements.whenDefined("fig-input-gradient"),
    );
  });

  test("opens fig-popup-gradient when the editor bundle registers later", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-gradient
          id="late-gradient"
          edit="picker"
          value='{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#14AE5C","opacity":100}]}}'
        ></fig-input-gradient>
      `;
    });

    const gradient = page.locator("#late-gradient");
    await expect(page.locator('dialog[is="fig-popup-gradient"]')).toHaveCount(0);

    await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
    await page.evaluate(() => customElements.whenDefined("fig-popup-gradient"));
    await expect(gradient.locator("fig-swatch")).toHaveCount(1);
    await expect(gradient.locator("fig-fill-picker")).toHaveCount(0);

    await gradient.locator("fig-swatch").click();
    const popup = page.locator('dialog[is="fig-popup-gradient"]');
    await expect(popup).toHaveAttribute("open", "true");
    await expect(popup.locator("fig-gradient-editor")).toHaveCount(1);
    await expect
      .poll(() =>
        popup.evaluate((element: any) => element.value.type),
      )
      .toBe("linear");
  });

  test("syncs popup edits back to fig-input-gradient", async ({ page }) => {
    await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-gradient
          id="gradient"
          edit="picker"
          value='{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#14AE5C","opacity":100}]}}'
        ></fig-input-gradient>
      `;
      root.querySelector("#gradient")?.addEventListener("input", (event) => {
        event.currentTarget?.setAttribute(
          "data-detail",
          JSON.stringify((event as CustomEvent).detail),
        );
      });
    });

    const gradient = page.locator("#gradient");
    await gradient.locator("fig-swatch").click();
    const popup = page.locator('dialog[is="fig-popup-gradient"]');
    await popup.locator(".fig-fill-picker-gradient-rotate").click();

    await expect
      .poll(() =>
        gradient.evaluate((element: any) => element.value.gradient.angle),
      )
      .toBe(180);
    await expect
      .poll(() =>
        gradient.evaluate((element) =>
          JSON.parse(element.getAttribute("data-detail") || "{}"),
        ),
      )
      .toMatchObject({
        type: "gradient",
        gradient: { angle: 180 },
      });
  });

  test("gradient stop color picker stacks above the editor and stays open through a color drag", async ({
    page,
  }) => {
    await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
    await page.evaluate(() => {
      document.querySelector("#fixture-root")!.innerHTML = `
        <fig-input-gradient
          id="gradient"
          edit="picker"
          value='{"type":"gradient","gradient":{"type":"linear","stops":[{"position":0,"color":"#0D99FF"},{"position":50,"color":"#9747FF"},{"position":100,"color":"#14AE5C"}]}}'
        ></fig-input-gradient>
      `;
    });

    const gradient = page.locator("#gradient");
    await gradient.locator("fig-swatch").click();
    const gradientPopup = page.getByRole("dialog", { name: "Edit gradient" });
    const stop = gradientPopup.getByRole("button", { name: "Gradient stop 2" });
    await expect(stop.locator("fig-color-tip fig-swatch")).toHaveAttribute("tabindex", "-1");
    await stop.locator("fig-color-tip fig-swatch").click();
    const picker = page.getByRole("dialog", { name: "Color stop", exact: true });
    await expect(picker).toBeVisible();
    expect(
      await picker.evaluate((dialog) => dialog.matches(":popover-open")),
    ).toBe(true);
    const openedPicker = await picker.elementHandle();
    const handle = await picker
      .getByRole("slider", { name: "Color saturation and brightness" })
      .boundingBox();
    const plane = await picker.locator(".fig-fill-picker-color-area").boundingBox();
    if (!handle || !plane) throw new Error("Missing color picker drag bounds");

    const stopColor = () => gradient.evaluate((element) => {
      const control = element as HTMLElement & {
        value: { gradient: { stops: { color: string }[] } };
      };
      return control.value.gradient.stops[1].color;
    });
    const expectOriginalPickerOpen = async () => {
      expect(
        await openedPicker.evaluate((dialog) =>
          dialog.isConnected && (dialog as HTMLDialogElement).open,
        ),
      ).toBe(true);
      await expect(picker).toBeVisible();
    };

    const initialColor = await stopColor();
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    try {
      await page.mouse.move(
        plane.x + plane.width * 0.35,
        plane.y + plane.height * 0.55,
        { steps: 4 },
      );
      await expect.poll(stopColor).not.toBe(initialColor);
      await expectOriginalPickerOpen();
      const intermediateColor = await stopColor();

      await page.mouse.move(
        plane.x + plane.width * 0.75,
        plane.y + plane.height * 0.3,
        { steps: 4 },
      );
      await expect.poll(stopColor).not.toBe(intermediateColor);
      await expectOriginalPickerOpen();
    } finally {
      await page.mouse.up();
    }
    await expectOriginalPickerOpen();

    // Let the popup finish handling the pointer release before pressing Escape.
    await page.evaluate(
      () => new Promise<void>((resolve) => requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve());
      })),
    );
    await page.keyboard.press("Escape");
    await expect(picker).toBeHidden();
    await expect(gradientPopup).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gradientPopup).toBeHidden();
  });
});

extendedDescribe("fill picker accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.addStyleTag({ url: "/fig-editor.css" });
    await page.addScriptTag({ type: "module", url: "/fig-editor.js" });
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-fill-picker"),
        customElements.whenDefined("fig-input-gradient"),
        customElements.whenDefined("fig-swatch"),
        customElements.whenDefined("fig-button"),
        customElements.whenDefined("fig-select"),
        customElements.whenDefined("fig-slider"),
        customElements.whenDefined("fig-handle"),
      ]);
    });
  });

  test("gradient tip picker returns focus to its stop on Escape", async ({ page }) => {
    await page.locator("#fixture-root").evaluate(root => {
      root.innerHTML = '<fig-input-gradient mode="tip" style="margin-top:40px"></fig-input-gradient><button>After</button>';
    });
    const stop = page.locator("fig-handle[data-stop-index]").first();
    const swatch = stop.locator("fig-color-tip fig-swatch");
    const dialog = page.locator("dialog.fig-fill-picker-dialog:visible");
    await stop.focus();
    for (const key of ["Enter", "Space", "click"]) {
      if (key === "click") await swatch.click();
      else await page.keyboard.press(key);
      await expect(dialog).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(stop).toBeFocused();
      await expect(swatch).toHaveJSProperty("tabIndex", -1);
    }
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "After" })).toBeFocused();
  });

  test("names trigger swatches and generated dialog controls", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-fill-picker
          id="picker"
          mode="solid,gradient"
          aria-label="Layer fill"
          value='{"type":"solid","color":"#0D99FF"}'
        >
          <fig-swatch background="#0D99FF"></fig-swatch>
        </fig-fill-picker>
      `;
    });
    await page.waitForTimeout(100);

    await expect(page.locator("#picker fig-swatch")).toHaveAttribute(
      "aria-label",
      "Open Layer fill",
    );
    await page.locator("#picker fig-swatch").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("dialog.fig-fill-picker-dialog")).toHaveAttribute(
      "open",
      "true",
    );
    const numberInputs = page.locator(
      "dialog.fig-fill-picker-dialog .fig-fill-picker-inputs fig-input-number",
    );
    await expect(numberInputs).toHaveCount(1);
    await expect(numberInputs.first()).toHaveAttribute("steppers", "false");
    await expect(numberInputs.locator(".fig-steppers")).toHaveCount(0);

    const state = await page.evaluate(() => {
      const dialog = document.querySelector("dialog.fig-fill-picker-dialog");
      const closeButton = dialog?.querySelector(".fig-fill-picker-close");
      const eyedropper = dialog?.querySelector(".fig-fill-picker-eyedropper");
      const fillType = dialog?.querySelector(".fig-fill-picker-type");
      const fillTypeTrigger = fillType?.shadowRoot?.querySelector("fig-button");
      const inputMode = dialog?.querySelector(".fig-fill-picker-input-mode");
      const handle = dialog?.querySelector("fig-handle");
      const hue = dialog?.querySelector('fig-slider[type="hue"] input[type="range"]');
      const opacity = dialog?.querySelector(
        'fig-slider[type="opacity"] input[type="range"]',
      );
      return {
        closeLabel: closeButton?.getAttribute("aria-label"),
        eyedropperLabel: eyedropper?.getAttribute("aria-label"),
        fillTypeLabel: fillTypeTrigger?.getAttribute("aria-label"),
        eyedropperWidth: eyedropper?.getBoundingClientRect().width,
        inputModeWidth: inputMode?.getBoundingClientRect().width,
        handleLabel: handle?.getAttribute("aria-label"),
        hueLabel: hue?.getAttribute("aria-label"),
        opacityLabel: opacity?.getAttribute("aria-label"),
      };
    });

    expect(state).toEqual({
      closeLabel: "Close fill picker",
      eyedropperLabel: "Sample color",
      fillTypeLabel: "Fill type",
      eyedropperWidth: 56,
      inputModeWidth: 56,
      handleLabel: "Color saturation and brightness",
      hueLabel: "Hue",
      opacityLabel: "Opacity",
    });
  });

  test("default angular gradient swatch uses the upright angle", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-fill-picker id="angular-default" mode="gradient">
          <fig-swatch></fig-swatch>
        </fig-fill-picker>
      `;
    });
    await page.waitForTimeout(100);

    await page.locator("#angular-default fig-swatch").click();
    const state = await page.locator("#angular-default").evaluate((picker) => {
      const typeSelect = document.querySelector(
        "dialog.fig-fill-picker-dialog .fig-fill-picker-gradient-type",
      );
      if (!(typeSelect instanceof HTMLElement)) {
        throw new Error("Missing gradient type select");
      }
      typeSelect.dispatchEvent(
        new CustomEvent("change", {
          bubbles: true,
          detail: "angular",
        }),
      );

      return {
        angle: picker.value.gradient.angle,
        background: picker
          .querySelector("fig-swatch")
          ?.getAttribute("background"),
      };
    });

    expect(state.angle).toBe(180);
    expect(state.background).toMatch(/^conic-gradient\(from 180deg,/);
  });

  test("fig-input-gradient picker mode opens gradient popup on Enter", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-gradient
          id="gradient"
          edit="picker"
          value='{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#14AE5C","opacity":100}]}}'
        ></fig-input-gradient>
      `;
    });
    await page.waitForTimeout(100);

    const gradient = page.locator("#gradient");
    await expect(gradient).toHaveAttribute("tabindex", "0");
    await gradient.evaluate((host) => host.focus());
    await expect(gradient).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.locator('dialog[is="fig-popup-gradient"]')).toHaveAttribute(
      "open",
      "true",
    );
  });
});

test.describe("remaining accessibility contracts", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-tabs"),
        customElements.whenDefined("fig-segmented-control"),
        customElements.whenDefined("fig-chooser"),
        customElements.whenDefined("fig-choice"),
        customElements.whenDefined("fig-menu"),
        customElements.whenDefined("fig-easing-curve"),
        customElements.whenDefined("fig-origin-grid"),
        customElements.whenDefined("fig-input-fill"),
        customElements.whenDefined("fig-input-gradient"),
        customElements.whenDefined("fig-input-palette"),
        customElements.whenDefined("fig-spinner"),
        customElements.whenDefined("fig-shimmer"),
        customElements.whenDefined("fig-skeleton"),
        customElements.whenDefined("fig-handle"),
        customElements.whenDefined("fig-color-tip"),
        customElements.whenDefined("fig-layer"),
        customElements.whenDefined("fig-toast"),
      ]);
    });
  });

  test("fig-chooser value=\"\" keeps no selection and omitted value still picks the first choice", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-chooser id="empty" value="">
          <fig-choice value="a">A</fig-choice>
          <fig-choice value="b">B</fig-choice>
        </fig-chooser>
        <fig-chooser id="default">
          <fig-choice value="a">A</fig-choice>
          <fig-choice value="b">B</fig-choice>
        </fig-chooser>
        <fig-chooser id="clearable" value="b">
          <fig-choice value="a">A</fig-choice>
          <fig-choice value="b">B</fig-choice>
        </fig-chooser>
      `;
    });

    const empty = page.locator("#empty");
    const fallback = page.locator("#default");
    const clearable = page.locator("#clearable");

    await expect
      .poll(() =>
        empty.evaluate((chooser) => ({
          value: chooser.value,
          selected: chooser.querySelectorAll("fig-choice[selected]").length,
        })),
      )
      .toEqual({ value: "", selected: 0 });
    await expect
      .poll(() =>
        fallback.evaluate((chooser) => ({
          value: chooser.value,
          selected: chooser.querySelector("fig-choice[selected]")?.getAttribute("value"),
        })),
      )
      .toEqual({ value: "a", selected: "a" });

    const events = await clearable.evaluate((chooser) => {
      const received = [];
      chooser.addEventListener("input", (event) => {
        received.push({ type: event.type, detail: event.detail });
      });
      chooser.addEventListener("change", (event) => {
        received.push({ type: event.type, detail: event.detail });
      });
      chooser.value = "";
      return {
        received,
        value: chooser.value,
        attr: chooser.getAttribute("value"),
        selected: chooser.querySelectorAll("fig-choice[selected]").length,
        selectedChoice: chooser.selectedChoice,
      };
    });
    expect(events).toEqual({
      received: [],
      value: "",
      attr: "",
      selected: 0,
      selectedChoice: null,
    });

    await clearable.evaluate((chooser) => {
      chooser.value = null;
    });
    await expect(clearable).toHaveAttribute("value", "");
    expect(
      await clearable.evaluate((chooser) => chooser.querySelectorAll("fig-choice[selected]").length),
    ).toBe(0);
  });

  test("fig-chooser arrows move focus while Enter and clicks select", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-chooser id="keyboard-chooser" value="">
          <fig-choice value="a"><span>A</span></fig-choice>
          <fig-choice value="b"><span>B</span></fig-choice>
          <fig-choice value="c"><span>C</span></fig-choice>
        </fig-chooser>
      `;
      const chooser = document.querySelector("#keyboard-chooser");
      chooser.__events = [];
      chooser.addEventListener("input", (event) => {
        chooser.__events.push(["input", event.detail]);
      });
      chooser.addEventListener("change", (event) => {
        chooser.__events.push(["change", event.detail]);
      });
    });

    const chooser = page.locator("#keyboard-chooser");
    const first = chooser.locator('fig-choice[value="a"]');
    const second = chooser.locator('fig-choice[value="b"]');
    const third = chooser.locator('fig-choice[value="c"]');

    await first.focus();
    await first.press("ArrowDown");
    await expect(second).toBeFocused();
    await expect(chooser).toHaveAttribute("value", "");
    await expect(chooser.locator("fig-choice[selected]")).toHaveCount(0);
    expect(await chooser.evaluate((element) => element.__events)).toEqual([]);

    await second.press("Enter");
    await expect(second).toHaveAttribute("selected", "");
    await expect(second.locator(":scope > span")).toHaveAttribute("selected", "");
    await expect(chooser).toHaveAttribute("value", "b");
    expect(await chooser.evaluate((element) => element.__events)).toEqual([
      ["input", "b"],
      ["change", "b"],
    ]);
    await second.evaluate((choice) => {
      choice.append(document.createElement("em"));
    });
    await expect(second.locator(":scope > em")).toHaveAttribute("selected", "");

    await third.click();
    await expect(third).toHaveAttribute("selected", "");
    await expect(third.locator(":scope > span")).toHaveAttribute("selected", "");
    await expect(second.locator(":scope > span")).not.toHaveAttribute("selected");
    await expect(second.locator(":scope > em")).not.toHaveAttribute("selected");
    await expect(chooser).toHaveAttribute("value", "c");
    expect(await chooser.evaluate((element) => element.__events)).toEqual([
      ["input", "b"],
      ["change", "b"],
      ["input", "c"],
      ["change", "c"],
    ]);
  });

  test("fig-chooser stretches choices in vertical layouts", async ({ page }) => {
    const widths = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-chooser id="vertical-stretch-chooser" layout="vertical" style="width: 240px;">
          <fig-choice value="palette">
            <fig-input-palette value="#FF6B6B,#FFA07A,#FFD700,#FF4500" fixed disabled full></fig-input-palette>
          </fig-choice>
        </fig-chooser>
      `;
      await new Promise(requestAnimationFrame);

      const chooser = root.querySelector<HTMLElement>(
        "#vertical-stretch-chooser",
      )!;
      const choice = chooser.querySelector<HTMLElement>("fig-choice")!;
      const palette =
        choice.querySelector<HTMLElement>("fig-input-palette")!;
      const style = getComputedStyle(chooser);
      return {
        content: Math.round(
          chooser.clientWidth -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight),
        ),
        choice: Math.round(choice.getBoundingClientRect().width),
        palette: Math.round(palette.getBoundingClientRect().width),
      };
    });

    expect(widths).toEqual({
      content: 240,
      choice: 240,
      palette: 240,
    });
  });

  test("fig-chooser keeps overflow controls at the edges after delayed choice writes", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-chooser id="delayed-chooser" layout="horizontal" style="width: 120px;">
          <fig-choice value="choice-0">Choice 0</fig-choice>
          <fig-choice value="choice-1">Choice 1</fig-choice>
        </fig-chooser>
      `;
    });

    const chooser = page.locator("#delayed-chooser");
    await chooser.evaluate((element) => {
      const fragment = document.createDocumentFragment();
      for (let index = 2; index < 8; index += 1) {
        const choice = document.createElement("fig-choice");
        choice.setAttribute("value", `choice-${index}`);
        choice.textContent = `Choice ${index}`;
        fragment.append(choice);
      }
      element.append(fragment);
    });

    await expect
      .poll(() =>
        chooser.evaluate((element) => ({
          choices: element.querySelectorAll(":scope > fig-choice").length,
          startAtStart:
            element.firstElementChild?.getAttribute("data-fig-chooser-nav") ===
            "start",
          endAtEnd:
            element.lastElementChild?.getAttribute("data-fig-chooser-nav") ===
            "end",
        })),
      )
      .toEqual({
        choices: 8,
        startAtStart: true,
        endAtEnd: true,
      });
  });

  test("fig-chooser only applies drag styles after pointer movement", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-chooser
          id="drag-cursor-chooser"
          layout="horizontal"
          overflow="scrollbar"
          style="width: 120px; max-width: 120px;"
        >
          <fig-choice value="a" style="min-width: 96px;">A</fig-choice>
          <fig-choice value="b" style="min-width: 96px;">B</fig-choice>
        </fig-chooser>
      `;
    });

    const chooser = page.locator("#drag-cursor-chooser");
    const bounds = await chooser.boundingBox();
    if (!bounds) throw new Error("Missing chooser bounds");
    const startX = bounds.x + bounds.width / 2;
    const startY = bounds.y + bounds.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await expect(chooser).not.toHaveAttribute("style", /cursor/);
    await expect(chooser).not.toHaveAttribute("style", /user-select/);

    await page.mouse.move(startX + 2, startY);
    await expect(chooser).not.toHaveAttribute("style", /cursor/);

    await page.mouse.move(startX + 8, startY);
    await expect(chooser).toHaveCSS("cursor", "grabbing");
    await expect(chooser).toHaveCSS("user-select", "none");

    await page.mouse.up();
    await expect(chooser).not.toHaveAttribute("style", /cursor/);
    await expect(chooser).not.toHaveAttribute("style", /user-select/);
  });

  test("fig-chooser drag-to-scroll takes priority over native image dragging", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const image =
        "data:image/svg+xml," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="red"/></svg>',
        );
      const choices = Array.from({ length: 4 }, (_, index) => `
        <fig-choice value="${index}" style="min-width: 96px;">
          <fig-image src="${image}" alt="" style="width: 80px;"></fig-image>
        </fig-choice>
      `).join("");
      root.innerHTML = `
        <fig-chooser
          id="image-chooser"
          layout="horizontal"
          overflow="scrollbar"
          style="width: 120px; max-width: 120px;"
        >${choices}</fig-chooser>
        <fig-chooser
          id="native-image-chooser"
          layout="horizontal"
          drag="false"
          style="width: 120px; max-width: 120px;"
        >${choices}</fig-chooser>
      `;
    });

    const chooser = page.locator("#image-chooser");
    const image = chooser.locator("img").first();
    const imageRect = await image.boundingBox();
    if (!imageRect) throw new Error("Missing chooser image bounds");

    await image.hover();
    await page.mouse.down();
    await page.mouse.move(
      imageRect.x + imageRect.width / 2 - 80,
      imageRect.y + imageRect.height / 2,
      { steps: 5 },
    );
    await page.mouse.up();

    await expect
      .poll(() => chooser.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);

    const nativeDragAllowed = await page
      .locator("#native-image-chooser img")
      .first()
      .evaluate((element) =>
        element.dispatchEvent(
          new DragEvent("dragstart", { bubbles: true, cancelable: true }),
        ),
      );
    expect(nativeDragAllowed).toBe(true);
  });

  test("fig-chooser does not override user scrolling when descendant media loads", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");

      const chooser = document.createElement("fig-chooser");
      chooser.setAttribute("layout", "horizontal");
      chooser.setAttribute("overflow", "scrollbar");
      chooser.setAttribute("scroll-behavior", "auto");
      chooser.setAttribute("value", "choice-0");
      chooser.style.width = "120px";
      chooser.style.maxWidth = "120px";

      const image = document.createElement("img");
      Object.defineProperty(image, "complete", {
        configurable: true,
        value: false,
      });

      for (let index = 0; index < 4; index += 1) {
        const choice = document.createElement("fig-choice");
        choice.setAttribute("value", `choice-${index}`);
        choice.style.width = "96px";
        choice.textContent = `Choice ${index}`;
        if (index === 3) choice.append(image);
        chooser.append(choice);
      }
      root.append(chooser);

      for (let frame = 0; frame < 5; frame += 1) {
        await new Promise(requestAnimationFrame);
      }

      chooser.scrollLeft = 80;
      await new Promise(requestAnimationFrame);
      const beforeLoad = chooser.scrollLeft;

      image.dispatchEvent(new Event("load"));
      for (let frame = 0; frame < 3; frame += 1) {
        await new Promise(requestAnimationFrame);
      }

      return {
        beforeLoad,
        afterLoad: chooser.scrollLeft,
      };
    });

    expect(state.beforeLoad).toBeGreaterThan(0);
    expect(state.afterLoad).toBe(state.beforeLoad);
  });

  test("fig-chooser restores light-DOM overflow buttons after choices are replaced", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = Array.from({ length: 6 }, (_, index) => {
        return `<fig-choice value="choice-${index}" style="min-width: 96px; height: 24px;">Choice ${index}</fig-choice>`;
      }).join("");
      root.innerHTML = `
        <fig-chooser
          id="chooser"
          layout="horizontal"
          style="width: 120px; max-width: 120px;"
        >${choices}</fig-chooser>
      `;
    });

    await expect
      .poll(() =>
        page.locator("#chooser").evaluate((chooser) => {
          return {
            navButtons: chooser.querySelectorAll("[data-fig-chooser-nav]").length,
            hasEndOverflow: chooser.classList.contains("overflow-end"),
            hasStartOverflow: chooser.classList.contains("overflow-start"),
            scrollLeft: chooser.scrollLeft,
          };
        }),
      )
      .toEqual({
        navButtons: 2,
        hasEndOverflow: true,
        hasStartOverflow: false,
        scrollLeft: 0,
      });

    await page.locator("#chooser").evaluate((chooser) => {
      chooser.innerHTML = `
        <fig-choice value="new-0" style="min-width: 96px; height: 24px;">New 0</fig-choice>
        <fig-choice value="new-1" style="min-width: 96px; height: 24px;">New 1</fig-choice>
        <fig-choice value="new-2" style="min-width: 96px; height: 24px;">New 2</fig-choice>
        <fig-choice value="new-3" style="min-width: 96px; height: 24px;">New 3</fig-choice>
      `;
    });

    await expect
      .poll(() =>
        page.locator("#chooser").evaluate((chooser) => {
          const navEnd = chooser.querySelector('[data-fig-chooser-nav="end"]');
          return {
            choices: chooser.querySelectorAll("fig-choice").length,
            directChoices: chooser.querySelectorAll(":scope > fig-choice").length,
            legacyScroller: chooser.querySelectorAll(":scope > [data-fig-chooser-scroll]").length,
            navButtons: chooser.querySelectorAll("[data-fig-chooser-nav]").length,
            value: chooser.getAttribute("value"),
            hasEndOverflow: chooser.classList.contains("overflow-end"),
            navEndPosition: navEnd ? getComputedStyle(navEnd).position : null,
            navEndPointerEvents: navEnd ? getComputedStyle(navEnd).pointerEvents : null,
          };
        }),
      )
      .toEqual({
        choices: 4,
        directChoices: 4,
        legacyScroller: 0,
        navButtons: 2,
        value: "new-0",
        hasEndOverflow: true,
        navEndPosition: "sticky",
        navEndPointerEvents: "auto",
      });

    await page.locator("#chooser").evaluate((chooser) => {
      chooser.querySelector('fig-choice[value="new-2"]')?.click();
    });
    await expect(page.locator("#chooser")).toHaveAttribute("value", "new-2");

    await page.locator("#chooser").evaluate((chooser) => {
      chooser.scrollLeft = 0;
      const navEnd = chooser.querySelector('[data-fig-chooser-nav="end"]');
      navEnd?.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          button: 0,
        }),
      );
    });

    await expect
      .poll(() =>
        page.locator("#chooser").evaluate((chooser) => {
          const navEnd = chooser.querySelector('[data-fig-chooser-nav="end"]');
          if (chooser.scrollLeft <= 0) return null;
          if (!navEnd) return null;
          const chooserRect = chooser.getBoundingClientRect();
          const navEndRect = navEnd.getBoundingClientRect();
          return {
            scrollLeft: chooser.scrollLeft,
            navEndRightDelta: Math.round(navEndRect.right - chooserRect.right),
            navEndTopDelta: Math.round(navEndRect.top - chooserRect.top),
            navEndBottomDelta: Math.round(navEndRect.bottom - chooserRect.bottom),
          };
        }),
      )
      .toMatchObject({
        scrollLeft: expect.any(Number),
        navEndRightDelta: 0,
        navEndTopDelta: 0,
        navEndBottomDelta: 0,
      });

    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = Array.from({ length: 6 }, (_, index) => {
        return `<fig-choice value="vertical-${index}" style="height: 32px;">Vertical ${index}</fig-choice>`;
      }).join("");
      root.insertAdjacentHTML("beforeend", `
        <fig-chooser
          id="vertical-chooser"
          style="height: 72px; max-height: 72px; width: 120px;"
        >${choices}</fig-chooser>
      `);
    });

    await expect
      .poll(() =>
        page.locator("#vertical-chooser").evaluate((chooser) => {
          return {
            scrollTop: chooser.scrollTop,
            hasEndOverflow: chooser.classList.contains("overflow-end"),
            hasStartOverflow: chooser.classList.contains("overflow-start"),
          };
        }),
      )
      .toEqual({
        scrollTop: 0,
        hasEndOverflow: true,
        hasStartOverflow: false,
      });

    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.insertAdjacentHTML("beforeend", `
        <fig-chooser
          id="text-chooser"
          layout="vertical"
          value="option-a"
          full
          drag
          style="max-height: 190px; width: 240px;"
        >
          <fig-choice value="option-a" padding selected><span style="white-space: nowrap;">Option A</span></fig-choice>
          <fig-choice value="option-b" padding><span style="white-space: nowrap;">Option B</span></fig-choice>
          <fig-choice value="option-c" padding><span style="white-space: nowrap;">Option C</span></fig-choice>
          <fig-choice value="option-d" padding><span style="white-space: nowrap;">Option D</span></fig-choice>
          <fig-choice value="option-e" padding><span style="white-space: nowrap;">Option E</span></fig-choice>
          <fig-choice value="option-f" padding><span style="white-space: nowrap;">Option F</span></fig-choice>
        </fig-chooser>
      `);
    });

    await expect
      .poll(() =>
        page.locator("#text-chooser").evaluate((chooser) => {
          const navStart = chooser.querySelector('[data-fig-chooser-nav="start"]');
          const navEnd = chooser.querySelector('[data-fig-chooser-nav="end"]');
          return {
            scrollTop: chooser.scrollTop,
            hasEndOverflow: chooser.classList.contains("overflow-end"),
            hasStartOverflow: chooser.classList.contains("overflow-start"),
            navStartOpacity: navStart ? getComputedStyle(navStart).opacity : null,
            navEndOpacity: navEnd ? getComputedStyle(navEnd).opacity : null,
          };
        }),
      )
      .toEqual({
        scrollTop: 0,
        hasEndOverflow: true,
        hasStartOverflow: false,
        navStartOpacity: "0",
        navEndOpacity: "1",
      });

    await expect
      .poll(() =>
        page.locator("#vertical-chooser").evaluate((chooser) => {
          const navEnd = chooser.querySelector('[data-fig-chooser-nav="end"]');
          if (!navEnd) return null;
          chooser.scrollTop = 40;
          const chooserRect = chooser.getBoundingClientRect();
          const navEndRect = navEnd.getBoundingClientRect();
          return {
            scrollTop: chooser.scrollTop,
            navEndBottomDelta: Math.round(navEndRect.bottom - chooserRect.bottom),
          };
        }),
      )
      .toMatchObject({
        scrollTop: expect.any(Number),
        navEndBottomDelta: 0,
      });

    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="panel" style="width: 240px;">
          <fig-chooser id="panel-chooser" layout="horizontal" value="a" full drag>
            <fig-choice value="a" padding selected>Option A</fig-choice>
            <fig-choice value="b" padding>Option B</fig-choice>
            <fig-choice value="c" padding>Option C</fig-choice>
            <fig-choice value="d" padding>Option D</fig-choice>
            <fig-choice value="e" padding>Option E</fig-choice>
            <fig-choice value="f" padding>Option F</fig-choice>
          </fig-chooser>
        </div>
      `;
    });

    await expect
      .poll(() =>
        page.locator("#panel-chooser").evaluate((chooser) => {
          const panel = document.querySelector("#panel");
          if (!panel) return null;
          const chooserRect = chooser.getBoundingClientRect();
          const chooserStyle = getComputedStyle(chooser);
          return {
            panelWidth: Math.round(panel.getBoundingClientRect().width),
            chooserInlineFootprint: Math.round(
              chooserRect.width +
                parseFloat(chooserStyle.marginLeft) +
                parseFloat(chooserStyle.marginRight),
            ),
            scrollsHorizontally: chooser.scrollWidth > chooser.clientWidth,
          };
        }),
      )
      .toEqual({
        panelWidth: 240,
        chooserInlineFootprint: 240,
        scrollsHorizontally: true,
      });

    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = [
        "red",
        "blue",
        "green",
        "orange",
        "purple",
        "pink",
        "teal",
        "yellow",
      ]
        .map((color) => {
          return `<fig-choice value="${color}"><fig-swatch size="large" disabled></fig-swatch></fig-choice>`;
        })
        .join("");
      root.innerHTML = `
        <fig-chooser id="color-chooser" layout="horizontal" value="red" full drag style="width: 240px; max-width: 240px;">
          ${choices}
        </fig-chooser>
      `;
    });

    await expect
      .poll(() =>
        page.locator("#color-chooser").evaluate((chooser) => {
          const choices = Array.from(chooser.querySelectorAll(":scope > fig-choice"));
          const rects = choices.map((choice) => choice.getBoundingClientRect());
          const gaps = rects.slice(1).map((rect, index) =>
            Math.round(rect.left - rects[index].right),
          );
          return {
            scrollsHorizontally: chooser.scrollWidth > chooser.clientWidth,
            minChoiceWidth: Math.min(
              ...choices.map((choice) =>
                Math.round(choice.getBoundingClientRect().width),
              ),
            ),
            minGap: Math.min(...gaps),
            hasEndOverflow: chooser.classList.contains("overflow-end"),
            hasStartOverflow: chooser.classList.contains("overflow-start"),
          };
        }),
      )
      .toEqual({
        scrollsHorizontally: true,
        minChoiceWidth: 32,
        minGap: 8,
        hasEndOverflow: true,
        hasStartOverflow: false,
      });
  });

  test("fig-chooser supports grid column counts with fallback", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = Array.from({ length: 6 }, (_, index) => {
        return `<fig-choice value="choice-${index}">Choice ${index}</fig-choice>`;
      }).join("");
      root.innerHTML = `
        <fig-chooser id="grid-default" layout="grid">${choices}</fig-chooser>
        <fig-chooser id="grid-three" layout="grid" columns="3">${choices}</fig-chooser>
        <fig-chooser id="grid-invalid" layout="grid" columns="nope">${choices}</fig-chooser>
      `;
    });

    await expect
      .poll(() =>
        page.evaluate(() => {
          const columnCount = (selector: string) => {
            const chooser = document.querySelector(selector);
            if (!chooser) return null;
            const style = getComputedStyle(chooser);
            return {
              columns: style.gridTemplateColumns
                .split(" ")
                .filter(Boolean).length,
              columnVar: style
                .getPropertyValue("--fig-chooser-grid-columns")
                .trim(),
              rowGap: style.rowGap,
              hasFirstRowMarkers: Boolean(
                chooser.querySelector("[data-fig-chooser-first-row]"),
              ),
            };
          };

          return {
            defaultGrid: columnCount("#grid-default"),
            threeGrid: columnCount("#grid-three"),
            invalidGrid: columnCount("#grid-invalid"),
          };
        }),
      )
      .toEqual({
        defaultGrid: {
          columns: 2,
          columnVar: "",
          rowGap: "8px",
          hasFirstRowMarkers: false,
        },
        threeGrid: {
          columns: 3,
          columnVar: "3",
          rowGap: "8px",
          hasFirstRowMarkers: false,
        },
        invalidGrid: {
          columns: 2,
          columnVar: "",
          rowGap: "8px",
          hasFirstRowMarkers: false,
        },
      });
  });

  test("fig-chooser centers clicked choices and keyboard focus", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = Array.from({ length: 8 }, (_, index) => {
        return `<fig-choice value="choice-${index}" style="width: 72px; height: 32px;">Choice ${index}</fig-choice>`;
      }).join("");
      root.innerHTML = `
        <fig-chooser id="selection-scroll-chooser" layout="horizontal" value="choice-0" style="width: 200px; max-width: 200px;">
          ${choices}
        </fig-chooser>
      `;
    });

    await expect
      .poll(() =>
        page.locator("#selection-scroll-chooser").evaluate((chooser) => {
          return {
            scrollLeft: chooser.scrollLeft,
            hasEndOverflow: chooser.classList.contains("overflow-end"),
          };
        }),
      )
      .toEqual({
        scrollLeft: 0,
        hasEndOverflow: true,
      });

    await page.locator('#selection-scroll-chooser fig-choice[value="choice-2"]').click();

    await expect
      .poll(() =>
        page.locator("#selection-scroll-chooser").evaluate((chooser) => {
          const selected = chooser.querySelector('fig-choice[value="choice-2"]');
          if (!selected) return null;
          const chooserRect = chooser.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          const centerDelta = Math.round(
            selectedRect.left +
              selectedRect.width / 2 -
              (chooserRect.left + chooserRect.width / 2),
          );
          return {
            value: chooser.getAttribute("value"),
            scrollLeft: Math.round(chooser.scrollLeft),
            centerDelta,
          };
        }),
      )
      .toMatchObject({
        value: "choice-2",
        scrollLeft: expect.any(Number),
        centerDelta: 0,
      });

    await expect
      .poll(() =>
        page.locator("#selection-scroll-chooser").evaluate((chooser) => chooser.scrollLeft),
      )
      .toBeGreaterThan(0);

    await page.locator('#selection-scroll-chooser fig-choice[value="choice-2"]').press("ArrowRight");

    await expect
      .poll(() =>
        page.locator("#selection-scroll-chooser").evaluate((chooser) => {
          const selected = chooser.querySelector('fig-choice[value="choice-3"]');
          if (!selected) return null;
          const chooserRect = chooser.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          const centerDelta = Math.round(
            selectedRect.left +
              selectedRect.width / 2 -
              (chooserRect.left + chooserRect.width / 2),
          );
          return {
            value: chooser.getAttribute("value"),
            centerDelta,
            active: document.activeElement === selected,
          };
        }),
      )
      .toEqual({
        value: "choice-2",
        centerDelta: 0,
        active: true,
      });

    await page.locator('#selection-scroll-chooser fig-choice[value="choice-3"]').press("Enter");
    await expect(page.locator("#selection-scroll-chooser")).toHaveAttribute(
      "value",
      "choice-3",
    );
  });

  test("fig-chooser separates selection from scrolling when auto-scroll is disabled", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = Array.from({ length: 8 }, (_, index) => {
        const media = index === 0 ? "<video></video>" : "";
        return `<fig-choice value="choice-${index}" style="width: 72px; height: 32px;">Choice ${index}${media}</fig-choice>`;
      }).join("");
      root.innerHTML = `
        <fig-chooser
          id="manual-scroll-chooser"
          layout="horizontal"
          value="choice-0"
          auto-scroll="false"
          scroll-behavior="auto"
          style="width: 200px; max-width: 200px;"
        >
          ${choices}
        </fig-chooser>
      `;
      const chooser = document.querySelector("#manual-scroll-chooser");
      chooser.__events = [];
      chooser.addEventListener("input", (event) => {
        chooser.__events.push(["input", event.detail]);
      });
      chooser.addEventListener("change", (event) => {
        chooser.__events.push(["change", event.detail]);
      });
    });

    await expect
      .poll(() =>
        page.locator("#manual-scroll-chooser").evaluate((chooser) => ({
          scrollLeft: chooser.scrollLeft,
          value: chooser.value,
          autoScroll: chooser.autoScroll,
          scrollBehavior: chooser.scrollBehavior,
        })),
      )
      .toEqual({
        scrollLeft: 0,
        value: "choice-0",
        autoScroll: false,
        scrollBehavior: "auto",
      });

    await page.locator("#manual-scroll-chooser").evaluate(async (chooser) => {
      chooser.value = "choice-4";
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    });

    await expect
      .poll(() =>
        page.locator("#manual-scroll-chooser").evaluate((chooser) => ({
          scrollLeft: chooser.scrollLeft,
          value: chooser.value,
          selected: chooser.selectedChoice?.getAttribute("value"),
          events: chooser.__events,
        })),
      )
      .toEqual({
        scrollLeft: 0,
        value: "choice-4",
        selected: "choice-4",
        events: [],
      });

    const returnValue = await page
      .locator("#manual-scroll-chooser")
      .evaluate((chooser) => {
        return chooser.scrollSelectionIntoView({
          behavior: "auto",
          inline: "center",
        });
      });
    expect(returnValue).toBeUndefined();

    await expect
      .poll(() =>
        page.locator("#manual-scroll-chooser").evaluate((chooser) => {
          const selected = chooser.selectedChoice;
          if (!selected) return null;
          const chooserRect = chooser.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          return {
            scrollLeft: Math.round(chooser.scrollLeft),
            centerDelta: Math.round(
              selectedRect.left +
                selectedRect.width / 2 -
                (chooserRect.left + chooserRect.width / 2),
            ),
            events: chooser.__events,
          };
        }),
      )
      .toMatchObject({
        scrollLeft: expect.any(Number),
        centerDelta: 0,
        events: [],
      });

    await expect
      .poll(() =>
        page.locator("#manual-scroll-chooser").evaluate((chooser) => chooser.scrollLeft),
      )
      .toBeGreaterThan(0);

    const settled = await page
      .locator("#manual-scroll-chooser")
      .evaluate(async (chooser) => {
        chooser.scrollLeft = 0;
        chooser.setAttribute("columns", "3");
        chooser.style.width = "180px";
        chooser.style.maxWidth = "180px";
        chooser.setAttribute("layout", "vertical");
        chooser.style.height = "64px";
        chooser.style.maxHeight = "64px";
        chooser.querySelector("video")?.dispatchEvent(new Event("loadedmetadata"));
        chooser.append(
          Object.assign(document.createElement("fig-choice"), {
            textContent: "Choice 8",
          }),
        );
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        return {
          scrollLeft: chooser.scrollLeft,
          scrollTop: chooser.scrollTop,
          value: chooser.value,
          events: chooser.__events,
        };
      });
    expect(settled).toEqual({
      scrollLeft: 0,
      scrollTop: 0,
      value: "choice-4",
      events: [],
    });
  });

  test("fig-chooser prevents implicit focus scrolling when auto-scroll is disabled", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-chooser id="keyboard-scroll-chooser" layout="horizontal" value="choice-0" auto-scroll="false" style="width: 120px;">
          <fig-choice value="choice-0" style="width: 72px;">Choice 0</fig-choice>
          <fig-choice value="choice-1" style="width: 72px;">Choice 1</fig-choice>
          <fig-choice value="choice-2" style="width: 72px;">Choice 2</fig-choice>
        </fig-chooser>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const chooser = document.querySelector("#keyboard-scroll-chooser");
      const current = chooser.querySelector('[value="choice-0"]');
      const next = chooser.querySelector('[value="choice-1"]');
      const events = [];
      let focusOptions = null;
      next.focus = (options) => {
        focusOptions = options;
      };
      chooser.addEventListener("input", (event) => {
        events.push(["input", event.detail]);
      });
      chooser.addEventListener("change", (event) => {
        events.push(["change", event.detail]);
      });

      current.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        }),
      );
      await new Promise(requestAnimationFrame);

      return {
        value: chooser.value,
        scrollLeft: chooser.scrollLeft,
        focusOptions,
        events,
      };
    });

    expect(state).toEqual({
      value: "choice-0",
      scrollLeft: 0,
      focusOptions: { preventScroll: true },
      events: [],
    });
  });

  test("fig-chooser resolves scroll behavior for selection and overflow controls", async ({
    page,
  }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = Array.from({ length: 8 }, (_, index) => {
        return `<fig-choice value="choice-${index}" style="width: 72px;">Choice ${index}</fig-choice>`;
      }).join("");
      root.innerHTML = `
        <fig-chooser id="behavior-chooser" layout="horizontal" value="choice-0" scroll-behavior="auto" style="width: 160px;">
          ${choices}
        </fig-chooser>
      `;
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      const chooser = document.querySelector("#behavior-chooser");
      const scrollToCalls = [];
      const scrollByCalls = [];
      chooser.scrollTo = (options) => scrollToCalls.push(options);
      chooser.scrollBy = (options) => scrollByCalls.push(options);

      chooser.value = "choice-4";
      await new Promise(requestAnimationFrame);
      chooser
        .querySelector('[data-fig-chooser-nav="end"]')
        ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      chooser.scrollSelectionIntoView({ behavior: "smooth", inline: "end" });
      await new Promise(requestAnimationFrame);

      const attributeAuto = getComputedStyle(chooser).scrollBehavior;
      chooser.scrollBehavior = "smooth";
      const attributeSmooth = getComputedStyle(chooser).scrollBehavior;
      chooser.style.scrollBehavior = "auto";
      const cssOverride = getComputedStyle(chooser).scrollBehavior;

      return {
        scrollToBehaviors: scrollToCalls.map((options) => options.behavior),
        scrollByBehaviors: scrollByCalls.map((options) => options.behavior),
        attributeAuto,
        attributeSmooth,
        cssOverride,
        reflectedAttribute: chooser.getAttribute("scroll-behavior"),
      };
    });

    expect(state).toMatchObject({
      scrollByBehaviors: ["auto"],
      attributeAuto: "auto",
      attributeSmooth: "smooth",
      cssOverride: "auto",
      reflectedAttribute: "smooth",
    });
    expect(state.scrollToBehaviors.at(-1)).toBe("smooth");
    expect(state.scrollToBehaviors.slice(0, -1)).not.toHaveLength(0);
    expect(state.scrollToBehaviors.slice(0, -1)).toEqual(
      state.scrollToBehaviors.slice(0, -1).map(() => "auto"),
    );
  });

  test("fig-chooser defaults to reduced-motion-safe scrolling", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-chooser id="reduced-default">
          <fig-choice value="a">A</fig-choice>
        </fig-chooser>
        <fig-chooser id="reduced-explicit" scroll-behavior="smooth">
          <fig-choice value="a">A</fig-choice>
        </fig-chooser>
      `;
      return {
        defaultBehavior: getComputedStyle(
          document.querySelector("#reduced-default"),
        ).scrollBehavior,
        explicitBehavior: getComputedStyle(
          document.querySelector("#reduced-explicit"),
        ).scrollBehavior,
      };
    });

    expect(state).toEqual({
      defaultBehavior: "auto",
      explicitBehavior: "smooth",
    });
  });

  test("fig-chooser resettles selected choice after resize and layout changes", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = Array.from({ length: 8 }, (_, index) => {
        return `<fig-choice value="choice-${index}" style="width: 72px; height: 32px;">Choice ${index}</fig-choice>`;
      }).join("");
      root.innerHTML = `
        <fig-chooser id="resize-scroll-chooser" layout="horizontal" value="choice-4" style="width: 320px; max-width: 320px;">
          ${choices}
        </fig-chooser>
      `;
    });

    await expect
      .poll(() =>
        page.locator("#resize-scroll-chooser").evaluate((chooser) => {
          const selected = chooser.querySelector('fig-choice[value="choice-4"]');
          if (!selected) return null;
          const chooserRect = chooser.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          return Math.round(
            selectedRect.left +
              selectedRect.width / 2 -
              (chooserRect.left + chooserRect.width / 2),
          );
        }),
      )
      .toBe(0);

    await page.locator("#resize-scroll-chooser").evaluate((chooser) => {
      chooser.style.width = "180px";
      chooser.style.maxWidth = "180px";
    });

    await expect
      .poll(() =>
        page.locator("#resize-scroll-chooser").evaluate((chooser) => {
          const selected = chooser.querySelector('fig-choice[value="choice-4"]');
          if (!selected) return null;
          const chooserRect = chooser.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          const chooserStyle = getComputedStyle(chooser);
          return {
            contentWidth: Math.round(
              chooserRect.width -
                parseFloat(chooserStyle.paddingLeft) -
                parseFloat(chooserStyle.paddingRight),
            ),
            centerDelta: Math.round(
              selectedRect.left +
                selectedRect.width / 2 -
                (chooserRect.left + chooserRect.width / 2),
            ),
          };
        }),
      )
      .toEqual({
        contentWidth: 180,
        centerDelta: 0,
      });

    await page.locator("#resize-scroll-chooser").evaluate((chooser) => {
      chooser.setAttribute("layout", "vertical");
      chooser.style.width = "180px";
      chooser.style.maxHeight = "96px";
    });

    await expect
      .poll(() =>
        page.locator("#resize-scroll-chooser").evaluate((chooser) => {
          const selected = chooser.querySelector('fig-choice[value="choice-4"]');
          if (!selected) return null;
          const chooserRect = chooser.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          return {
            scrollLeft: Math.round(chooser.scrollLeft),
            scrollTop: Math.round(chooser.scrollTop),
            centerDelta: Math.round(
              selectedRect.top +
                selectedRect.height / 2 -
                (chooserRect.top + chooserRect.height / 2),
            ),
          };
        }),
      )
      .toMatchObject({
        scrollLeft: 0,
        scrollTop: expect.any(Number),
        centerDelta: 0,
      });

    await expect
      .poll(() =>
        page.locator("#resize-scroll-chooser").evaluate((chooser) => chooser.scrollTop),
      )
      .toBeGreaterThan(0);
  });

  test("fig-chooser grid overflow keeps controls out of grid flow", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const choices = Array.from({ length: 12 }, (_, index) => {
        return `<fig-choice value="grid-${index}" style="height: 48px;">Grid ${index}</fig-choice>`;
      }).join("");
      root.innerHTML = `
        <fig-chooser id="grid-overflow" layout="grid" columns="2" style="height: 120px; max-height: 120px; width: 160px;">
          ${choices}
        </fig-chooser>
      `;
    });

    await expect
      .poll(() =>
        page.locator("#grid-overflow").evaluate((chooser) => {
          return {
            scrollTop: chooser.scrollTop,
            scrollable: chooser.scrollHeight > chooser.clientHeight,
            hasEndOverflow: chooser.classList.contains("overflow-end"),
            navControls: chooser.querySelectorAll("[data-fig-chooser-nav]")
              .length,
            directChoices: chooser.querySelectorAll(":scope > fig-choice").length,
            legacyScroller: chooser.querySelectorAll(":scope > [data-fig-chooser-scroll]").length,
          };
        }),
      )
      .toEqual({
        scrollTop: 0,
        scrollable: true,
        hasEndOverflow: true,
        navControls: 0,
        directChoices: 12,
        legacyScroller: 0,
      });
  });

  test("fig-chooser preserves its gutter without moving choices", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="chooser-wrap" style="width: 340px;">
          <fig-chooser
            id="ring-chooser"
            layout="grid"
            columns="2"
            value="one"
            style="width: 300px; --fig-chooser-inline-margin: 20px; --fig-choice-selection-ring-width: 3px;"
          >
            <fig-choice value="one" style="height: 48px;">One</fig-choice>
            <fig-choice value="two" style="height: 48px;">Two</fig-choice>
          </fig-chooser>
        </div>
      `;
    });

    const geometry = await page.locator("#ring-chooser").evaluate((chooser) => {
      const wrap = chooser.parentElement;
      const choice = chooser.querySelector("fig-choice");
      if (!wrap || !choice) throw new Error("Missing chooser gutter fixture");
      const wrapRect = wrap.getBoundingClientRect();
      const chooserRect = chooser.getBoundingClientRect();
      const choiceRect = choice.getBoundingClientRect();
      const chooserStyle = getComputedStyle(chooser);
      return {
        gutter: parseFloat(chooserStyle.paddingLeft),
        inlineMargin: parseFloat(chooserStyle.marginLeft),
        blockMargin: parseFloat(chooserStyle.marginTop),
        choiceInlinePosition: choiceRect.left - wrapRect.left,
        choiceBlockPosition: choiceRect.top - wrapRect.top,
        ringLeftClearance: choiceRect.left - chooserRect.left,
        ringTopClearance: choiceRect.top - chooserRect.top,
      };
    });

    expect(geometry).toEqual({
      gutter: 6,
      inlineMargin: 14,
      blockMargin: -6,
      choiceInlinePosition: 20,
      choiceBlockPosition: 0,
      ringLeftClearance: 6,
      ringTopClearance: 6,
    });
  });

  test("segmented controls support large sizing", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-segmented-control id="segmented-default">
          <fig-segment value="left" selected>Left</fig-segment>
          <fig-segment value="right">Right</fig-segment>
          <fig-segment value="icon" data-icon-only>
            <svg viewBox="0 0 24 24" aria-hidden="true"></svg>
          </fig-segment>
        </fig-segmented-control>
        <fig-segmented-control id="segmented-large" size="large">
          <fig-segment value="left" selected>Left</fig-segment>
          <fig-segment value="right">Right</fig-segment>
          <fig-segment value="icon" data-icon-only>
            <fig-icon name="add"></fig-icon>
          </fig-segment>
        </fig-segmented-control>
      `;
    });

    const getSizing = (selector: string) =>
      page.locator(selector).evaluate((control) => {
        const segment = control.querySelector("fig-segment");
        if (!segment) throw new Error("Missing fig-segment");
        const iconSegment = control.querySelector("[data-icon-only]");
        if (!iconSegment) throw new Error("Missing icon-only fig-segment");
        const controlStyle = getComputedStyle(control);
        const segmentStyle = getComputedStyle(segment);
        const iconSegmentStyle = getComputedStyle(iconSegment);
        return {
          height: controlStyle.height,
          minWidth: segmentStyle.minWidth,
          paddingLeft: segmentStyle.paddingLeft,
          paddingRight: segmentStyle.paddingRight,
          iconPaddingLeft: iconSegmentStyle.paddingLeft,
          iconPaddingRight: iconSegmentStyle.paddingRight,
        };
      });

    expect(await getSizing("#segmented-default")).toEqual({
      height: "24px",
      minWidth: "24px",
      paddingLeft: "8px",
      paddingRight: "8px",
      iconPaddingLeft: "0px",
      iconPaddingRight: "0px",
    });
    expect(await getSizing("#segmented-large")).toEqual({
      height: "32px",
      minWidth: "32px",
      paddingLeft: "8px",
      paddingRight: "8px",
      iconPaddingLeft: "0px",
      iconPaddingRight: "0px",
    });
  });

  test("tabs and segmented controls keep their specialized selected colors", async ({
    page,
  }) => {
    const colors = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-tabs>
          <fig-tab id="selected-tab" selected>Tab</fig-tab>
          <fig-tab>Other</fig-tab>
        </fig-tabs>
        <fig-segmented-control>
          <fig-segment id="selected-segment" selected>Segment</fig-segment>
        </fig-segmented-control>
      `;

      const resolveColor = (
        property: "backgroundColor" | "color",
        token: string,
      ) => {
        const probe = document.createElement("span");
        probe.style[property] = `var(${token})`;
        document.body.append(probe);
        const value = getComputedStyle(probe)[property];
        probe.remove();
        return value;
      };
      const tab = getComputedStyle(root.querySelector("#selected-tab")!);
      const segment = getComputedStyle(root.querySelector("#selected-segment")!);
      return {
        tabBackground: tab.backgroundColor,
        tabText: tab.color,
        segmentBackground: segment.backgroundColor,
        segmentText: segment.color,
        expectedTabBackground: resolveColor(
          "backgroundColor",
          "--figma-color-bg-secondary",
        ),
        expectedSegmentBackground: resolveColor(
          "backgroundColor",
          "--figma-color-bg",
        ),
        expectedText: resolveColor("color", "--figma-color-text"),
      };
    });

    expect(colors.tabBackground).toBe(colors.expectedTabBackground);
    expect(colors.tabText).toBe(colors.expectedText);
    expect(colors.segmentBackground).toBe(colors.expectedSegmentBackground);
    expect(colors.segmentText).toBe(colors.expectedText);
  });

  test("tabs and segmented controls expose roving selection semantics", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-tabs value="one">
          <fig-tab value="one" content="#panel-one" selected>One</fig-tab>
          <fig-tab value="two" content="#panel-two">Two</fig-tab>
        </fig-tabs>
        <section id="panel-one">One panel</section>
        <section id="panel-two">Two panel</section>
        <fig-tabs id="text-tabs">
          <fig-tab selected>General</fig-tab>
          <fig-tab>Advanced</fig-tab>
        </fig-tabs>
        <fig-segmented-control value="left">
          <fig-segment value="left">Left</fig-segment>
          <fig-segment value="right">Right</fig-segment>
        </fig-segmented-control>
      `;
    });
    await page.waitForTimeout(100);

    await expect(page.locator('fig-tab[value="one"]')).toHaveAttribute("tabindex", "0");
    await expect(page.locator('fig-tab[value="two"]')).toHaveAttribute("tabindex", "-1");
    await expect(page.locator("#panel-one")).toHaveAttribute("role", "tabpanel");
    await expect(page.locator('fig-segment[value="left"]')).toHaveAttribute("role", "radio");
    await expect(page.locator('fig-segment[value="left"]')).toHaveAttribute("aria-checked", "true");

    await page.locator('fig-tab[value="one"]').focus();
    const tabFocusStyle = await page.locator('fig-tab[value="one"]').evaluate((tab) => {
      const style = getComputedStyle(tab);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineOffset: style.outlineOffset,
      };
    });
    expect(tabFocusStyle).toEqual({
      outlineStyle: "solid",
      outlineWidth: "1px",
      outlineOffset: "1px",
    });

    await page.locator('fig-segment[value="left"]').focus();
    const leftFocusStyle = await page
      .locator('fig-segment[value="left"]')
      .evaluate((segment) => {
        const style = getComputedStyle(segment);
        return {
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          outlineOffset: style.outlineOffset,
        };
      });
    expect(leftFocusStyle).toEqual({
      outlineStyle: "solid",
      outlineWidth: "1px",
      outlineOffset: "0px",
    });

    await page.keyboard.press("ArrowRight");
    await expect(page.locator('fig-segment[value="right"]')).toHaveAttribute("aria-checked", "true");
    await expect(page.locator('fig-segment[value="right"]')).toBeFocused();
    await page.waitForTimeout(50);
    await expect(page.locator('fig-segment[value="right"]')).toBeFocused();
    const rightFocusStyle = await page
      .locator('fig-segment[value="right"]')
      .evaluate((segment) => {
        const style = getComputedStyle(segment);
        return {
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          outlineOffset: style.outlineOffset,
        };
      });
    expect(rightFocusStyle).toEqual({
      outlineStyle: "solid",
      outlineWidth: "1px",
      outlineOffset: "0px",
    });

    await page.locator("fig-tabs").first().evaluate((tabs) => {
      (window as any).__tabEvents = [];
      const record = (event: CustomEvent) => {
        (window as any).__tabEvents.push({
          type: event.type,
          detail: event.detail,
          value: (event.target as any)?.value,
        });
      };
      tabs.addEventListener("input", record as EventListener);
      tabs.addEventListener("change", record as EventListener);
    });
    await page.locator('fig-tab[value="two"]').click();
    await expect
      .poll(() => page.evaluate(() => (window as any).__tabEvents))
      .toEqual([
        { type: "input", detail: "two", value: "two" },
        { type: "change", detail: "two", value: "two" },
      ]);

    await page.locator('fig-tab[value="two"]').focus();
    await page.keyboard.press("ArrowLeft");
    await expect
      .poll(() => page.evaluate(() => (window as any).__tabEvents))
      .toEqual([
        { type: "input", detail: "two", value: "two" },
        { type: "change", detail: "two", value: "two" },
        { type: "input", detail: "one", value: "one" },
        { type: "change", detail: "one", value: "one" },
      ]);

    await page.locator("#text-tabs").evaluate((tabs) => {
      (window as any).__textTabEvents = [];
      const record = (event: CustomEvent) => {
        (window as any).__textTabEvents.push({
          type: event.type,
          detail: event.detail,
          value: (event.target as any)?.value,
        });
      };
      tabs.addEventListener("input", record as EventListener);
      tabs.addEventListener("change", record as EventListener);
    });
    await page.locator("#text-tabs fig-tab").first().click();
    expect(await page.evaluate(() => (window as any).__textTabEvents)).toEqual(
      [],
    );
    await page.locator("#text-tabs fig-tab").nth(1).click();
    await expect
      .poll(() => page.evaluate(() => (window as any).__textTabEvents))
      .toEqual([
        { type: "input", detail: "Advanced", value: "Advanced" },
        { type: "change", detail: "Advanced", value: "Advanced" },
      ]);
  });

  test("fig-tabs centers selected tabs in overflow without moving the page", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="scroll-page" style="height: 2000px; padding-top: 400px;">
          <div style="width: 120px;">
            <fig-tabs id="overflow-tabs" value="all">
              <fig-tab value="all">All</fig-tab>
              <fig-tab value="ascii">ASCII</fig-tab>
              <fig-tab value="latin">Latin</fig-tab>
              <fig-tab value="punctuation">Punctuation</fig-tab>
              <fig-tab value="math">Math</fig-tab>
              <fig-tab value="arrows">Arrows</fig-tab>
              <fig-tab value="currency">Currency</fig-tab>
              <fig-tab value="symbols">Symbols</fig-tab>
              <fig-tab value="emoji">Emoji</fig-tab>
            </fig-tabs>
          </div>
        </div>
      `;
      window.scrollTo(0, 200);
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => {
          const navEnd = tabs.querySelector('[data-fig-tabs-nav="end"]');
          return {
            navButtons: tabs.querySelectorAll("[data-fig-tabs-nav]").length,
            hasEndOverflow: tabs.classList.contains("overflow-end"),
            navEndPointerEvents: navEnd ? getComputedStyle(navEnd).pointerEvents : null,
            navEndPosition: navEnd ? getComputedStyle(navEnd).position : null,
          };
        }),
      )
      .toEqual({
        navButtons: 2,
        hasEndOverflow: true,
        navEndPointerEvents: "auto",
        navEndPosition: "sticky",
      });

    await page.locator("#overflow-tabs").evaluate((tabs) => {
      tabs.setAttribute("overflow", "fade");
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => ({
          navButtons: tabs.querySelectorAll("[data-fig-tabs-nav]").length,
          hasFade: tabs.classList.contains("fig-overflow-fade"),
          hasHorizontalFade: tabs.classList.contains(
            "fig-overflow-fade-horizontal",
          ),
        })),
      )
      .toEqual({
        navButtons: 0,
        hasFade: true,
        hasHorizontalFade: true,
      });

    await page.locator("#overflow-tabs").evaluate((tabs) => {
      tabs.setAttribute("overflow", "buttons");
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => ({
          navButtons: tabs.querySelectorAll("[data-fig-tabs-nav]").length,
          hasFade: tabs.classList.contains("fig-overflow-fade"),
          hasHorizontalFade: tabs.classList.contains(
            "fig-overflow-fade-horizontal",
          ),
        })),
      )
      .toEqual({
        navButtons: 2,
        hasFade: false,
        hasHorizontalFade: false,
      });

    await page.locator("#overflow-tabs").evaluate((tabs) => {
      const navEnd = tabs.querySelector('[data-fig-tabs-nav="end"]');
      navEnd?.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          button: 0,
        }),
      );
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => {
          return tabs.scrollLeft > 0 && tabs.classList.contains("overflow-start");
        }),
      )
      .toBe(true);

    await page.locator("#overflow-tabs").evaluate((tabs) => {
      tabs.setAttribute("value", "math");
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => {
          const selected = tabs.querySelector('fig-tab[value="math"]');
          if (!selected) return false;
          const tabsRect = tabs.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          const tabsCenter = tabsRect.left + tabsRect.width / 2;
          const selectedCenter = selectedRect.left + selectedRect.width / 2;
          return window.scrollY === 200 && Math.abs(selectedCenter - tabsCenter) <= 3;
        }),
      )
      .toBe(true);

    await page.locator("#overflow-tabs").evaluate((tabs) => {
      tabs.querySelector('fig-tab[value="currency"]')?.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
        }),
      );
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => {
          const selected = tabs.querySelector('fig-tab[value="currency"]');
          if (!selected) return false;
          const tabsRect = tabs.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          const tabsCenter = tabsRect.left + tabsRect.width / 2;
          const selectedCenter = selectedRect.left + selectedRect.width / 2;
          return window.scrollY === 200 && Math.abs(selectedCenter - tabsCenter) <= 3;
        }),
      )
      .toBe(true);

    await page.locator("#overflow-tabs").evaluate((tabs) => {
      tabs.setAttribute("value", "all");
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => {
          const selected = tabs.querySelector('fig-tab[value="all"]');
          if (!selected) return false;
          const tabsRect = tabs.getBoundingClientRect();
          const selectedRect = selected.getBoundingClientRect();
          return window.scrollY === 200 && selectedRect.left >= tabsRect.left - 1;
        }),
      )
      .toBe(true);

    await page.locator("#overflow-tabs").evaluate((tabs) => {
      tabs.innerHTML = `
        <fig-tab value="first">First</fig-tab>
        <fig-tab value="second">Second</fig-tab>
        <fig-tab value="third">Third</fig-tab>
        <fig-tab value="fourth">Fourth</fig-tab>
        <fig-tab value="fifth">Fifth</fig-tab>
      `;
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => {
          return {
            tabs: tabs.querySelectorAll("fig-tab").length,
            directTabs: tabs.querySelectorAll(":scope > fig-tab").length,
            legacyScroller: tabs.querySelectorAll(":scope > [data-fig-tabs-scroll]").length,
            navButtons: tabs.querySelectorAll("[data-fig-tabs-nav]").length,
            sharedButtons: tabs.querySelectorAll(".fig-overflow").length,
          };
        }),
      )
      .toEqual({
        tabs: 5,
        directTabs: 5,
        legacyScroller: 0,
        navButtons: 2,
        sharedButtons: 2,
      });

    await page.locator("#overflow-tabs").evaluate((tabs) => {
      const tab = document.createElement("fig-tab");
      tab.setAttribute("value", "sixth");
      tab.textContent = "Sixth";
      tabs.append(tab);
    });

    await expect
      .poll(() =>
        page.locator("#overflow-tabs").evaluate((tabs) => {
          return {
            tabs: tabs.querySelectorAll("fig-tab").length,
            directTabs: tabs.querySelectorAll(":scope > fig-tab").length,
            legacyScroller: tabs.querySelectorAll(":scope > [data-fig-tabs-scroll]").length,
            navButtons: tabs.querySelectorAll("[data-fig-tabs-nav]").length,
            sharedButtons: tabs.querySelectorAll(".fig-overflow").length,
            startAtStart:
              tabs.firstElementChild?.getAttribute("data-fig-tabs-nav") ===
              "start",
            endAtEnd:
              tabs.lastElementChild?.getAttribute("data-fig-tabs-nav") === "end",
          };
        }),
      )
      .toEqual({
        tabs: 6,
        directTabs: 6,
        legacyScroller: 0,
        navButtons: 2,
        sharedButtons: 2,
        startAtStart: true,
        endAtEnd: true,
      });
  });

  test("fig-input-palette color strip uses the same 1px inner highlight as fig-swatch", async ({
    page,
  }) => {
    const styles = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-swatch id="swatch" background="#0D99FF"></fig-swatch>
        <fig-input-palette
          id="palette"
          value='["#0D99FF","#14AE5C","#FFCD29"]'
        ></fig-input-palette>
      `;
      await new Promise(requestAnimationFrame);
      const swatch = root.querySelector("#swatch");
      const strip = root.querySelector("#palette .palette-colors");
      if (!swatch || !strip) throw new Error("Missing swatch or palette strip");
      const swatchAfter = getComputedStyle(swatch, "::after");
      const stripAfter = getComputedStyle(strip, "::after");
      return {
        swatchBoxShadow: swatchAfter.boxShadow,
        stripBoxShadow: stripAfter.boxShadow,
        stripPointerEvents: stripAfter.pointerEvents,
      };
    });

    expect(styles.stripBoxShadow).toBe(styles.swatchBoxShadow);
    expect(styles.stripPointerEvents).toBe("none");
    expect(styles.stripBoxShadow).toContain("inset");
  });

  test("fig-input-palette uses tokenized focus outline on the visible swatch row", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-palette
          id="palette"
          value='["#0D99FF","#14AE5C","#FFCD29","#F24822"]'
          aria-label="Palette"
        ></fig-input-palette>
      `;
    });
    await page.waitForTimeout(100);

    await page.locator("#palette").focus();

    const focusStyle = await page.locator("#palette").evaluate((host) => {
      const row = host.querySelector(".palette-colors-inline");
      if (!row) return null;
      const hostStyle = getComputedStyle(host);
      const rowStyle = getComputedStyle(row);
      return {
        hostOutlineStyle: hostStyle.outlineStyle,
        rowOutlineStyle: rowStyle.outlineStyle,
        rowOutlineWidth: rowStyle.outlineWidth,
        rowOutlineOffset: rowStyle.outlineOffset,
      };
    });

    expect(focusStyle).toEqual({
      hostOutlineStyle: "none",
      rowOutlineStyle: "solid",
      rowOutlineWidth: "1px",
      rowOutlineOffset: "1px",
    });

    const row = page.locator("#palette .palette-colors-inline");
    await expect(row).toHaveAttribute("role", "button");
    await expect(row).not.toHaveAttribute("tabindex", "0");
    await expect(row).toHaveAttribute("aria-expanded", "false");
    await page.locator("#palette").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#palette")).toHaveAttribute("open", "");
    await expect(row).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Tab");
    await expect(row).not.toBeFocused();

    const swatch = page.locator(
      "#palette .palette-colors-inline fig-swatch.palette-colors",
    );
    await expect(swatch).toHaveCount(1);
    await expect(swatch).toHaveAttribute("aria-hidden", "true");
    await expect(swatch).toHaveAttribute(
      "background",
      "linear-gradient(to right, #0D99FF 0%, #0D99FF 25%, #14AE5C 25%, #14AE5C 50%, #FFCD29 50%, #FFCD29 75%, #F24822 75%, #F24822 100%)",
    );
    await expect(
      page.locator("#palette .palette-colors-inline fig-input-color"),
    ).toHaveCount(0);
  });

  test("fig-input-gradient swatch always previews left-to-right linear", async ({
    page,
  }) => {
    const backgrounds = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const cases = [
        {
          id: "linear-angled",
          value:
            '{"type":"gradient","gradient":{"type":"linear","angle":135,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#14AE5C","opacity":100}]}}',
        },
        {
          id: "radial",
          value:
            '{"type":"gradient","gradient":{"type":"radial","centerX":50,"centerY":50,"stops":[{"position":0,"color":"#FF0000","opacity":100},{"position":100,"color":"#0000FF","opacity":100}]}}',
        },
        {
          id: "angular",
          value:
            '{"type":"gradient","gradient":{"type":"angular","angle":45,"stops":[{"position":0,"color":"#FFCD29","opacity":100},{"position":100,"color":"#9747FF","opacity":100}]}}',
        },
      ];
      root.innerHTML = cases
        .map(
          ({ id, value }) =>
            `<fig-input-gradient id="${id}" edit="false" value='${value}'></fig-input-gradient>`,
        )
        .join("");
      return cases.map(({ id }) => {
        const swatch = root.querySelector(`#${id} fig-swatch`);
        return {
          id,
          background: swatch?.getAttribute("background") ?? "",
        };
      });
    });

    for (const entry of backgrounds) {
      expect(entry.background, entry.id).toMatch(/^linear-gradient\(to right/);
      expect(entry.background, entry.id).not.toMatch(/radial-gradient|conic-gradient|\d+deg/);
    }
  });

  test("fig-input-gradient routes focus to handles only when editable", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const value =
        '{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#14AE5C","opacity":100}]}}';
      root.innerHTML = `
        <button id="before">Before</button>
        <fig-input-gradient id="editable" value='${value}'></fig-input-gradient>
        <fig-input-gradient id="static" edit="false" value='${value}'></fig-input-gradient>
        <button id="after">After</button>
      `;
    });
    await page.waitForTimeout(100);

    const editable = page.locator("#editable");
    const editableFirstHandle = page
      .locator("#editable fig-handle:not(.fig-input-gradient-ghost)")
      .first();
    const staticGradient = page.locator("#static");

    await expect(editable).toHaveAttribute("tabindex", "-1");
    await editable.evaluate((host) => host.focus());
    await expect(editableFirstHandle).toBeFocused();

    const editableFocusStyle = await editable.evaluate((host) => {
      const handle = host.querySelector("fig-handle:not(.fig-input-gradient-ghost)");
      if (!handle) return null;
      const hostStyle = getComputedStyle(host);
      const handleStyle = getComputedStyle(handle);
      return {
        hostOutlineStyle: hostStyle.outlineStyle,
        handleOutlineStyle: handleStyle.outlineStyle,
        handleOutlineOffset: handleStyle.outlineOffset,
      };
    });
    expect(editableFocusStyle).toEqual({
      hostOutlineStyle: "none",
      handleOutlineStyle: "solid",
      handleOutlineOffset: "1px",
    });

    await page.locator("#before").focus();
    await page.keyboard.press("Tab");
    await expect(editableFirstHandle).toBeFocused();

    await expect(staticGradient).toHaveAttribute("tabindex", "0");
    await staticGradient.evaluate((host) => host.focus());
    await expect(staticGradient).toBeFocused();

    const staticFocusStyle = await staticGradient.evaluate((host) => {
      const style = getComputedStyle(host);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineOffset: style.outlineOffset,
      };
    });
    expect(staticFocusStyle).toEqual({
      outlineStyle: "solid",
      outlineWidth: "1px",
      outlineOffset: "1px",
    });
  });

  for (const mode of ["handle", "tip"]) {
    test(`gradient stop labels and keyboard navigation follow a crossover in ${mode} mode`, async ({ page }) => {
      const stops = [
        { color: "#CC0000", position: 0, opacity: 35 },
        { color: "#00CC00", position: 50, opacity: 65 },
        { color: "#0000CC", position: 100, opacity: 100 },
      ];
      await page.locator("#fixture-root").evaluate((root, { mode, stops }) => {
        root.innerHTML = `<fig-input-gradient mode="${mode}" style="width:240px" value='${JSON.stringify({ stops })}'></fig-input-gradient>`;
        for (const type of ["input", "change"]) {
          root.addEventListener(type, () => { root.dataset.events = (root.dataset.events ?? "") + type; });
        }
      }, { mode, stops });
      const bar = page.locator("fig-input-gradient");
      const track = bar.locator(".fig-input-gradient-track");
      const handles = track.locator("fig-handle[data-stop-index]");
      const grabbed = handles.first();
      const middle = handles.nth(1);
      await grabbed.evaluate(node => node.id = "grabbed");
      await middle.evaluate(node => node.id = "middle");
      const start = (await grabbed.boundingBox())!;
      const bounds = (await track.boundingBox())!;
      const y = start.y + start.height / 2;
      await page.mouse.move(start.x + start.width / 2, y);
      await page.mouse.down();
      await page.mouse.move(bounds.x + bounds.width * 0.75, y, { steps: 6 });
      await page.mouse.up();
      await expect(grabbed).toHaveId("grabbed");
      await expect(grabbed).toBeFocused();
      await expect(grabbed).toHaveAttribute("data-stop-index", "1");
      await expect(grabbed).toHaveAccessibleName("Gradient stop 2");
      await expect(page.locator("#fixture-root")).toHaveAttribute("data-events", /^(input)+change$/);
      const events = await page.locator("#fixture-root").getAttribute("data-events");
      const ordered = [stops[1], { ...stops[0], position: 75 }, stops[2]];
      expect(await bar.evaluate((el: any) => el.value.gradient.stops)).toEqual(ordered);
      await page.keyboard.press("ArrowUp");
      await expect(middle).toHaveId("middle");
      await expect(middle).toBeFocused();
      await expect(middle).toHaveAccessibleName("Gradient stop 1");
      await expect(middle).toHaveAttribute("value", "50% 50%");
      await page.keyboard.press("ArrowDown");
      await expect(grabbed).toBeFocused();
      await bar.evaluate((el: any) => el.refreshLayout());
      await expect(grabbed).toHaveAttribute("value", "75% 50%");
      await bar.evaluate((el, stops) => el.setAttribute("value", JSON.stringify({ stops })), [
        ordered[0], { ...ordered[1], position: 51 }, ordered[2],
      ]);
      await expect(grabbed).toHaveId("grabbed");
      await expect(grabbed).toBeFocused();
      await expect(grabbed).toHaveAccessibleName("Gradient stop 2");
      await expect(grabbed).toHaveAttribute("value", "51% 50%");
      await bar.evaluate((el: any) => {
        const { stops } = el.value.gradient;
        el.value = { stops: stops.slice(0, 2) };
        el.value = { stops };
      });
      await expect(grabbed).toHaveId("grabbed");
      await expect(grabbed).toBeFocused();
      await expect(grabbed).toHaveAccessibleName("Gradient stop 2");
      await expect(handles.nth(2)).toHaveAccessibleName("Gradient stop 3");
      await expect(page.locator("#fixture-root")).toHaveAttribute("data-events", events!);
      await page.keyboard.press("Shift+ArrowLeft");
      await expect(grabbed).toHaveAccessibleName("Gradient stop 1");
      await page.keyboard.press("ArrowRight");
      expect(await bar.evaluate((el: any) => el.value.gradient.stops)).toEqual([
        { ...stops[0], position: 47 }, stops[1], stops[2],
      ]);
      await expect(page.locator("#fixture-root")).toHaveAttribute("data-events", events + "inputchangeinputchange");
    });

    test(`fig-input-gradient lets Tab leave and Up/Down switch stops in ${mode} mode`, async ({ page }) => {
      await page.locator("#fixture-root").evaluate((root, mode) => {
        root.innerHTML = `<button id="before">Before</button><fig-input-gradient mode="${mode}" disabled></fig-input-gradient><input id="after">`;
      }, mode);
      const bar = page.locator("fig-input-gradient");
      const stops = bar.locator("fig-handle[data-stop-index]");
      const before = page.locator("#before");
      const after = page.locator("#after");
      await before.focus();
      await page.keyboard.press("Tab");
      await expect(after).toBeFocused();
      await bar.evaluate(el => el.removeAttribute("disabled"));
      await before.focus();
      await page.keyboard.press("Tab");
      await expect(stops.first()).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(stops.nth(1)).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(after).toBeFocused();
      await page.keyboard.type("a b");
      await expect(after).toHaveValue("a b");
      await page.keyboard.press("Shift+Tab");
      await expect(stops.nth(1)).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await expect(stops.first()).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(before).toBeFocused();
      await bar.evaluate(el => el.setAttribute("disabled", ""));
      await expect(bar.locator('[tabindex="0"]:not([inert] *)')).toHaveCount(0);
      await bar.evaluate(el => {
        el.removeAttribute("disabled");
        const parent = el.parentElement!;
        el.remove();
        parent.insertBefore(el, parent.querySelector("#after"));
      });
      await expect(bar.locator('fig-handle[tabindex="0"]')).toHaveCount(1);
      await expect(bar.locator(".fig-input-gradient-ghost")).toHaveAttribute("inert", "");
      await before.focus();
      await page.keyboard.press("Tab");
      await expect(stops.first()).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(stops.nth(1)).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(after).toBeFocused();
    });
  }

  test("gradient tip opens its native picker once and restores focus", async ({ page }) => {
    await page.locator("#fixture-root").evaluate(root => {
      root.innerHTML = '<fig-input-gradient mode="tip" style="margin-top:40px"></fig-input-gradient>';
      const input = root.querySelector<HTMLInputElement>('fig-color-tip input[type="color"]')!;
      input.addEventListener("click", event => {
        event.preventDefault();
        input.dataset.opens = String(Number(input.dataset.opens ?? 0) + 1);
        input.focus();
      });
    });
    const handle = page.locator("fig-handle[data-stop-index]").first();
    const swatch = handle.locator("fig-color-tip fig-swatch");
    const input = swatch.locator("input");
    await expect(swatch).toHaveJSProperty("tabIndex", -1);
    await expect(input).toHaveJSProperty("tabIndex", -1);
    await handle.focus();
    for (const [i, key] of ["Enter", "Space", "click"].entries()) {
      if (key === "click") await swatch.click();
      else await page.keyboard.press(key);
      await expect(input).toHaveAttribute("data-opens", String(i + 1));
      await input.dispatchEvent("cancel");
      await expect(handle).toBeFocused();
    }
  });

  test("axis and easing fields keep native input names through reconnects and mode changes", async ({ page }) => {
    const root = page.locator("#fixture-root");
    await root.evaluate(root => {
      root.innerHTML = `
        <fig-origin-grid fields value="20% 60%" aria-label="Pivot"></fig-origin-grid>
        <fig-3d-rotate fields="rotateX,rotateY,rotateZ" value="rotateX(10deg) rotateY(15deg) rotateZ(30deg)"></fig-3d-rotate>
        <fig-easing-curve mode="bezier" edit text value="0.42, 0, 0.58, 1"></fig-easing-curve>
      `;
      for (const type of ["input", "change"]) {
        root.addEventListener(type, event => {
          const source = event.target as HTMLElement;
          if (source.parentElement === root) source.dataset.events = (source.dataset.events ?? "") + type;
        });
      }
    });
    const origin = root.locator("fig-origin-grid");
    const rotate = root.locator("fig-3d-rotate");
    const easing = root.locator("fig-easing-curve");
    const number = (name: string) => root.getByRole("spinbutton", { name, exact: true });
    const coordinates = root.getByRole("textbox", { name: "Bézier coordinates", exact: true });
    const checkFields = async () => {
      for (const [name, value] of [
        ["X position", "20"], ["Y position", "60"],
        ["X rotation", "10"], ["Y rotation", "15"], ["Z rotation", "30"],
      ]) {
        const field = number(name);
        await expect(field).toHaveJSProperty("tagName", "INPUT");
        await expect(field).toHaveAttribute("aria-valuenow", value);
        await field.focus();
        await expect(field).toBeFocused();
      }
      await expect(coordinates).toHaveValue("0.42, 0.00, 0.58, 1.00");
      await coordinates.focus();
      await expect(coordinates).toBeFocused();
    };
    await checkFields();
    await root.evaluate(root => root.replaceChildren(...root.children));
    await checkFields();
    await expect(origin).toHaveAttribute("aria-label", "Pivot");
    await easing.evaluate(el => el.setAttribute("mode", "spring"));
    await expect(coordinates).toHaveCount(0);
    await expect(number("Spring bounce")).toHaveJSProperty("tagName", "INPUT");
    await easing.evaluate(el => el.setAttribute("mode", "bezier"));
    await expect(number("Spring bounce")).toHaveCount(0);
    await expect(coordinates).toHaveValue("0.42, 0.00, 0.58, 1.00");
    await root.evaluate(root => {
      for (const host of root.children) host.removeAttribute("data-events");
    });

    for (const [name, value, host] of [
      ["X position", "21", origin], ["Z rotation", "31", rotate],
    ] as const) {
      await number(name).press("ArrowUp");
      await expect(number(name)).toBeFocused();
      await expect(number(name)).toHaveAttribute("aria-valuenow", value);
      if (host === origin) await number(name).press("Tab");
      await expect(host).toHaveAttribute("data-events", "inputchange");
    }
    await coordinates.fill("0.25, 0, 0.75, 1");
    await expect(coordinates).toBeFocused();
    await coordinates.press("Tab");
    await expect(easing).toHaveJSProperty("value", "0.25, 0.00, 0.75, 1.00");
    await expect(easing).toHaveAttribute("data-events", "inputchange");

    await root.evaluate(root => {
      root.querySelector('fig-input-number[name="x"]')!.setAttribute("aria-label", "Horizontal pivot");
      root.querySelector('fig-input-number[name="rotateZ"]')!.setAttribute("aria-label", "Roll");
      root.replaceChildren(...root.children);
    });
    await expect(number("Horizontal pivot")).toHaveJSProperty("tagName", "INPUT");
    await expect(number("Roll")).toHaveJSProperty("tagName", "INPUT");
  });

  test("fig-handle initializes its tip and hit area once per connection", async ({ page }) => {
    const root = page.locator("#fixture-root");
    const handle = root.locator("fig-handle");
    await root.evaluate((surface) => {
      const stop = document.createElement("fig-handle");
      stop.setAttribute("tip", "color");
      stop.setAttribute("color", "#123456");
      stop.setAttribute("hit-area", "4");
      stop.setAttribute("value", "25% 50%");
      stop.setAttribute("aria-label", "Stop");
      if (stop.childElementCount) throw new Error("Built controls before mount");
      surface.append(stop);
    });
    await expect(handle).toHaveAccessibleName("Stop");
    await expect(handle.locator("fig-color-tip")).toHaveAttribute("value", "#123456");
    await expect(handle.locator(".fig-handle-hit-area")).toHaveCount(1);
    await handle.evaluate((stop) => {
      const surface = stop.parentElement!;
      stop.remove();
      stop.setAttribute("color", "#ABCDEF");
      stop.removeAttribute("hit-area");
      surface.append(stop);
    });
    await expect(handle.locator("fig-color-tip")).toHaveAttribute("value", "#ABCDEF");
    await expect(handle.locator(".fig-handle-hit-area")).toHaveCount(0);
  });

  test("fig-handle only measures active pixel axes once per update", async ({ page }) => {
    const result = await page.locator("#fixture-root").evaluate(root => {
      root.innerHTML = '<div id="surface" style="width:100px;height:50px;position:relative"></div>';
      const surface = root.querySelector<HTMLElement>("#surface")!;
      const rect = surface.getBoundingClientRect.bind(surface);
      let reads = 0;
      surface.getBoundingClientRect = () => { reads++; return rect(); };
      surface.innerHTML = '<fig-handle drag value="20% 50%"></fig-handle>';
      const handle = surface.querySelector<HTMLElement>("fig-handle")!;
      const snapshot = () => [handle.style.left, handle.style.top, reads];
      const update = (value: string, axes = "x,y") => {
        reads = 0;
        handle.setAttribute("drag-axes", axes);
        handle.setAttribute("value", value);
        return snapshot();
      };
      const mount = snapshot();
      const percent = update("20.123% 120%");
      const pixel = update("150px 80px");
      const mixed = update("0.25 17.126px");
      const reverse = update("-3px 40%");
      const xOnly = update("35% 44px", "x");
      const yOnly = update("40px 0.6", "y");
      const single = update("18.129px", "x");
      surface.style.width = "200px";
      surface.style.height = "75px";
      const resized = update("150px 80px");
      return { mount, percent, pixel, mixed, reverse, xOnly, yOnly, single, resized };
    });
    expect(result).toEqual({
      mount: ["20%", "50%", 0],
      percent: ["20.12%", "100%", 0],
      pixel: ["100px", "50px", 1],
      mixed: ["25%", "17.13px", 1],
      reverse: ["0px", "40%", 1],
      xOnly: ["35%", "40%", 0],
      yOnly: ["35%", "60%", 0],
      single: ["18.13px", "60%", 1],
      resized: ["150px", "75px", 1],
    });
  });

  test("12-stop gradient avoids track measurements at mount and on the next frame", async ({ page }) => {
    const result = await page.locator("#fixture-root").evaluate(async root => {
      const original = Element.prototype.getBoundingClientRect;
      let reads = 0;
      Element.prototype.getBoundingClientRect = function () {
        if (this.classList.contains("fig-input-gradient-track")) reads++;
        return original.call(this);
      };
      try {
        const stops = Array.from({ length: 12 }, (_, index) => ({
          color: "#123456", position: index * 100 / 11,
        }));
        root.innerHTML = `<fig-input-gradient edit="true" value='${JSON.stringify({ stops })}'></fig-input-gradient>`;
        const mount = reads;
        await new Promise(requestAnimationFrame);
        const handles = root.querySelectorAll<HTMLElement>("fig-handle[data-stop-index]");
        return { mount, nextFrame: reads - mount, positions: Array.from(handles, h => h.style.left) };
      } finally {
        Element.prototype.getBoundingClientRect = original;
      }
    });
    expect(result).toEqual({
      mount: 0,
      nextFrame: 0,
      positions: Array.from({ length: 12 }, (_, index) => `${Math.round(index * 10000 / 11) / 100}%`),
    });
  });

  test("fig-input-gradient hides focus rings on tip handles", async ({
    page,
  }) => {
    const value =
      '{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":50,"color":"#9747FF","opacity":100},{"position":100,"color":"#FF00BF","opacity":100}]}}';
    await page.evaluate((gradientValue) => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-input-gradient id="gradient" mode="tip" value='${gradientValue}' style="width:320px"></fig-input-gradient>`;
    }, value);

    const handle = page.locator("#gradient fig-handle").nth(1);
    const box = await handle.boundingBox();
    if (!box) throw new Error("Missing gradient handle bounds");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 20, box.y + box.height / 2);
    await page.mouse.up();

    await expect(handle).toBeFocused();
    await expect(handle).toHaveAttribute("data-fig-pointer-focus", "");
    await expect(handle).toHaveCSS("outline-style", "none");

    await page.keyboard.press("ArrowRight");
    await expect(handle).not.toHaveAttribute("data-fig-pointer-focus");
    await expect(handle).toHaveCSS("outline-style", "none");
  });

  test("fig-input-gradient keeps swatch layers behind stop tips", async ({
    page,
  }) => {
    const value =
      '{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#14AE5C","opacity":100}]}}';
    await page.evaluate((gradientValue) => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-input-gradient id="gradient" mode="tip" value='${gradientValue}'></fig-input-gradient>`;
    }, value);

    const gradient = page.locator("#gradient");
    await expect(gradient.locator(":scope > fig-swatch")).toHaveCSS(
      "position",
      "relative",
    );
    await expect(gradient.locator(":scope > fig-swatch")).toHaveCSS(
      "z-index",
      "0",
    );
    await expect(gradient.locator(".fig-input-gradient-track")).toHaveCSS(
      "z-index",
      "1",
    );
  });

  test("fig-input-gradient keeps only one tip handle selected inside a dialog", async ({
    page,
  }) => {
    const value =
      '{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":50,"color":"#9747FF","opacity":100},{"position":100,"color":"#FF00BF","opacity":100}]}}';
    await page.evaluate((gradientValue) => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<dialog open><fig-input-gradient id="gradient" mode="tip" value='${gradientValue}' style="width:320px"></fig-input-gradient></dialog>`;
    }, value);

    const handles = page.locator(
      "#gradient fig-handle:not(.fig-input-gradient-ghost)",
    );
    const selectHandle = async (index: number) => {
      await handles.nth(index).evaluate((handle) => {
        const rect = handle.getBoundingClientRect();
        handle.dispatchEvent(
          new PointerEvent("pointerdown", {
            bubbles: true,
            button: 0,
            buttons: 1,
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
          }),
        );
        window.dispatchEvent(
          new PointerEvent("pointerup", { bubbles: true, button: 0 }),
        );
      });
    };

    await selectHandle(0);
    await selectHandle(1);

    await expect(
      page.locator(
        "#gradient fig-handle:not(.fig-input-gradient-ghost)[selected]",
      ),
    ).toHaveCount(1);
    await expect(handles.nth(0)).not.toHaveAttribute("selected");
    await expect(handles.nth(1)).toHaveAttribute("selected", "");
  });

  test("fig-input-gradient handle mode deletes the selected stop", async ({
    page,
  }) => {
    const value =
      '{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":40,"color":"#F24822","opacity":100},{"position":70,"color":"#FFCD29","opacity":100},{"position":100,"color":"#14AE5C","opacity":100}]}}';
    await page.evaluate((gradientValue) => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-input-gradient id="gradient" mode="handle" value='${gradientValue}'></fig-input-gradient>`;
    }, value);

    const gradient = page.locator("#gradient");
    const handles = gradient.locator("fig-handle:not(.fig-input-gradient-ghost)");
    await expect(handles).toHaveCount(4);

    await handles.nth(1).dispatchEvent("pointerdown", { button: 0 });
    await expect(handles.nth(1)).toHaveAttribute("selected", "");
    await expect(handles.nth(1)).toBeFocused();

    await page.keyboard.press("Delete");
    await expect(handles).toHaveCount(3);

    const afterFirst = await gradient.evaluate((host) => {
      const selected = host.querySelector(
        "fig-handle[selected]:not(.fig-input-gradient-ghost)",
      );
      return {
        selected: Boolean(selected),
        focused: selected === document.activeElement,
        count: host.querySelectorAll(
          "fig-handle:not(.fig-input-gradient-ghost)",
        ).length,
      };
    });
    expect(afterFirst).toEqual({ selected: true, focused: true, count: 3 });

    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    await page.keyboard.press("Backspace");
    await expect(handles).toHaveCount(3);
    await gradient.locator("fig-handle[selected]").focus();
    await page.keyboard.press("Backspace");
    await expect(handles).toHaveCount(2);
  });

  test("fig-origin-grid handle uses tokenized focus outline", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-origin-grid id="origin" value="50% 50%"></fig-origin-grid>`;
    });
    await page.waitForTimeout(100);

    const handle = page.locator("#origin fig-handle");
    await handle.focus();

    const focusStyle = await handle.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineOffset: style.outlineOffset,
      };
    });

    expect(focusStyle).toEqual({
      outlineStyle: "solid",
      outlineWidth: "1px",
      outlineOffset: "1px",
    });

    await page.keyboard.press("ArrowRight");
    await expect(handle).toBeFocused();
    await expect(page.locator("#origin")).toHaveAttribute("value", "51% 50%");

    await page.keyboard.press("Shift+ArrowDown");
    await expect(handle).toBeFocused();
    await expect(page.locator("#origin")).toHaveAttribute("value", "51% 60%");
  });

  test("fig-separator exposes separator semantics and label API", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;width:240px">
          <span>Above</span>
          <fig-separator id="separator" label="Commands"></fig-separator>
        </div>
      `;
    });

    expect(
      await page.evaluate(() => ({
        separator: Boolean(customElements.get("fig-separator")),
      })),
    ).toEqual({ separator: true });

    const separator = page.locator("#separator");
    await expect(separator).toHaveAttribute("role", "separator");
    await expect(separator).toHaveAttribute("aria-label", "Commands");
    await expect(
      separator.locator(":scope > label[data-fig-separator-generated]"),
    ).toHaveText("Commands");
    expect(
      await separator.evaluate((element) => ({
        width: element.getBoundingClientRect().width,
        paddingLeft: getComputedStyle(element).paddingLeft,
        borderTopWidth: getComputedStyle(element).borderTopWidth,
      })),
    ).toEqual({ width: 240, paddingLeft: "24px", borderTopWidth: "1px" });

    await separator.evaluate((element) => {
      (element as HTMLElement & { label: string }).label = "";
    });
    await expect(separator).not.toHaveAttribute("label");
    await expect(separator).not.toHaveAttribute("aria-label");
    await expect(separator.locator(":scope > label")).toHaveCount(0);

    const vertical = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="display:flex;flex-direction:row;align-items:stretch;height:40px;width:240px">
          <span>Left</span>
          <fig-separator id="vertical" direction="vertical"></fig-separator>
          <span>Right</span>
        </div>
      `;
      const el = root.querySelector("#vertical") as HTMLElement | null;
      if (!el) throw new Error("Missing vertical separator");
      const box = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        width: Math.round(box.width),
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
      };
    });
    expect(vertical).toEqual({
      width: 1,
      paddingLeft: "0px",
      paddingRight: "0px",
    });
  });

  test("fig-separator preserves authored labels instead of generating duplicates", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-separator id="authored-separator" label="Commands">
          <label>Custom commands</label>
        </fig-separator>
      `;
    });

    const separator = page.locator("#authored-separator");
    await expect(separator.locator(":scope > label")).toHaveCount(1);
    await expect(separator.locator(":scope > label")).toHaveText(
      "Custom commands",
    );
    await expect(
      separator.locator(":scope > label[data-fig-separator-generated]"),
    ).toHaveCount(0);
    await expect(separator).toHaveAttribute("aria-label", "Custom commands");

    await separator.locator(":scope > label").evaluate((label) => {
      label.remove();
    });
    await expect(
      separator.locator(":scope > label[data-fig-separator-generated]"),
    ).toHaveText("Commands");
    await expect(separator).toHaveAttribute("aria-label", "Commands");

    await separator.evaluate((element) => {
      element.setAttribute("label", "Updated commands");
    });
    await expect(
      separator.locator(":scope > label[data-fig-separator-generated]"),
    ).toHaveText("Updated commands");

    await separator.evaluate((element) => {
      const label = document.createElement("label");
      label.textContent = "Authored later";
      element.appendChild(label);
    });
    await expect(separator.locator(":scope > label")).toHaveCount(1);
    await expect(separator.locator(":scope > label")).toHaveText(
      "Authored later",
    );
    await expect(
      separator.locator(":scope > label[data-fig-separator-generated]"),
    ).toHaveCount(0);
    await expect(separator).toHaveAttribute("aria-label", "Authored later");
  });

  test("fig-menu-separator remains a backwards-compatible fig-separator alias", async ({
    page,
  }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="width:240px">
          <div><fig-separator id="separator" label="More"></fig-separator></div>
          <div><fig-menu-separator id="alias" label="More"></fig-menu-separator></div>
        </div>
        <fig-menu id="menu">
          <fig-button fig-menu-trigger>Actions</fig-button>
          <fig-menu-item value="copy">Copy</fig-menu-item>
          <fig-menu-separator id="menu-alias"></fig-menu-separator>
          <fig-menu-item value="settings">Settings</fig-menu-item>
        </fig-menu>
      `;
      const separator = root.querySelector("#separator");
      const alias = root.querySelector("#alias");
      const menuAlias = root.querySelector("#menu-alias");
      const Separator = customElements.get("fig-separator");
      if (!separator || !alias || !menuAlias || !Separator) {
        throw new Error("Missing separator aliases");
      }
      const signature = (element: Element) => {
        const style = getComputedStyle(element);
        return {
          role: element.getAttribute("role"),
          ariaLabel: element.getAttribute("aria-label"),
          display: style.display,
          height: style.height,
          background: style.backgroundColor,
        };
      };
      return {
        aliasIsSeparator: alias instanceof Separator,
        registered: Boolean(customElements.get("fig-menu-separator")),
        staysInHost: menuAlias.parentElement?.id === "menu",
        assignedToDefaultSlot: menuAlias.assignedSlot instanceof HTMLSlotElement &&
          !menuAlias.assignedSlot.name,
        separator: signature(separator),
        alias: signature(alias),
      };
    });

    expect(state.aliasIsSeparator).toBe(true);
    expect(state.registered).toBe(true);
    expect(state.staysInHost).toBe(true);
    expect(state.assignedToDefaultSlot).toBe(true);
    expect(state.alias).toEqual(state.separator);
  });

  test("menu trigger and items support keyboard menu semantics", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-menu id="menu">
          <fig-button fig-menu-trigger>Actions</fig-button>
          <fig-menu-item value="copy">Copy</fig-menu-item>
          <fig-menu-item value="paste">Paste</fig-menu-item>
        </fig-menu>
      `;
    });
    await page.waitForTimeout(50);

    const trigger = page.locator("fig-button[fig-menu-trigger]");
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator('fig-menu-item[value="copy"]')).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator('fig-menu-item[value="paste"]')).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  test("long menus page, keyboard-scroll, stay in viewport, and reconnect cleanly", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 240 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const items = Array.from(
        { length: 24 },
        (_, index) =>
          `<fig-menu-item value="${index + 1}">Command ${index + 1}</fig-menu-item>`,
      ).join("");
      root.innerHTML = `
        <fig-menu id="long-menu" style="position:fixed;left:8px;top:8px">
          <fig-button fig-menu-trigger>Commands</fig-button>
          ${items}
          <fig-separator label="Commands"></fig-separator>
        </fig-menu>
      `;
    });

    const menu = page.locator("#long-menu");
    const trigger = menu.locator("[fig-menu-trigger]");
    const popup = menu.locator('dialog[is="fig-popup"]');
    const panel = menu.locator(".fig-menu-options");
    const up = panel.locator('[data-fig-menu-nav="start"]');
    const down = panel.locator('[data-fig-menu-nav="end"]');

    await trigger.click();
    await expect(menu).toHaveAttribute("open");
    await page.waitForTimeout(50);
    await expect(up).toHaveCSS("opacity", "0");
    await expect(down).toHaveCSS("opacity", "1");
    const chevron = await down.evaluate((button) => {
      const icon = button.querySelector("fig-icon");
      if (!icon) return null;
      const style = getComputedStyle(icon);
      const rect = icon.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        mask: style.webkitMaskImage || style.maskImage,
      };
    });
    expect(chevron?.width).toBeGreaterThan(8);
    expect(chevron?.height).toBeGreaterThan(8);
    expect(chevron?.mask && chevron.mask !== "none").toBe(true);
    const leftPadding = await menu.evaluate((element) => {
      const item = element.querySelector("fig-menu-item");
      const separator = element.querySelector("fig-separator");
      return {
        item: item ? getComputedStyle(item).paddingLeft : null,
        separator: separator ? getComputedStyle(separator).paddingLeft : null,
        separatorBorderWidth: separator
          ? getComputedStyle(separator).borderTopWidth
          : null,
      };
    });
    expect(leftPadding.separator).toBe(leftPadding.item);
    expect(leftPadding.separatorBorderWidth).toBe("1px");

    const bounds = await popup.evaluate((dialog) => {
      const rect = dialog.getBoundingClientRect();
      return {
        top: rect.top,
        bottom: rect.bottom,
        viewportHeight: window.visualViewport?.height ?? window.innerHeight,
      };
    });
    expect(bounds.top).toBeGreaterThanOrEqual(7.5);
    expect(bounds.bottom).toBeLessThanOrEqual(bounds.viewportHeight - 7.5);

    await down.click();
    await expect
      .poll(() => panel.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
    await expect(up).toHaveCSS("opacity", "1");

    await trigger.focus();
    await page.keyboard.press("End");
    await expect(menu.locator('fig-menu-item[value="24"]')).toBeFocused();
    await expect
      .poll(() => panel.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);

    await menu.evaluate((element) => {
      const parent = element.parentElement;
      element.remove();
      parent?.appendChild(element);
    });
    await expect(menu.locator('[data-fig-menu-nav]')).toHaveCount(2);
    await expect(menu.locator(".fig-menu-options")).toHaveCount(1);
  });

  test("fig-menu slots items instead of relocating them", async ({ page }) => {
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-menu id="slotted-menu">
          <fig-button fig-menu-trigger>Actions</fig-button>
          <fig-menu-item value="copy">Copy</fig-menu-item>
          <fig-separator></fig-separator>
          <fig-menu-item value="paste">Paste</fig-menu-item>
        </fig-menu>
      `;
      const menu = root.querySelector("#slotted-menu");
      const trigger = menu?.querySelector("[fig-menu-trigger]");
      const item = menu?.querySelector('fig-menu-item[value="copy"]');
      const extra = document.createElement("fig-menu-item");
      extra.setAttribute("value", "share");
      extra.textContent = "Share";
      menu?.appendChild(extra);
      extra.remove();
      return {
        triggerSlot: trigger?.getAttribute("slot"),
        triggerParent: trigger?.parentElement?.id,
        itemParent: item?.parentElement?.id,
        itemSlotName: item?.assignedSlot?.name ?? null,
        itemAssigned: item?.assignedSlot instanceof HTMLSlotElement,
        removedParent: extra.parentElement,
        stillQueryItem: Boolean(menu?.querySelector('fig-menu-item[value="copy"]')),
      };
    });

    expect(state.triggerSlot).toBe("trigger");
    expect(state.triggerParent).toBe("slotted-menu");
    expect(state.itemParent).toBe("slotted-menu");
    expect(state.itemSlotName).toBe("");
    expect(state.itemAssigned).toBe(true);
    expect(state.removedParent).toBeNull();
    expect(state.stillQueryItem).toBe(true);
  });

  test("fig-menu items keep their row height inside the slotted flex list", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-menu id="sized-menu">
          <fig-button fig-menu-trigger>Actions</fig-button>
          <fig-menu-item value="copy">Copy</fig-menu-item>
          <fig-menu-item value="paste">Paste</fig-menu-item>
          <fig-separator></fig-separator>
          <fig-menu-item value="delete">Delete</fig-menu-item>
        </fig-menu>
      `;
    });

    const menu = page.locator("#sized-menu");
    await menu.locator("[fig-menu-trigger]").click();
    await expect(menu).toHaveAttribute("open");

    const sizes = await menu.evaluate((element) => {
      const item = element.querySelector("fig-menu-item");
      if (!item) return null;
      const style = getComputedStyle(item);
      return {
        height: item.getBoundingClientRect().height,
        minHeight: Number.parseFloat(style.minHeight),
        flexShrink: style.flexShrink,
      };
    });

    expect(sizes).not.toBeNull();
    expect(sizes?.flexShrink).toBe("0");
    expect(sizes?.minHeight).toBeGreaterThanOrEqual(16);
    expect(sizes?.height).toBeGreaterThanOrEqual(sizes?.minHeight ?? 16);
  });

  test("fig-menu-item in a popup list uses panel colors and keeps nested menus independent", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="version-anchor">Versions</fig-button>
        <dialog is="fig-popup" id="version-popup" title="Version history" open closedby="any" anchor="#version-anchor" position="bottom left" style="width: 16rem; max-height: 12rem;">
          <fig-content padding="none">
          <fig-separator sticky label="Today"></fig-separator>
          <fig-menu-item id="standalone-item" value="v9" subtle>
            <div>
              <h3>Changed properties</h3>
              <label>Version 9</label>
            </div>
            <fig-menu id="row-menu" position="bottom right">
              <fig-button fig-menu-trigger variant="ghost" icon aria-label="More">
                <fig-icon name="more"></fig-icon>
              </fig-button>
              <fig-menu-item value="restore">Restore this version</fig-menu-item>
            </fig-menu>
          </fig-menu-item>
          <fig-separator sticky label="Yesterday"></fig-separator>
          <fig-menu-item value="v1" subtle>Version 1</fig-menu-item>
          <fig-menu-item value="v0" subtle>Version 0</fig-menu-item>
          <fig-menu-item value="v-1" subtle>Version -1</fig-menu-item>
          <fig-menu-item value="v-2" subtle>Version -2</fig-menu-item>
          <fig-menu-item value="v-3" subtle>Version -3</fig-menu-item>
          <fig-menu-item value="v-4" subtle>Version -4</fig-menu-item>
          <fig-menu-item value="v-5" subtle>Version -5</fig-menu-item>
          <fig-menu-item value="v-6" subtle>Version -6</fig-menu-item>
          </fig-content>
        </dialog>
        <fig-menu id="menu-for-color">
          <fig-button fig-menu-trigger>Actions</fig-button>
          <fig-menu-item id="menu-item" value="copy">Copy</fig-menu-item>
        </fig-menu>
      `;
    });

    const colors = await page.evaluate(() => {
      const standalone = document.querySelector("#standalone-item");
      const menuItem = document.querySelector("#menu-item");
      if (!standalone || !menuItem) throw new Error("Missing items");
      const probe = document.createElement("span");
      document.body.append(probe);
      probe.style.color = "var(--figma-color-text)";
      const text = getComputedStyle(probe).color;
      probe.style.color = "var(--figma-color-text-menu)";
      const menuText = getComputedStyle(probe).color;
      probe.remove();
      return {
        standalone: getComputedStyle(standalone).color,
        menuItem: getComputedStyle(menuItem).color,
        text,
        menuText,
      };
    });

    expect(colors.standalone).toBe(colors.text);
    expect(colors.menuItem).toBe(colors.menuText);

    const parentClicks = await page.evaluate(async () => {
      const item = document.querySelector("#standalone-item") as HTMLElement & {
        clicks?: number;
      };
      const popup = document.querySelector("#version-popup") as HTMLElement & {
        open: boolean;
      };
      const rowMenu = document.querySelector("#row-menu") as HTMLElement & {
        open: boolean;
      };
      item.clicks = 0;
      item.addEventListener("click", () => {
        item.clicks = (item.clicks ?? 0) + 1;
      });
      const trigger = item.querySelector("[fig-menu-trigger]");
      (trigger as HTMLElement).click();
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const restore = rowMenu.querySelector('fig-menu-item[value="restore"]') as HTMLElement;
      restore.click();
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      return {
        parentClicks: item.clicks,
        popupOpen: popup.hasAttribute("open"),
        rowMenuOpen: rowMenu.hasAttribute("open"),
        rowMenuValue: rowMenu.getAttribute("value"),
      };
    });

    expect(parentClicks.parentClicks).toBe(0);
    expect(parentClicks.popupOpen).toBe(true);
    expect(parentClicks.rowMenuOpen).toBe(false);
    expect(parentClicks.rowMenuValue).toBe("restore");

    const sticky = await page.evaluate(async () => {
      const popup = document.querySelector("#version-popup");
      const content = popup?.querySelector("fig-content") as HTMLElement | null;
      const later = content?.querySelector(
        'fig-separator[label="Yesterday"]',
      ) as HTMLElement | null;
      if (!content || !later) throw new Error("Missing list");
      content.scrollTop = content.scrollHeight;
      content.dispatchEvent(new Event("scroll"));
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const style = getComputedStyle(later);
      const contentTop = content.getBoundingClientRect().top;
      const sepTop = later.getBoundingClientRect().top;
      return {
        top: style.top,
        position: style.position,
        pinned: Math.abs(sepTop - contentTop) <= 2,
        overflowed: content.scrollHeight - content.clientHeight > 8,
        contentPadding: getComputedStyle(content).padding,
        stuck: later.hasAttribute("stuck"),
        borderTopColor: style.borderTopColor,
      };
    });

    expect(sticky.position).toBe("sticky");
    expect(sticky.overflowed).toBe(true);
    expect(sticky.pinned).toBe(true);
    expect(sticky.contentPadding).toBe("0px");
    expect(sticky.stuck).toBe(true);
    expect(sticky.borderTopColor).toBe("rgba(0, 0, 0, 0)");
  });

  test("fig-popup keeps tabbed chooser content inside its column layout", async ({
    page,
  }) => {
    const layout = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="chooser-popup-anchor">Choose</fig-button>
        <dialog is="fig-popup" id="chooser-popup" open anchor="#chooser-popup-anchor" style="width:240px;height:180px">
          <fig-header><h3>Choose a style</h3></fig-header>
          <fig-tab-content id="chooser-tab" style="height:100%;min-height:0;overflow:hidden">
            <fig-content id="chooser-content" padding="none" style="height:100%;overflow:hidden">
              <fig-chooser id="popup-chooser" layout="vertical" overflow="scrollbar" style="box-sizing:border-box;height:100%;max-height:100%">
                ${Array.from({ length: 12 }, (_, index) => `<fig-choice value="${index}">Choice ${index + 1}</fig-choice>`).join("")}
              </fig-chooser>
            </fig-content>
          </fig-tab-content>
        </dialog>
      `;
      await customElements.whenDefined("fig-popup");
      await customElements.whenDefined("fig-chooser");
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );

      const popup = document.querySelector("#chooser-popup");
      const header = popup?.querySelector("fig-header");
      const tab = document.querySelector("#chooser-tab");
      const content = document.querySelector("#chooser-content");
      const chooser = document.querySelector("#popup-chooser");
      if (!popup || !header || !tab || !content || !chooser) {
        throw new Error("Missing popup layout elements");
      }

      const popupRect = popup.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      const tabRect = tab.getBoundingClientRect();
      const contentRect = content.getBoundingClientRect();
      const chooserRect = chooser.getBoundingClientRect();
      const popupStyle = getComputedStyle(popup);
      return {
        display: popupStyle.display,
        flexDirection: popupStyle.flexDirection,
        popupHeight: popupRect.height,
        headerHeight: headerRect.height,
        tabTop: tabRect.top,
        tabBottom: tabRect.bottom,
        contentBottom: contentRect.bottom,
        chooserBottom: chooserRect.bottom,
        popupBottom: popupRect.bottom,
        chooserClientHeight: chooser.clientHeight,
        chooserScrollHeight: chooser.scrollHeight,
      };
    });

    expect(layout.display).toBe("flex");
    expect(layout.flexDirection).toBe("column");
    expect(layout.popupHeight).toBeCloseTo(180, 0);
    expect(layout.headerHeight).toBeGreaterThan(0);
    expect(layout.tabTop).toBeGreaterThanOrEqual(
      layout.popupBottom - layout.popupHeight + layout.headerHeight - 1,
    );
    expect(layout.tabBottom).toBeLessThanOrEqual(layout.popupBottom + 1);
    expect(layout.contentBottom).toBeLessThanOrEqual(layout.popupBottom + 1);
    expect(layout.chooserBottom).toBeLessThanOrEqual(layout.popupBottom + 1);
    expect(layout.chooserScrollHeight).toBeGreaterThan(
      layout.chooserClientHeight,
    );
  });

  test("fig-popup title generates a header like fig-dialog", async ({ page }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="title-anchor">Open</fig-button>
        <dialog is="fig-popup" id="titled-popup" title="Version history" open anchor="#title-anchor">
          Body
        </dialog>
      `;
      await customElements.whenDefined("fig-popup");
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const popup = document.querySelector("#titled-popup") as HTMLElement & {
        open: boolean;
      };
      const header = popup.querySelector("fig-header[dialog-header][data-auto]");
      const heading = header?.querySelector("h3");
      const close = header?.querySelector("fig-button[close-dialog]") as HTMLElement | null;
      close?.click();
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      return {
        heading: heading?.textContent,
        hasClose: Boolean(close),
        openAfterClose: popup.open,
      };
    });

    expect(state.heading).toBe("Version history");
    expect(state.hasClose).toBe(true);
    expect(state.openAfterClose).toBe(false);
  });

  test("fig-popup preserves an in-viewport position when content resizes and still tracks its anchor", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 720, height: 520 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="stable-anchor" style="position:fixed;left:120px;top:220px;width:80px">Anchor</fig-button>
        <dialog is="fig-popup" id="stable-popup" open anchor="#stable-anchor" position="center right" offset="8 8" viewport-margin="8" style="width:180px">
          <div id="stable-content" style="height:40px">Content</div>
        </dialog>
      `;
    });

    const popup = page.locator("#stable-popup");
    await expect(popup).toHaveAttribute("open");
    await page.waitForTimeout(100);
    const before = await popup.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top, height: rect.height };
    });

    await page.locator("#stable-content").evaluate((element) => {
      element.style.height = "120px";
    });
    await expect
      .poll(() =>
        popup.evaluate((element) => element.getBoundingClientRect().height),
      )
      .toBeGreaterThan(before.height + 60);

    const resized = await popup.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top };
    });
    expect(resized.left).toBeCloseTo(before.left, 1);
    expect(resized.top).toBeCloseTo(before.top, 1);

    await page.locator("#stable-anchor").evaluate((element) => {
      element.style.left = "160px";
    });
    await expect
      .poll(() =>
        popup.evaluate((element) => element.getBoundingClientRect().left),
      )
      .toBeGreaterThan(resized.left + 30);
  });

  test("fig-popup minimally shifts resized content back inside the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="edge-popup-anchor" style="position:fixed;left:100px;top:300px;width:80px">Anchor</fig-button>
        <dialog is="fig-popup" id="edge-popup" open anchor="#edge-popup-anchor" position="center right" offset="8 8" viewport-margin="8" style="width:180px">
          <div id="edge-popup-content" style="height:40px">Content</div>
        </dialog>
      `;
    });

    const popup = page.locator("#edge-popup");
    await expect(popup).toHaveAttribute("open");
    await page.waitForTimeout(100);
    const before = await popup.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top, height: rect.height };
    });

    await page.locator("#edge-popup-content").evaluate((element) => {
      element.style.height = "140px";
    });
    await expect
      .poll(() =>
        popup.evaluate((element) => element.getBoundingClientRect().height),
      )
      .toBeGreaterThan(before.height + 80);

    const resized = await popup.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const viewport = window.visualViewport;
      return {
        left: rect.left,
        top: rect.top,
        height: rect.height,
        viewportBottom:
          (viewport?.offsetTop ?? 0) +
          (viewport?.height ?? window.innerHeight),
      };
    });
    const expectedTop = resized.viewportBottom - 8 - resized.height;
    await expect
      .poll(() =>
        popup.evaluate((element) => element.getBoundingClientRect().top),
      )
      .toBeCloseTo(expectedTop, 1);
    expect(
      await popup.evaluate((element) => element.getBoundingClientRect().left),
    ).toBeCloseTo(before.left, 1);
    expect(expectedTop).toBeGreaterThan(before.top - resized.height);
  });

  test("fig-popup realigns resized popovers when preserving position would break the anchor beak", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 720, height: 520 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="beak-anchor" style="position:fixed;left:180px;top:240px;width:80px">Anchor</fig-button>
        <dialog is="fig-popup" id="beak-popup" open variant="popover" anchor="#beak-anchor" position="center right" offset="8 8" viewport-margin="8" style="width:180px">
          <div id="beak-content" style="height:160px">Content</div>
        </dialog>
      `;
    });

    const popup = page.locator("#beak-popup");
    await expect(popup).toHaveAttribute("data-beak-side", "left");
    await page.waitForTimeout(100);
    const before = await popup.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top, height: rect.height };
    });

    await page.locator("#beak-content").evaluate((element) => {
      element.style.height = "40px";
    });
    await expect
      .poll(() =>
        popup.evaluate((element) => element.getBoundingClientRect().height),
      )
      .toBeLessThan(before.height - 100);
    await expect
      .poll(() =>
        popup.evaluate(
          (element, previousTop) =>
            Math.abs(element.getBoundingClientRect().top - previousTop) > 5,
          before.top,
        ),
      )
      .toBe(true);

    const alignment = await popup.evaluate((element) => {
      const anchor = document.querySelector("#beak-anchor");
      if (!(anchor instanceof HTMLElement)) {
        throw new Error("Missing beak anchor");
      }
      const popupRect = element.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      const beakOffset = parseFloat(
        getComputedStyle(element).getPropertyValue("--fig-popup-beak-offset"),
      );
      const beakSide = element.getAttribute("data-beak-side");
      const beakPosition =
        beakSide === "top" || beakSide === "bottom"
          ? popupRect.left + beakOffset
          : popupRect.top + beakOffset;
      const anchorPosition =
        beakSide === "top" || beakSide === "bottom"
          ? anchorRect.left + anchorRect.width / 2
          : anchorRect.top + anchorRect.height / 2;
      return {
        delta: Math.abs(beakPosition - anchorPosition),
      };
    });
    expect(alignment.delta).toBeLessThan(1.5);
  });

  test("fill, loading, handle, color-tip, and toast expose accessible state", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <p id="fill-help">Use fill controls.</p>
        <fig-input-fill aria-label="Layer fill" aria-describedby="fill-help" value="#0D99FF"></fig-input-fill>
        <fig-spinner></fig-spinner>
        <fig-shimmer aria-label="Loading rows"><p>Placeholder</p></fig-shimmer>
        <fig-handle type="color" color="#0D99FF"></fig-handle>
        <fig-color-tip control="add"></fig-color-tip>
        <fig-layer open="false" visible="false">
          <div class="fig-layer-row"><label>Layer</label></div>
        </fig-layer>
        <dialog is="fig-toast">Saved</dialog>
      `;
    });
    await page.waitForTimeout(100);

    const state = await page.evaluate(() => {
      const fill = document.querySelector("fig-input-fill");
      const fillPicker = fill?.querySelector("fig-fill-picker");
      const hex = fill?.querySelector("fig-input-text input");
      const opacity = fill?.querySelector("fig-input-number input");
      const handle = document.querySelector("fig-handle");
      const colorTipButton = document.querySelector("fig-color-tip fig-button");
      const layer = document.querySelector("fig-layer");
      const layerChevron = layer?.querySelector(".fig-layer-chevron");
      const toast = document.querySelector('dialog[is="fig-toast"]');
      return {
        fillRole: fill?.getAttribute("role"),
        fillPickerLabel: fillPicker?.getAttribute("aria-label"),
        hexLabel: hex?.getAttribute("aria-label"),
        opacityLabel: opacity?.getAttribute("aria-label"),
        spinnerRole: document.querySelector("fig-spinner")?.getAttribute("role"),
        spinnerLabel: document.querySelector("fig-spinner")?.getAttribute("aria-label"),
        shimmerRole: document.querySelector("fig-shimmer")?.getAttribute("role"),
        shimmerBusy: document.querySelector("fig-shimmer")?.getAttribute("aria-busy"),
        handleRole: handle?.getAttribute("role"),
        handleLabel: handle?.getAttribute("aria-label"),
        colorTipLabel: colorTipButton?.getAttribute("aria-label"),
        layerRole: layer?.getAttribute("role"),
        layerExpanded: layer?.getAttribute("aria-expanded"),
        layerHidden: layer?.getAttribute("aria-hidden"),
        layerChevronRole: layerChevron?.getAttribute("role"),
        layerChevronLabel: layerChevron?.getAttribute("aria-label"),
        toastRole: toast?.getAttribute("role"),
        toastLive: toast?.getAttribute("aria-live"),
      };
    });

    expect(state).toEqual({
      fillRole: "group",
      fillPickerLabel: "Layer fill picker",
      hexLabel: "Layer fill hex color",
      opacityLabel: "Layer fill opacity",
      spinnerRole: "status",
      spinnerLabel: "Loading",
      shimmerRole: "status",
      shimmerBusy: "true",
      handleRole: "button",
      handleLabel: "Color handle",
      colorTipLabel: "Add color stop",
      layerRole: "treeitem",
      layerExpanded: null,
      layerHidden: null,
      layerChevronRole: null,
      layerChevronLabel: null,
      toastRole: "status",
      toastLive: "polite",
    });
  });

  test("fig-toast prepends and removes a managed icon from the icon attribute", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<dialog is="fig-toast" id="icon-toast">Saved</dialog>`;
    });

    const withoutIcon = await page.evaluate(() => {
      const toast = document.querySelector("#icon-toast");
      return {
        iconCount: toast?.querySelectorAll(":scope > fig-icon[data-fig-toast-icon]")
          .length,
      };
    });
    expect(withoutIcon).toEqual({ iconCount: 0 });

    const withIcon = await page.evaluate(() => {
      const toast = document.querySelector("#icon-toast");
      toast?.setAttribute("icon", "warning");
      const icon = toast?.querySelector(":scope > fig-icon[data-fig-toast-icon]");
      return {
        firstChild: toast?.firstElementChild?.tagName.toLowerCase(),
        name: icon?.getAttribute("name"),
        size: icon?.getAttribute("size"),
        ariaHidden: icon?.getAttribute("aria-hidden"),
        iconVar: (icon as HTMLElement | null)?.style.getPropertyValue("--icon"),
      };
    });
    expect(withIcon).toEqual({
      firstChild: "fig-icon",
      name: "warning",
      size: "medium",
      ariaHidden: "true",
      iconVar: "var(--icon-24-warning)",
    });

    const renamed = await page.evaluate(() => {
      const toast = document.querySelector("#icon-toast");
      toast?.setAttribute("icon", "close");
      const icons = toast?.querySelectorAll(":scope > fig-icon[data-fig-toast-icon]");
      return {
        count: icons?.length,
        name: icons?.[0]?.getAttribute("name"),
        size: icons?.[0]?.getAttribute("size"),
        iconVar: (icons?.[0] as HTMLElement | undefined)?.style.getPropertyValue(
          "--icon",
        ),
      };
    });
    expect(renamed).toEqual({
      count: 1,
      name: "close",
      size: "medium",
      iconVar: "var(--icon-24-close)",
    });

    const cleared = await page.evaluate(() => {
      const toast = document.querySelector("#icon-toast");
      toast?.removeAttribute("icon");
      return {
        iconCount: toast?.querySelectorAll(":scope > fig-icon[data-fig-toast-icon]")
          .length,
      };
    });
    expect(cleared).toEqual({ iconCount: 0 });
  });

  test("fig-toast appends a dismiss button that hides the toast", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<dialog is="fig-toast" id="dismiss-toast" duration="0">Saved</dialog>`;
    });

    const withoutDismiss = await page.evaluate(() => {
      const toast = document.querySelector("#dismiss-toast");
      return {
        count: toast?.querySelectorAll(":scope > fig-button[data-fig-toast-dismiss]")
          .length,
      };
    });
    expect(withoutDismiss).toEqual({ count: 0 });

    const withDismiss = await page.evaluate(() => {
      const toast = document.querySelector("#dismiss-toast") as HTMLElement & {
        showToast?: () => void;
        open?: boolean;
      };
      toast?.setAttribute("dismiss", "true");
      const button = toast?.querySelector(
        ":scope > fig-button[data-fig-toast-dismiss]",
      );
      const separator = toast?.querySelector(
        ":scope > fig-separator[data-fig-toast-dismiss-separator]",
      ) as HTMLElement | null;
      const icon = button?.querySelector("fig-icon");
      toast?.showToast?.();
      return {
        lastChild: toast?.lastElementChild?.tagName.toLowerCase(),
        beforeButton: button?.previousElementSibling?.tagName.toLowerCase(),
        separatorDirection: separator?.getAttribute("direction"),
        separatorWidth: separator ? Math.round(separator.getBoundingClientRect().width) : 0,
        variant: button?.getAttribute("variant"),
        iconOnly: button?.hasAttribute("icon"),
        closeToast: button?.hasAttribute("close-toast"),
        ariaLabel: button?.getAttribute("aria-label"),
        iconName: icon?.getAttribute("name"),
        open: Boolean(toast?.open),
      };
    });
    expect(withDismiss).toEqual({
      lastChild: "fig-button",
      beforeButton: "fig-separator",
      separatorDirection: "vertical",
      separatorWidth: 1,
      variant: "ghost",
      iconOnly: true,
      closeToast: true,
      ariaLabel: "Close notification",
      iconName: "close",
      open: true,
    });

    await page.locator("#dismiss-toast fig-button[data-fig-toast-dismiss]").click();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const toast = document.querySelector("#dismiss-toast") as HTMLDialogElement | null;
          return Boolean(toast?.open);
        }),
      )
      .toBe(false);

    const cleared = await page.evaluate(() => {
      const toast = document.querySelector("#dismiss-toast");
      toast?.setAttribute("dismiss", "false");
      return {
        buttonCount: toast?.querySelectorAll(
          ":scope > fig-button[data-fig-toast-dismiss]",
        ).length,
        separatorCount: toast?.querySelectorAll(
          ":scope > fig-separator[data-fig-toast-dismiss-separator]",
        ).length,
      };
    });
    expect(cleared).toEqual({ buttonCount: 0, separatorCount: 0 });
  });

  test("fig-input-fill reserves its host outline for visible focus", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML =
        '<fig-input-fill id="fill" aria-label="Layer fill" value="#0D99FF"></fig-input-fill>';
    });
    await page.waitForTimeout(50);

    const fill = page.locator("#fill");
    const outlineStyleOf = () =>
      fill.evaluate((element) => getComputedStyle(element).outlineStyle);

    expect(await outlineStyleOf()).toBe("none");

    await fill.hover();
    expect(await outlineStyleOf()).toBe("none");

    await fill.locator("fig-input-text input").focus();
    await expect(fill).toHaveCSS("outline-style", "solid");
    await expect(fill).toHaveCSS("outline-width", "1px");
    await expect(fill).toHaveCSS("outline-offset", "1px");

    await fill.locator("fig-input-text input").evaluate((element) => element.blur());
    await fill.evaluate((element) => element.classList.add("has-popup-open"));
    expect(await outlineStyleOf()).toBe("none");
  });

  test("fig-input-fill gradient shows opacity when alpha is enabled", async ({
    page,
  }) => {
    const gradientValue =
      '{"type":"gradient","gradient":{"type":"linear","angle":135,"stops":[{"position":0,"color":"#667eea","opacity":100},{"position":100,"color":"#764ba2","opacity":100}]}}';

    await page.evaluate((value) => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-input-fill id="fill-alpha" alpha="true" value='${value}'></fig-input-fill>
        <fig-input-fill id="fill-no-alpha" alpha="false" value='${value}'></fig-input-fill>
      `;
    }, gradientValue);
    await page.waitForTimeout(100);

    await expect(
      page.locator("#fill-alpha .fig-input-fill-opacity"),
    ).toHaveCount(1);
    await expect(page.locator("#fill-alpha .fig-input-fill-label")).toHaveText(
      "Linear",
    );
    await expect(
      page.locator("#fill-no-alpha .fig-input-fill-opacity"),
    ).toHaveCount(0);

    const detail = await page.evaluate(() => {
      const fill = document.querySelector("#fill-alpha");
      if (!fill) throw new Error("Missing #fill-alpha");
      let lastDetail = null;
      fill.addEventListener("input", (event) => {
        lastDetail = event.detail;
      });
      const opacityInput = fill.querySelector(".fig-input-fill-opacity input");
      if (!(opacityInput instanceof HTMLInputElement)) {
        throw new Error("Missing opacity input");
      }
      opacityInput.value = "50";
      opacityInput.dispatchEvent(new Event("input", { bubbles: true }));
      return lastDetail;
    });

    expect(detail).toMatchObject({
      type: "gradient",
      gradient: {
        type: "linear",
        opacity: 0.5,
      },
    });
  });

  test("fig-input-fill swatch preserves gradient type but ignores radial center", async ({
    page,
  }) => {
    const backgrounds = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");

      const backgroundFor = async (type: string) => {
        const fill = document.createElement("fig-input-fill");
        fill.setAttribute(
          "value",
          JSON.stringify({
            type: "gradient",
            gradient: {
              type,
              angle: 45,
              centerX: 12,
              centerY: 88,
              stops: [
                { position: 0, color: "#FF0000", opacity: 100 },
                { position: 100, color: "#0000FF", opacity: 100 },
              ],
            },
          }),
        );
        root.append(fill);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const background = fill
          .querySelector("fig-swatch")
          ?.getAttribute("background");
        fill.remove();
        return background;
      };

      return {
        linear: await backgroundFor("linear"),
        radial: await backgroundFor("radial"),
        angular: await backgroundFor("angular"),
      };
    });

    expect(backgrounds.linear).toMatch(/^linear-gradient\(45deg,/);
    expect(backgrounds.radial).toMatch(/^radial-gradient\(circle,/);
    expect(backgrounds.radial).not.toContain("12%");
    expect(backgrounds.radial).not.toContain("88%");
    expect(backgrounds.angular).toMatch(/^conic-gradient\(from 45deg,/);
  });

  test("fig-skeleton hides descendant controls from tab focus", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <button id="before">Before</button>
        <fig-skeleton>
          <input id="hidden-input" value="Hidden">
          <button id="hidden-button">Hidden button</button>
        </fig-skeleton>
        <button id="after">After</button>
      `;
    });
    await page.waitForTimeout(100);

    await expect(page.locator("fig-skeleton")).toHaveAttribute("inert", "");
    await page.locator("#before").focus();
    await page.keyboard.press("Tab");
    await expect(page.locator("#after")).toBeFocused();
  });

  test("draggable handles move with keyboard and emit value changes", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="position: relative; width: 200px; height: 100px;">
          <fig-handle id="keyboard-handle" drag="true" value="50% 50%"></fig-handle>
        </div>
      `;
    });
    await page.waitForTimeout(100);

    const handle = page.locator("#keyboard-handle");
    await handle.focus();
    const focusStyle = await handle.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineOffset: style.outlineOffset,
      };
    });
    expect(focusStyle).toEqual({
      outlineStyle: "solid",
      outlineWidth: "1px",
      outlineOffset: "1px",
    });

    await page.keyboard.press("ArrowRight");
    await expect(handle).toHaveAttribute("value", "51.00% 50.00%");
    await page.keyboard.press("Shift+ArrowDown");
    await expect(handle).toHaveAttribute("value", "51.00% 60.00%");
    await page.keyboard.press("Home");
    await expect(handle).toHaveAttribute("value", "0.00% 0.00%");
  });

  test("fig-handle precision controls drag coordinates and serialized values", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="position: relative; width: 100px; height: 100px;">
          <fig-handle id="whole-handle" drag="true" precision="0" value="50% 50%"></fig-handle>
        </div>
        <div style="position: relative; width: 100px; height: 100px;">
          <fig-handle id="precise-handle" drag="true" value="50% 50%"></fig-handle>
        </div>
      `;
    });

    const dragTo = (selector: string, x: number, y: number) =>
      page.locator(selector).evaluate(
        (handle, target) => {
          const surface = handle.parentElement;
          if (!surface) throw new Error("Missing drag surface");
          const surfaceRect = surface.getBoundingClientRect();
          const handleRect = handle.getBoundingClientRect();
          const startX = handleRect.left + handleRect.width / 2;
          const startY = handleRect.top + handleRect.height / 2;
          let inputDetail = null;
          handle.addEventListener(
            "input",
            (event) => {
              inputDetail = (event as CustomEvent).detail;
            },
            { once: true },
          );
          handle.dispatchEvent(
            new PointerEvent("pointerdown", {
              bubbles: true,
              button: 0,
              buttons: 1,
              clientX: startX,
              clientY: startY,
              pointerId: 1,
            }),
          );
          window.dispatchEvent(
            new PointerEvent("pointermove", {
              bubbles: true,
              buttons: 1,
              clientX: surfaceRect.left + target.x,
              clientY: surfaceRect.top + target.y,
              pointerId: 1,
            }),
          );
          window.dispatchEvent(
            new PointerEvent("pointerup", {
              bubbles: true,
              button: 0,
              clientX: surfaceRect.left + target.x,
              clientY: surfaceRect.top + target.y,
              pointerId: 1,
            }),
          );
          return {
            value: handle.getAttribute("value"),
            left: handle.style.left,
            top: handle.style.top,
            inputDetail,
          };
        },
        { x, y },
      );

    const whole = await dragTo("#whole-handle", 60.25, 40.75);
    expect(
      await page.locator("#precise-handle").evaluate((handle) => handle.precision),
    ).toBe(2);
    const precise = await dragTo("#precise-handle", 60.25, 40.75);

    expect(whole).toMatchObject({
      value: "60% 41%",
      left: "60%",
      top: "41%",
    });
    expect(precise).toMatchObject({
      value: "60.25% 40.75%",
      left: "60.25%",
      top: "40.75%",
    });
    expect(Number.isInteger(whole.inputDetail.x)).toBe(true);
    expect(precise.inputDetail.x).toBeCloseTo(
      Number(precise.inputDetail.x.toFixed(2)),
      10,
    );
    expect(Number.isInteger(precise.inputDetail.x)).toBe(false);

    await page.locator("#precise-handle").evaluate((handle) => {
      handle.precision = 3;
    });
    await expect(page.locator("#precise-handle")).toHaveAttribute("precision", "3");
    await expect(page.locator("#precise-handle")).toHaveAttribute(
      "value",
      "60.250% 40.750%",
    );
  });

  test("fig-easing-curve handles are draggable and support keyboard movement", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-easing-curve
          id="curve"
          value="0.25, 0.25, 0.75, 0.75"
        ></fig-easing-curve>
        <fig-easing-curve
          id="spring-curve"
          mode="spring"
          value="spring(200, 15, 1)"
        ></fig-easing-curve>
      `;
    });
    await page.waitForTimeout(100);

    const handleOrder = await page.locator("#curve").evaluate((host) =>
      Array.from(host.querySelectorAll(".fig-easing-curve-handle")).map((handle) =>
        handle.getAttribute("data-handle"),
      ),
    );
    expect(handleOrder).toEqual(["2", "1"]);

    const edgeGeometry = await page.locator("#curve").evaluate((host) => {
      const svg = host.querySelector(".fig-easing-curve-svg");
      const top = host.querySelector('[data-boundary="top"]');
      const bottom = host.querySelector('[data-boundary="bottom"]');
      return {
        width: svg?.viewBox.baseVal.width ?? 0,
        height: svg?.viewBox.baseVal.height ?? 0,
        top: Number(top?.getAttribute("y1")),
        bottom: Number(bottom?.getAttribute("y1")),
        boundaryStart: Number(top?.getAttribute("x1")),
        boundaryEnd: Number(top?.getAttribute("x2")),
      };
    });
    expect(edgeGeometry.top).toBe(0);
    expect(edgeGeometry.bottom).toBe(edgeGeometry.height);
    expect(edgeGeometry.boundaryStart).toBe(0);
    expect(edgeGeometry.boundaryEnd).toBe(edgeGeometry.width);

    const firstHandle = page.locator('#curve [data-handle="1"] fig-handle');
    await expect(firstHandle).toHaveAttribute("type", "minimal");
    const handleColors = await firstHandle.evaluate((handle) => {
      const styles = getComputedStyle(handle);
      return {
        inner: styles.getPropertyValue("--fig-handle-inner-bg").trim(),
        secondary: styles.getPropertyValue("--figma-color-bg-secondary").trim(),
      };
    });
    expect(handleColors.inner).toBe(handleColors.secondary);

    const handleTooltips = await page.locator("#curve").evaluate((host) =>
      Object.fromEntries(
        Array.from(host.querySelectorAll(".fig-easing-curve-handle")).map(
          (handle) => [
            handle.getAttribute("data-handle"),
            {
              wrapper: handle.firstElementChild?.tagName,
              text: handle
                .querySelector("fig-tooltip")
                ?.getAttribute("text"),
            },
          ],
        ),
      ),
    );
    expect(handleTooltips).toEqual({
      "1": { wrapper: "FIG-TOOLTIP", text: "Start 0.25, 0.25" },
      "2": { wrapper: "FIG-TOOLTIP", text: "End 0.75, 0.75" },
    });

    const springTooltips = await page
      .locator("#spring-curve")
      .evaluate((host) =>
        Object.fromEntries(
          Array.from(host.querySelectorAll(".fig-easing-curve-handle")).map(
            (handle) => [
              handle.getAttribute("data-handle"),
              handle.querySelector("fig-tooltip")?.getAttribute("text"),
            ],
          ),
        ),
      );
    expect(springTooltips).toEqual({
      bounce: "Bounce 0.47",
      duration: "Duration 80%",
    });

    const durationHandle = page.locator(
      '#spring-curve [data-handle="duration"] fig-handle',
    );
    await durationHandle.focus();
    await page.keyboard.press("End");
    const durationEndState = await page
      .locator("#spring-curve")
      .evaluate((host) => {
        const svg = host.querySelector(".fig-easing-curve-svg");
        const handle = host.querySelector('[data-handle="duration"]');
        const x = Number(handle?.getAttribute("x"));
        const width = Number(handle?.getAttribute("width"));
        return {
          text: handle
            ?.querySelector("fig-tooltip")
            ?.getAttribute("text"),
          handleCenter: x + width / 2,
          svgWidth: svg?.viewBox.baseVal.width,
        };
      });
    expect(durationEndState.text).toBe("Duration 100%");
    expect(durationEndState.handleCenter).toBeCloseTo(
      durationEndState.svgWidth ?? 0,
      5,
    );

    await firstHandle.focus();
    await page.keyboard.press("ArrowRight");

    const state = await page.locator("#curve").evaluate((host) => {
      const input = host.querySelector(".fig-easing-curve-value-input");
      return {
        value: host.value,
        inputValue: input?.getAttribute("value"),
        tooltip: host
          .querySelector('[data-handle="1"] fig-tooltip')
          ?.getAttribute("text"),
      };
    });

    expect(state).toEqual({
      value: "0.26, 0.25, 0.75, 0.75",
      inputValue: "0.26, 0.25, 0.75, 0.75",
      tooltip: "Start 0.26, 0.25",
    });

    const firstHandleBox = await firstHandle.boundingBox();
    if (!firstHandleBox) throw new Error("Missing easing handle bounds");
    await page.mouse.move(
      firstHandleBox.x + firstHandleBox.width / 2,
      firstHandleBox.y + firstHandleBox.height / 2,
    );
    await page.mouse.down();
    const firstTooltip = page.locator(
      '#curve [data-handle="1"] fig-tooltip',
    );
    await expect(firstTooltip).toHaveAttribute("show", "true");
    await page.mouse.up();
    await expect(firstTooltip).not.toHaveAttribute("show", "true");
  });

  test("fig-easing-curve SVG fits inside padded non-square aspect ratios", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-easing-curve
          id="wide-curve"
          value="0.42, 0, 0.58, 1"
          aspect-ratio="16 / 9"
          style="width: 320px"
        ></fig-easing-curve>
      `;
    });
    await page.waitForTimeout(100);

    const geometry = await page.locator("#wide-curve").evaluate((host) => {
      const container = host.querySelector(".fig-easing-curve-svg-container");
      const svg = host.querySelector(".fig-easing-curve-svg");
      if (!container || !svg) throw new Error("Missing easing preview");
      const containerRect = container.getBoundingClientRect();
      const svgRect = svg.getBoundingClientRect();
      const styles = getComputedStyle(container);
      const paddingLeft = Number.parseFloat(styles.paddingLeft);
      const paddingRight = Number.parseFloat(styles.paddingRight);
      const paddingTop = Number.parseFloat(styles.paddingTop);
      const paddingBottom = Number.parseFloat(styles.paddingBottom);
      return {
        availableWidth: containerRect.width - paddingLeft - paddingRight,
        availableHeight: containerRect.height - paddingTop - paddingBottom,
        svgWidth: svgRect.width,
        svgHeight: svgRect.height,
        svgRight: svgRect.right,
        svgBottom: svgRect.bottom,
        contentRight: containerRect.right - paddingRight,
        contentBottom: containerRect.bottom - paddingBottom,
        viewBoxWidth: svg.viewBox.baseVal.width,
        viewBoxHeight: svg.viewBox.baseVal.height,
      };
    });

    expect(geometry.svgWidth).toBeCloseTo(geometry.availableWidth, 1);
    expect(geometry.svgHeight).toBeCloseTo(geometry.availableHeight, 1);
    expect(geometry.svgRight).toBeLessThanOrEqual(geometry.contentRight + 0.5);
    expect(geometry.svgBottom).toBeLessThanOrEqual(geometry.contentBottom + 0.5);
    expect(geometry.viewBoxWidth).toBe(Math.round(geometry.svgWidth));
    expect(geometry.viewBoxHeight).toBe(Math.round(geometry.svgHeight));
  });

  test("fig-easing-curve shift-drag locks horizontally to the handle boundary", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-easing-curve
          id="shift-curve"
          value="0.25, 0.25, 0.75, 0.75"
        ></fig-easing-curve>
      `;
    });
    await page.waitForTimeout(100);

    const handle = page.locator('#shift-curve [data-handle="1"] fig-handle');
    const box = await handle.boundingBox();
    if (!box) throw new Error("Missing easing handle bounds");

    await page.keyboard.down("Shift");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      box.x + box.width / 2 + 30,
      box.y + box.height / 2 + 40,
    );
    await page.mouse.up();
    await page.keyboard.up("Shift");

    const [x, y] = await page
      .locator("#shift-curve")
      .evaluate((host) => host.value.split(",").slice(0, 2).map(Number));
    expect(x).toBeGreaterThan(0.25);
    expect(y).toBe(0);
  });

  test("fig-easing-curve rescales overshooting curves to the preview edge", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-easing-curve
          id="overshoot-curve"
          value="0.25, 0.25, 0.75, 0.75"
        ></fig-easing-curve>
      `;
    });
    await page.waitForTimeout(100);

    const handle = page.locator(
      '#overshoot-curve [data-handle="1"] fig-handle',
    );
    const svg = page.locator("#overshoot-curve .fig-easing-curve-svg");
    const [handleBox, svgBox] = await Promise.all([
      handle.boundingBox(),
      svg.boundingBox(),
    ]);
    if (!handleBox || !svgBox) throw new Error("Missing easing geometry");

    await page.mouse.move(
      handleBox.x + handleBox.width / 2,
      handleBox.y + handleBox.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      handleBox.x + handleBox.width / 2,
      svgBox.y - svgBox.height,
      { steps: 5 },
    );
    await page.mouse.up();

    const state = await page.locator("#overshoot-curve").evaluate((host) => {
      const svg = host.querySelector(".fig-easing-curve-svg");
      const container = host.querySelector(".fig-easing-curve-svg-container");
      const handle = host.querySelector('[data-handle="1"]');
      const topBoundary = host.querySelector('[data-boundary="top"]');
      return {
        controlY: Number(host.value.split(",")[1]),
        containerPadding: container ? getComputedStyle(container).padding : null,
        handleY: Number(handle?.getAttribute("y")),
        handleHeight: Number(handle?.getAttribute("height")),
        previewHeight: svg?.viewBox.baseVal.height ?? 0,
        topBoundaryY: Number(topBoundary?.getAttribute("y1")),
      };
    });

    expect(state.controlY).toBeGreaterThan(1);
    expect(state.containerPadding).toBe("24px");
    expect(state.handleY).toBeLessThan(0);
    expect(state.handleY + state.handleHeight / 2).toBe(0);
    expect(state.topBoundaryY).toBeGreaterThan(state.handleY);
  });

  test("tooltip Escape dismisses and returns focus to the trigger", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-tooltip id="tooltip" action="click" text="Helpful note">
          <fig-button id="tooltip-trigger">Help</fig-button>
        </fig-tooltip>
      `;
    });
    await page.waitForTimeout(100);

    const trigger = page.locator("#tooltip-trigger");
    await trigger.focus();
    await trigger.click();
    await expect(page.locator('dialog[is="fig-popup"][data-tooltip-managed]')).toHaveCount(1);
    await expect(trigger).toHaveAttribute("aria-describedby", /.+/);
    await page.keyboard.press("Escape");
    await expect(page.locator('dialog[is="fig-popup"][data-tooltip-managed]')).toHaveCount(0);
    await expect(trigger).not.toHaveAttribute("aria-describedby");
    await expect(trigger).toBeFocused();
  });

  extendedTest("select option hover does not reopen a wrapping tooltip", async ({
    page,
  }) => {
    await page.addStyleTag({ url: "/fig-editor.css" });
    await page.evaluate(async () => {
      await import("/fig-editor.js");
      await customElements.whenDefined("fig-select");
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-tooltip text="Choose an option" delay="0">
          <fig-select value="one">
            <fig-select-options>
              <fig-select-option value="one">One</fig-select-option>
              <fig-select-option value="two">Two</fig-select-option>
            </fig-select-options>
          </fig-select>
        </fig-tooltip>
      `;
    });

    const select = page.locator("fig-tooltip > fig-select");
    const tooltip = page.locator(
      'dialog[is="fig-popup"][data-tooltip-managed]',
    );
    await select.hover();
    await expect(tooltip).toHaveCount(1);
    await select.locator("fig-button.fig-select-trigger").click();
    await expect(select).toHaveAttribute("open", "");
    await expect(tooltip).toHaveCount(0);
    await select.locator('fig-select-option[value="two"]').hover();
    await page.waitForTimeout(100);
    await expect(tooltip).toHaveCount(0);

    await select.locator('fig-select-option[value="two"]').click();
    await expect(select).not.toHaveAttribute("open");
    await page.waitForTimeout(100);
    await expect(tooltip).toHaveCount(0);

    await page.mouse.move(0, 0);
    await select.hover();
    await expect(tooltip).toHaveCount(1);
  });

  test("tooltips dismiss when their scroll context moves", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="tooltip-scrollbox" style="height:80px; overflow:auto;">
          <div style="height:220px; padding-top:20px;">
            <fig-tooltip text="Scroll dismissed" delay="0">
              <fig-button id="scroll-tooltip-trigger">Help</fig-button>
            </fig-tooltip>
          </div>
        </div>
      `;
    });
    await page.waitForTimeout(100);

    const popup = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    await page.locator("#scroll-tooltip-trigger").hover();
    await expect(popup).toHaveCount(1);
    await page.locator("#tooltip-scrollbox").evaluate((box) => {
      box.scrollTop = 80;
      box.dispatchEvent(new Event("scroll"));
    });
    await expect(popup).toHaveCount(0);
  });

  test("pending tooltips are cancelled by scroll", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="pending-tooltip-scrollbox" style="height:80px; overflow:auto;">
          <div style="height:220px; padding-top:20px;">
            <fig-tooltip text="Pending dismissed" delay="500">
              <fig-button id="pending-scroll-tooltip-trigger">Help</fig-button>
            </fig-tooltip>
          </div>
        </div>
      `;
    });
    await page.waitForTimeout(100);

    const popup = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    await page.locator("#pending-scroll-tooltip-trigger").hover();
    await page.locator("#pending-tooltip-scrollbox").evaluate((box) => {
      box.scrollTop = 80;
      box.dispatchEvent(new Event("scroll"));
    });
    await page.waitForTimeout(550);
    await expect(popup).toHaveCount(0);
  });

  test("programmatic tooltips dismiss on scroll", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="programmatic-tooltip-scrollbox" style="height:80px; overflow:auto;">
          <div style="height:220px; padding-top:20px;">
            <button id="programmatic-tooltip-trigger" type="button">Help</button>
          </div>
        </div>
      `;
      const Tooltip = customElements.get("fig-tooltip");
      const trigger = document.querySelector("#programmatic-tooltip-trigger");
      Tooltip.show(trigger, "Programmatic dismissed", { delay: 0 });
    });

    const popup = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    await expect(popup).toHaveCount(1);
    await page.locator("#programmatic-tooltip-scrollbox").evaluate((box) => {
      box.scrollTop = 80;
      box.dispatchEvent(new Event("scroll"));
    });
    await expect(popup).toHaveCount(0);
  });

  test("show-controlled tooltips stay visible on scroll", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div id="persisted-tooltip-scrollbox" style="height:80px; overflow:auto;">
          <div style="height:220px; padding-top:20px;">
            <fig-tooltip text="Persisted tooltip" show="true">
              <fig-button id="persisted-tooltip-trigger">Help</fig-button>
            </fig-tooltip>
          </div>
        </div>
      `;
    });
    await page.waitForTimeout(100);

    const popup = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    await expect(popup).toHaveCount(1);
    await page.locator("#persisted-tooltip-scrollbox").evaluate((box) => {
      box.scrollTop = 80;
      box.dispatchEvent(new Event("scroll"));
    });
    await expect(popup).toHaveCount(1);
  });

  test("hover tooltips dismiss when a menu opens", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-menu id="overlay-menu">
          <fig-tooltip text="Actions tip" delay="0">
            <fig-button fig-menu-trigger id="menu-open-trigger">Actions</fig-button>
          </fig-tooltip>
          <fig-menu-item value="copy">Copy</fig-menu-item>
        </fig-menu>
      `;
    });
    await page.waitForTimeout(100);

    const tip = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    const trigger = page.locator("#menu-open-trigger");
    await trigger.hover();
    await expect(tip).toHaveCount(1);
    await trigger.click();
    await expect(page.locator("#overlay-menu")).toHaveAttribute("open", "");
    await expect(tip).toHaveCount(0);
  });

  test("hover tooltips dismiss when a dialog opens", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-tooltip text="Dialog tip" delay="0">
          <fig-button id="open-dialog">Open</fig-button>
        </fig-tooltip>
        <dialog id="overlay-dialog" is="fig-dialog" aria-label="Overlay">
          <fig-button close-dialog>Close</fig-button>
        </dialog>
      `;
      document.querySelector("#open-dialog")?.addEventListener("click", () => {
        document.querySelector("#overlay-dialog")?.show();
      });
    });
    await page.waitForTimeout(100);

    const tip = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    const trigger = page.locator("#open-dialog");
    await trigger.hover();
    await expect(tip).toHaveCount(1);
    await trigger.click();
    await expect(page.locator("#overlay-dialog")).toHaveAttribute("open", "");
    await expect(tip).toHaveCount(0);
  });

  test("show-controlled tooltips stay visible when a menu opens", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-tooltip text="Persisted tip" show="true">
          <fig-button id="persisted-menu-tooltip-trigger">Help</fig-button>
        </fig-tooltip>
        <fig-menu id="persisted-overlay-menu">
          <fig-button fig-menu-trigger id="persisted-menu-open">Actions</fig-button>
          <fig-menu-item value="copy">Copy</fig-menu-item>
        </fig-menu>
      `;
    });
    await page.waitForTimeout(100);

    const tip = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    await expect(tip).toHaveCount(1);
    await page.locator("#persisted-menu-open").click();
    await expect(page.locator("#persisted-overlay-menu")).toHaveAttribute(
      "open",
      "",
    );
    await expect(tip).toHaveCount(1);
  });

  test("programmatic tooltips dismiss when a menu opens", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <button id="programmatic-menu-anchor" type="button">Help</button>
        <fig-menu id="programmatic-overlay-menu">
          <fig-button fig-menu-trigger id="programmatic-menu-open">Actions</fig-button>
          <fig-menu-item value="copy">Copy</fig-menu-item>
        </fig-menu>
      `;
      const Tooltip = customElements.get("fig-tooltip");
      Tooltip.show(
        document.querySelector("#programmatic-menu-anchor"),
        "Programmatic overlay",
        { delay: 0 },
      );
    });

    const tip = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    await expect(tip).toHaveCount(1);
    await page.locator("#programmatic-menu-open").click();
    await expect(page.locator("#programmatic-overlay-menu")).toHaveAttribute(
      "open",
      "",
    );
    await expect(tip).toHaveCount(0);
  });

  test("hover tooltips honor delay when moving between tiles", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <style>
          fig-tooltip { display: contents; }
        </style>
        <fig-chooser layout="grid" columns="2" id="delay-grid">
          <fig-choice value="a">
            <fig-tooltip text="Tile A" delay="200">
              <span class="tile">A</span>
            </fig-tooltip>
          </fig-choice>
          <fig-choice value="b">
            <fig-tooltip text="Tile B" delay="200">
              <span class="tile">B</span>
            </fig-tooltip>
          </fig-choice>
        </fig-chooser>
      `;
    });
    await page.waitForTimeout(100);

    const popup = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    const tiles = page.locator("#delay-grid .tile");

    await tiles.nth(0).hover();
    await page.waitForTimeout(80);
    await expect(popup).toHaveCount(0);
    await page.waitForTimeout(150);
    await expect(popup).toHaveCount(1);

    await tiles.nth(1).hover();
    await expect(popup).toHaveCount(1);

    await page.mouse.move(0, 0);
    await page.waitForTimeout(50);
    await tiles.nth(0).hover();
    await page.waitForTimeout(150);
    await expect(popup).toHaveCount(1);
    await tiles.nth(1).hover();
    await expect(popup).toHaveCount(1);

    await page.mouse.move(0, 0);
    await page.waitForTimeout(1100);
    await tiles.nth(1).hover();
    await page.waitForTimeout(80);
    await expect(popup).toHaveCount(0);
    await page.waitForTimeout(150);
    await expect(popup).toHaveCount(1);
  });

  test("hover tooltips dismiss when the pointer leaves an iframe", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      const srcdoc = `<!DOCTYPE html><html><head><link rel="stylesheet" href="/fig.css"><script type="module" src="/fig.js"><\/script></head><body style="margin:0;padding:12px"><fig-tooltip text="Help" delay="0"><fig-button id="iframe-tooltip-trigger">Help</fig-button></fig-tooltip></body></html>`;
      root.innerHTML = `
        <dialog is="fig-dialog" open style="width:260px;padding:0;border:0">
          <iframe
            id="tooltip-iframe"
            style="width:100%;height:88px;border:0;display:block"
            srcdoc="${srcdoc.replace(/"/g, "&quot;")}"
          ></iframe>
        </dialog>
      `;
    });
    await page.waitForTimeout(300);

    const frame = page.frameLocator("#tooltip-iframe");
    const popup = frame.locator(
      'dialog[is="fig-popup"][data-tooltip-managed]',
    );
    await frame.locator("#iframe-tooltip-trigger").hover();
    await expect(popup).toHaveCount(1);

    await page.locator("#tooltip-iframe").dispatchEvent("mouseleave");
    await expect(popup).toHaveCount(0);
  });

  test("hover tooltips dismiss when the pointer leaves the document", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-tooltip text="Help" delay="0">
          <fig-button id="exit-tooltip-trigger">Help</fig-button>
        </fig-tooltip>
      `;
    });
    await page.waitForTimeout(100);

    const popup = page.locator('dialog[is="fig-popup"][data-tooltip-managed]');
    await page.locator("#exit-tooltip-trigger").hover();
    await expect(popup).toHaveCount(1);

    await page.evaluate(() => {
      document.documentElement.dispatchEvent(
        new MouseEvent("mouseleave", { bubbles: false }),
      );
    });
    await expect(popup).toHaveCount(0);
  });

  test("hover tooltips on display:contents triggers hide when moving between tiles", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <style>
          fig-tooltip { display: contents; }
        </style>
        <fig-chooser layout="grid" columns="4" id="tile-grid">
          <fig-choice value="a">
            <fig-tooltip text="Click to copy" delay="0">
              <span class="tile">A</span>
            </fig-tooltip>
          </fig-choice>
          <fig-choice value="b">
            <fig-tooltip text="Click to copy" delay="0">
              <span class="tile">B</span>
            </fig-tooltip>
          </fig-choice>
          <fig-choice value="c">
            <fig-tooltip text="Click to copy" delay="0">
              <span class="tile">C</span>
            </fig-tooltip>
          </fig-choice>
        </fig-chooser>
      `;
    });
    await page.waitForTimeout(100);

    const tiles = page.locator("#tile-grid .tile");
    await tiles.nth(0).hover();
    await expect(
      page.locator('dialog[is="fig-popup"][data-tooltip-managed]'),
    ).toHaveCount(1);
    await tiles.nth(1).hover();
    await expect(
      page.locator('dialog[is="fig-popup"][data-tooltip-managed]'),
    ).toHaveCount(1);
    await tiles.nth(2).hover();
    await expect(
      page.locator('dialog[is="fig-popup"][data-tooltip-managed]'),
    ).toHaveCount(1);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(50);
    await expect(
      page.locator('dialog[is="fig-popup"][data-tooltip-managed]'),
    ).toHaveCount(0);
  });

  test("tooltip keeps beak aligned when anchor is near viewport edge", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 280, height: 480 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="edge-anchor" icon variant="ghost" style="position:fixed;right:8px;top:48px"></fig-button>
        <dialog is="fig-popup" variant="tooltip" position="top center" offset="8 8" anchor="#edge-anchor" open>
          <span>Clear search</span>
        </dialog>
      `;
      const button = document.querySelector("#edge-anchor");
      if (button) {
        const icon = document.createElement("fig-icon");
        icon.setAttribute("name", "close");
        icon.setAttribute("size", "small");
        button.append(icon);
      }
    });
    await page.waitForTimeout(100);

    const state = await page.evaluate(() => {
      const popup = document.querySelector(
        'dialog[is="fig-popup"][variant="tooltip"]',
      );
      const anchor = document.querySelector("#edge-anchor");
      if (!(popup instanceof HTMLDialogElement) || !(anchor instanceof HTMLElement)) {
        return null;
      }

      popup.positionPopup?.();

      const popupRect = popup.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      const anchorCenterX = anchorRect.left + anchorRect.width / 2;
      const beakOffset = parseFloat(
        getComputedStyle(popup).getPropertyValue("--fig-popup-beak-offset"),
      );
      const beakX = popupRect.left + beakOffset;

      return {
        beakDelta: Math.abs(beakX - anchorCenterX),
        pointer: popup.getAttribute("pointer"),
        viewportMarginRight: window.innerWidth - popupRect.right,
      };
    });

    expect(state).not.toBeNull();
    expect(state?.viewportMarginRight).toBeGreaterThanOrEqual(7);
    expect(state?.viewportMarginRight).toBeLessThanOrEqual(9);
    if (state?.pointer !== "false") {
      expect(state?.beakDelta).toBeLessThan(1.5);
    }
  });

  test("fig-tooltip positions popup when using popover API", async ({ page }) => {
    const state = await page.evaluate(async () => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-tooltip id="popover-tooltip" action="manual" show text="Clear search">
          <fig-button id="popover-tooltip-trigger" icon variant="ghost" aria-label="Clear search" style="position:fixed;left:50%;top:8px;transform:translateX(-50%)"></fig-button>
        </fig-tooltip>
      `;
      const button = document.querySelector("#popover-tooltip-trigger");
      if (button) {
        const icon = document.createElement("fig-icon");
        icon.setAttribute("name", "close");
        icon.setAttribute("size", "small");
        button.append(icon);
      }

      await customElements.whenDefined("fig-tooltip");
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const trigger = document.querySelector("#popover-tooltip-trigger");

      const popup = document.querySelector(
        'dialog[is="fig-popup"][data-tooltip-managed]',
      );
      if (!(popup instanceof HTMLDialogElement) || !(trigger instanceof HTMLElement)) {
        return null;
      }

      popup.positionPopup?.();

      const popupRect = popup.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();

      return {
        left: popup.style.left,
        top: popup.style.top,
        width: popupRect.width,
        belowAnchor: popupRect.top >= triggerRect.bottom - 1,
        beakSide: popup.getAttribute("data-beak-side"),
        pointer: popup.getAttribute("pointer"),
      };
    });

    expect(state).not.toBeNull();
    expect(state?.left).not.toBe("");
    expect(state?.top).not.toBe("");
    expect(state?.width).toBeGreaterThan(0);
    expect(state?.belowAnchor || state?.beakSide === "top").toBe(true);
    expect(state?.beakSide).toBe("top");
    expect(state?.pointer).not.toBe("false");
  });

  test("tooltip flips below anchor when there is no room above", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 300, height: 400 });
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="top-anchor" icon variant="ghost" style="position:fixed;left:50%;top:8px;transform:translateX(-50%)"></fig-button>
        <dialog is="fig-popup" variant="tooltip" position="top center" offset="8 8" anchor="#top-anchor" open>
          <span>Clear search</span>
        </dialog>
      `;
      const button = document.querySelector("#top-anchor");
      if (button) {
        const icon = document.createElement("fig-icon");
        icon.setAttribute("name", "close");
        icon.setAttribute("size", "small");
        button.append(icon);
      }
    });
    await page.waitForTimeout(100);

    const state = await page.evaluate(() => {
      const popup = document.querySelector(
        'dialog[is="fig-popup"][variant="tooltip"]',
      );
      const anchor = document.querySelector("#top-anchor");
      if (!(popup instanceof HTMLDialogElement) || !(anchor instanceof HTMLElement)) {
        return null;
      }

      popup.positionPopup?.();

      const popupRect = popup.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();

      return {
        beakSide: popup.getAttribute("data-beak-side"),
        pointer: popup.getAttribute("pointer"),
        popupTop: popupRect.top,
        anchorBottom: anchorRect.bottom,
      };
    });

    expect(state).not.toBeNull();
    expect(state?.beakSide).toBe("top");
    expect(state?.pointer).not.toBe("false");
    expect(state?.popupTop).toBeGreaterThanOrEqual((state?.anchorBottom ?? 0) + 7);
  });

  test("dialog and popup close paths restore focus", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="dialog-trigger">Open dialog</fig-button>
        <dialog id="restore-dialog" is="fig-dialog" aria-label="Example dialog">
          <fig-button close-dialog>Close dialog</fig-button>
        </dialog>
        <fig-button id="popup-trigger">Open popup</fig-button>
        <dialog id="restore-popup" is="fig-popup" anchor="#popup-trigger" aria-label="Example popup">
          <fig-button id="popup-close">Close popup</fig-button>
        </dialog>
      `;
      const dialogTrigger = document.querySelector("#dialog-trigger");
      const dialog = document.querySelector("#restore-dialog");
      dialogTrigger?.addEventListener("click", () => dialog?.show());
      const popupTrigger = document.querySelector("#popup-trigger");
      const popup = document.querySelector("#restore-popup");
      popupTrigger?.addEventListener("click", () => {
        popup.open = true;
      });
      document.querySelector("#popup-close")?.addEventListener("click", () => {
        popup.open = false;
      });
    });
    await page.waitForTimeout(100);

    const dialogTrigger = page.locator("#dialog-trigger");
    await dialogTrigger.focus();
    await dialogTrigger.click();
    await page.locator("#restore-dialog > fig-button[close-dialog]").click();
    await expect(dialogTrigger).toBeFocused();

    const popupTrigger = page.locator("#popup-trigger");
    await popupTrigger.focus();
    await popupTrigger.click();
    await expect(page.locator("#restore-popup")).toHaveAttribute("open", "true");
    await page.keyboard.press("Escape");
    await expect(page.locator("#restore-popup")).not.toHaveAttribute("open", "true");
    await expect(popupTrigger).toBeFocused();
  });
});

test.describe("media accessibility", () => {
  test.beforeEach(async ({ page }) => {
    collectPageErrors(page);
    await bootFigFixture(page);
    await page.evaluate(async () => {
      await Promise.all([
        customElements.whenDefined("fig-audio"),
        customElements.whenDefined("fig-audio-waveform"),
        customElements.whenDefined("fig-button"),
        customElements.whenDefined("fig-image"),
        customElements.whenDefined("fig-media"),
        customElements.whenDefined("fig-media-controls"),
        customElements.whenDefined("fig-slider"),
        customElements.whenDefined("fig-input-file"),
      ]);
    });
  });

  test("fig-audio composes waveform and optional controls from audio attributes", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-audio
          id="audio"
          src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=#track"
          variant="ribbon"
          autoplay
          controls
          muted
          loop
        ></fig-audio>
      `;
    });

    const state = await page.locator("#audio").evaluate((host) => {
      const audio = host.querySelector(":scope > audio") as HTMLAudioElement | null;
      const waveform = host.querySelector(
        ":scope > fig-audio-waveform",
      );
      const controls = host.querySelector(":scope > fig-media-controls");
      return {
        audioSrc: audio?.getAttribute("src"),
        autoplay: audio?.autoplay,
        muted: audio?.muted,
        loop: audio?.loop,
        nativeControls: audio?.controls,
        waveformUrl: waveform?.getAttribute("url"),
        waveformVariant: waveform?.getAttribute("variant"),
        hostVariant: (host as HTMLElement & { variant?: string }).variant,
        waveformGenerated: waveform?.hasAttribute("data-generated"),
        controlsGenerated: controls?.hasAttribute("data-generated"),
        controlsDisabled: controls?.hasAttribute("disabled"),
        audioGetterMatches:
          (host as HTMLElement & { audioEl?: HTMLAudioElement }).audioEl === audio,
      };
    });

    expect(state).toEqual({
      audioSrc: "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=#track",
      autoplay: true,
      muted: true,
      loop: true,
      nativeControls: false,
      waveformUrl: "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=#track",
      waveformVariant: "ribbon",
      hostVariant: "ribbon",
      waveformGenerated: true,
      controlsGenerated: true,
      controlsDisabled: false,
      audioGetterMatches: true,
    });

    await page.locator("#audio").evaluate((host) => {
      host.setAttribute("src", "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=#replacement");
      host.setAttribute("autoplay", "false");
      host.setAttribute("muted", "false");
      host.setAttribute("loop", "false");
      host.setAttribute("controls", "false");
      (host as HTMLElement & { variant?: string }).variant = "bars";
    });

    await expect(page.locator("#audio > audio")).toHaveAttribute(
      "src",
      "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=#replacement",
    );
    await expect(page.locator("#audio > fig-audio-waveform")).toHaveAttribute(
      "url",
      "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=#replacement",
    );
    await expect(page.locator("#audio > fig-audio-waveform")).toHaveAttribute(
      "variant",
      "bars",
    );
    await expect(page.locator("#audio > fig-media-controls")).toHaveCount(0);
    await expect
      .poll(() =>
        page.locator("#audio > audio").evaluate((audio: HTMLAudioElement) => ({
          autoplay: audio.autoplay,
          muted: audio.muted,
          loop: audio.loop,
        })),
      )
      .toEqual({ autoplay: false, muted: false, loop: false });
  });

  test("fig-audio reuses authored composition and synchronizes playback", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-audio id="audio-sync" src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=" variant="ribbon">
          <fig-audio-waveform id="authored-waveform"></fig-audio-waveform>
          <fig-media-controls id="authored-controls"></fig-media-controls>
          <fig-media-controls data-generated></fig-media-controls>
        </fig-audio>
      `;
    });

    await page.locator("#audio-sync").evaluate((host) => {
      const typedHost = host as HTMLElement & {
        play(): void;
        pause(): void;
        toggle(): void;
      };
      const audio = typedHost.querySelector("audio") as HTMLAudioElement;
      let currentTime = 15;
      let paused = false;
      let ended = false;
      Object.defineProperties(audio, {
        duration: { configurable: true, get: () => 60 },
        currentTime: {
          configurable: true,
          get: () => currentTime,
          set: (value) => {
            currentTime = Number(value);
          },
        },
        paused: { configurable: true, get: () => paused },
        ended: { configurable: true, get: () => ended },
      });
      (typedHost as HTMLElement & { _calls?: string[] })._calls = [];
      audio.play = () => {
        paused = false;
        (typedHost as HTMLElement & { _calls: string[] })._calls.push("play");
        audio.dispatchEvent(new Event("play"));
        return Promise.resolve();
      };
      audio.pause = () => {
        paused = true;
        (typedHost as HTMLElement & { _calls: string[] })._calls.push("pause");
        audio.dispatchEvent(new Event("pause"));
      };
      Object.defineProperty(typedHost, "_setEnded", {
        configurable: true,
        value: (value: boolean) => {
          ended = value;
        },
      });
      audio.dispatchEvent(new Event("loadedmetadata"));
      audio.dispatchEvent(new Event("timeupdate"));
    });

    await expect(page.locator("#audio-sync > #authored-waveform")).toHaveCount(1);
    await expect(
      page.locator("#audio-sync > fig-audio-waveform[data-generated]"),
    ).toHaveCount(0);
    await expect(page.locator("#audio-sync > #authored-controls")).toHaveCount(1);
    await expect(
      page.locator("#audio-sync > fig-media-controls[data-generated]"),
    ).toHaveCount(0);
    await expect(page.locator("#authored-controls")).toHaveAttribute("duration", "60");
    await expect(page.locator("#authored-controls")).toHaveAttribute("time", "15");
    await expect(page.locator("#authored-controls")).toHaveAttribute("playing", "");
    await expect(page.locator("#authored-waveform")).toHaveAttribute(
      "progress",
      "0.25",
    );
    await expect(page.locator("#authored-waveform")).toHaveAttribute(
      "variant",
      "ribbon",
    );

    await page.locator("#authored-controls").evaluate((controls) => {
      controls.dispatchEvent(
        new CustomEvent("seek", {
          bubbles: true,
          composed: true,
          detail: { time: 30 },
        }),
      );
      controls.dispatchEvent(new CustomEvent("pause", { bubbles: true }));
      controls.dispatchEvent(new CustomEvent("play", { bubbles: true }));
    });

    const playbackState = await page.locator("#audio-sync").evaluate((host) => {
      const audio = host.querySelector("audio") as HTMLAudioElement;
      return {
        currentTime: audio.currentTime,
        calls: (host as HTMLElement & { _calls?: string[] })._calls,
        progress: host
          .querySelector("fig-audio-waveform")
          ?.getAttribute("progress"),
      };
    });
    expect(playbackState).toEqual({
      currentTime: 30,
      calls: ["pause", "play"],
      progress: "0.5",
    });

    await page.locator("#audio-sync").evaluate((host) => host.removeAttribute("src"));
    await expect(page.locator("#authored-controls")).toHaveAttribute("disabled", "");
    await expect(page.locator("#authored-controls")).toHaveAttribute("time", "0");
    await expect(page.locator("#authored-waveform")).toHaveAttribute("progress", "0");
  });

  test("fig-image gives animated GIFs video-like playback and controls", async ({
    page,
  }) => {
    const animatedGif =
      "data:image/gif;base64,R0lGODlhAQABAIAAAP8AAAAA/yH/C05FVFNDQVBFMi4wAwEAAAAh+QQAUAAAACwAAAAAAQABAAACAkQBACH5BABQAAAALAAAAAABAAEAAAICTAEAOw==";
    const staticGif =
      "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
    await page.evaluate(
      ({ animatedGif }) => {
        const root = document.querySelector("#fixture-root")!;
        root.innerHTML = `
          <fig-image id="animated-gif" src="${animatedGif}" alt="Animated demo" controls loop></fig-image>
          <fig-image id="autoplay-gif" src="${animatedGif}" autoplay></fig-image>
        `;
      },
      { animatedGif },
    );

    const animated = page.locator("#animated-gif");
    const autoplay = page.locator("#autoplay-gif");
    await expect(animated).toHaveAttribute("animated", "");
    await expect(autoplay).toHaveAttribute("animated", "");
    await expect(animated.locator("canvas[data-animated-image]")).toHaveCount(1);
    await expect(animated.locator(":scope > fig-media-controls")).toHaveCount(1);

    const initial = await animated.evaluate((host: any) => ({
      animated: host.animated,
      paused: host.playbackEl.paused,
      duration: host.playbackEl.duration,
      loop: host.playbackEl.loop,
      imageHidden: host.mediaEl.hidden,
      canvasLabel: host
        .querySelector("canvas[data-animated-image]")
        ?.getAttribute("aria-label"),
    }));
    expect(initial).toEqual({
      animated: true,
      paused: true,
      duration: 1.6,
      loop: true,
      imageHidden: true,
      canvasLabel: "Animated demo",
    });
    await expect
      .poll(() => autoplay.evaluate((host: any) => host.playbackEl.paused))
      .toBe(false);

    await animated.evaluate((host: any) => host.play());
    await expect
      .poll(() => animated.evaluate((host: any) => host.playbackEl.currentTime))
      .toBeGreaterThan(0);
    await animated.evaluate((host: any) => {
      host.pause();
      host
        .querySelector(":scope > fig-media-controls")
        .dispatchEvent(
          new CustomEvent("seek", { detail: { time: 1.2 }, bubbles: true }),
        );
    });
    await expect
      .poll(() => animated.evaluate((host: any) => host.playbackEl.currentTime))
      .toBeCloseTo(1.2, 1);

    await animated.evaluate(
      (host, staticGif) => host.setAttribute("src", staticGif),
      staticGif,
    );
    await expect(animated).not.toHaveAttribute("animated");
    await expect(animated.locator("canvas[data-animated-image]")).toHaveCount(0);
    await expect(animated.locator(":scope > fig-media-controls")).toHaveCount(0);
    await expect
      .poll(() => animated.evaluate((host: any) => host.mediaEl.hidden))
      .toBe(false);

    const fallback = await page.evaluate(async ({ animatedGif }) => {
      const Decoder = (globalThis as any).ImageDecoder;
      try {
        (globalThis as any).ImageDecoder = undefined;
        const image = document.createElement("fig-image") as any;
        image.setAttribute("src", animatedGif);
        image.setAttribute("controls", "");
        document.querySelector("#fixture-root")!.append(image);
        await new Promise((resolve) => setTimeout(resolve, 0));
        return {
          animated: image.animated,
          imageHidden: image.mediaEl.hidden,
          canvas: Boolean(image.querySelector("canvas[data-animated-image]")),
          controls: Boolean(
            image.querySelector(":scope > fig-media-controls"),
          ),
        };
      } finally {
        (globalThis as any).ImageDecoder = Decoder;
      }
    }, { animatedGif });
    expect(fallback).toEqual({
      animated: false,
      imageHidden: false,
      canvas: false,
      controls: false,
    });
  });

  test("fig-image forwards host alt to generated and slotted images", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-image id="generated-image" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" alt="Generated preview"></fig-image>
        <fig-image id="slotted-image" alt="Slotted preview">
          <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" alt="">
        </fig-image>
      `;
    });
    await page.waitForTimeout(50);

    await expect(page.locator("#generated-image img")).toHaveAttribute(
      "alt",
      "Generated preview",
    );
    await expect(page.locator("#slotted-image img")).toHaveAttribute(
      "alt",
      "Slotted preview",
    );

    await page.locator("#slotted-image").evaluate((element) => {
      element.setAttribute("alt", "Updated slotted preview");
    });
    await expect(page.locator("#slotted-image img")).toHaveAttribute(
      "alt",
      "Updated slotted preview",
    );
  });

  test("fig-image with explicit aspect ratio fills width and lets preview shrink below default min height", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <div style="width: 40px;">
          <fig-image
            src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
            alt=""
            aspect-ratio="1/1"
          ></fig-image>
        </div>
      `;
    });

    await expect
      .poll(() =>
        page.locator("fig-image > fig-preview").evaluate((preview) => {
          const rect = preview.getBoundingClientRect();
          return {
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            minHeight: getComputedStyle(preview).minHeight,
          };
        }),
      )
      .toEqual({
        width: 40,
        height: 40,
        minHeight: "auto",
      });
  });

  test("fig-media forwards video labels and creates named controls", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-media
          type="video"
          src="data:video/mp4;base64,"
          aria-label="Clip preview"
          title="Clip title"
          controls
        ></fig-media>
      `;
    });
    await expect(page.locator("fig-media video")).toHaveAttribute(
      "aria-label",
      "Clip preview",
    );
    await expect(page.locator("fig-media video")).toHaveAttribute("title", "Clip title");
    await expect(page.locator("fig-media > fig-preview > video")).toHaveCount(1);
    await expect(page.locator("fig-media > fig-media-controls")).toHaveCount(1);
    await expect(page.locator("fig-media > fig-media-controls")).not.toHaveAttribute(
      "overlay",
      "",
    );
    await expect(page.locator("fig-media-controls")).toHaveAttribute("role", "group");
    await expect(page.locator("fig-media-controls")).toHaveAttribute(
      "aria-label",
      "Media controls",
    );
  });

  test("fig-media reuses one generated controls row from light DOM", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-media
          id="media-generated-controls"
          type="video"
          src="data:video/mp4;base64,"
          controls
        >
          <fig-media-controls data-generated data-keep="true"></fig-media-controls>
          <fig-media-controls data-generated></fig-media-controls>
        </fig-media>
      `;
    });

    await expect(
      page.locator("#media-generated-controls > fig-media-controls[data-generated]"),
    ).toHaveCount(1);
    await expect(
      page.locator("#media-generated-controls > fig-media-controls[data-generated]"),
    ).toHaveAttribute("data-keep", "true");
  });

  test("fig-image syncs generated captions from the caption attribute", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-image
          id="image-caption"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          alt=""
          caption="Generated image caption"
        ></fig-image>
      `;
    });

    const caption = page.locator("#image-caption > figcaption[data-generated]");
    await expect(caption).toHaveCount(1);
    await expect(caption).toHaveText("Generated image caption");

    await page.locator("#image-caption").evaluate((host) => {
      host.setAttribute("caption", "Updated image caption");
    });
    await expect(caption).toHaveCount(1);
    await expect(caption).toHaveText("Updated image caption");

    await page.locator("#image-caption").evaluate((host) => {
      host.removeAttribute("caption");
    });
    await expect(caption).toHaveCount(0);
  });

  test("fig-video renders generated captions with controls", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-video
          id="video-caption"
          src="data:video/mp4;base64,"
          aria-label="Clip preview"
          caption="Generated video caption"
          controls
          muted
        ></fig-video>
      `;
    });

    await expect(page.locator("#video-caption > figcaption[data-generated]")).toHaveText(
      "Generated video caption",
    );
    await expect(page.locator("#video-caption > fig-media-controls")).toHaveCount(1);

    const captionBeforeControls = await page.locator("#video-caption").evaluate((host) => {
      const caption = host.querySelector("figcaption[data-generated]");
      const controls = host.querySelector("fig-media-controls");
      if (!caption || !controls) return false;
      return Boolean(
        caption.compareDocumentPosition(controls) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
    });
    expect(captionBeforeControls).toBe(true);
  });

  test("fig-video reveals uploaded video and enables controls", async ({ page }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-video id="video-upload" upload="true" controls="true" muted></fig-video>
      `;
    });

    const emptyState = await page.locator("#video-upload").evaluate((host) => {
      const video = host.querySelector("video");
      const controls = host.querySelector("fig-media-controls");
      return {
        videoOpacity: video ? getComputedStyle(video).opacity : null,
        controlsDisabled: controls?.hasAttribute("disabled") ?? null,
        playDisabled:
          controls?.querySelector("fig-button")?.hasAttribute("disabled") ?? null,
      };
    });
    expect(emptyState).toEqual({
      videoOpacity: "0",
      controlsDisabled: true,
      playDisabled: true,
    });

    await page.locator('#video-upload input[type="file"]').setInputFiles({
      name: "clip.mp4",
      mimeType: "video/mp4",
      buffer: Buffer.from("00000000", "hex"),
    });

    await expect
      .poll(() =>
        page.locator("#video-upload").evaluate((host) => {
          const video = host.querySelector("video");
          return video ? getComputedStyle(video).opacity : null;
        }),
      )
      .toBe("1");

    const loadedState = await page.locator("#video-upload").evaluate((host) => {
      const video = host.querySelector("video");
      const controls = host.querySelector("fig-media-controls");
      return {
        videoHasSrc: Boolean(video?.getAttribute("src")),
        controlsDisabled: controls?.hasAttribute("disabled") ?? null,
        playDisabled:
          controls?.querySelector("fig-button")?.hasAttribute("disabled") ?? null,
      };
    });
    expect(loadedState).toEqual({
      videoHasSrc: true,
      controlsDisabled: false,
      playDisabled: false,
    });
  });

  test("fig-media propagates multiple uploads and reports every file", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-image id="image-multiple" upload multiple></fig-image>
        <fig-video id="video-multiple" upload multiple muted></fig-video>
      `;
      const image = root.querySelector("#image-multiple");
      image?.addEventListener("loaded", (event) => {
        const detail = (event as CustomEvent).detail;
        (window as typeof window & { __mediaLoaded?: unknown }).__mediaLoaded = {
          file: detail.file?.name,
          files: Array.from(detail.files ?? [], (file: File) => file.name),
        };
      });
    });

    for (const id of ["image-multiple", "video-multiple"]) {
      await expect(
        page.locator(`#${id} > fig-preview > fig-input-file[multiple]`),
      ).toHaveCount(1);
      await expect(page.locator(`#${id} input[type="file"]`)).toHaveAttribute(
        "multiple",
        "",
      );
    }

    await page.locator('#image-multiple input[type="file"]').setInputFiles([
      {
        name: "first.png",
        mimeType: "image/png",
        buffer: Buffer.from("first"),
      },
      {
        name: "second.png",
        mimeType: "image/png",
        buffer: Buffer.from("second"),
      },
    ]);

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as typeof window & { __mediaLoaded?: unknown })
              .__mediaLoaded,
        ),
      )
      .toEqual({
        file: "first.png",
        files: ["first.png", "second.png"],
      });

    await page.locator("#image-multiple").evaluate((host) => {
      host.removeAttribute("multiple");
    });
    await expect(
      page.locator("#image-multiple > fig-preview > fig-input-file[multiple]"),
    ).toHaveCount(0);
    await expect(
      page.locator('#image-multiple input[type="file"]'),
    ).not.toHaveAttribute("multiple", "");
  });

  test("fig-media preserves direct child captions over generated captions", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = "";

      const media = document.createElement("fig-media");
      media.id = "child-caption";
      media.setAttribute("type", "image");
      media.setAttribute(
        "src",
        "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
      );
      media.setAttribute("alt", "");
      media.setAttribute("caption", "Generated fallback caption");

      const caption = document.createElement("figcaption");
      caption.textContent = "Authored child caption";
      media.append(caption);
      root.append(media);
    });

    await expect(page.locator("#child-caption > figcaption")).toHaveText(
      "Authored child caption",
    );
    await expect(page.locator("#child-caption > figcaption[data-generated]")).toHaveCount(0);
  });

  test("fig-media-controls play button is visible without hover", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-media-controls duration="10" time="0"></fig-media-controls>`;
    });
    await page.waitForTimeout(50);

    const box = await page
      .locator("fig-media-controls fig-button")
      .boundingBox();
    expect(box).toBeTruthy();
    expect(box?.width).toBeGreaterThan(8);
    expect(box?.height).toBeGreaterThan(8);
  });

  test("fig-media-controls seek slider has a transparent background", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-media-controls duration="10" time="4"></fig-media-controls>`;
    });

    await expect(page.locator("fig-media-controls fig-slider")).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
  });

  test("fig-media-controls names the seek slider with formatted value text", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-media-controls duration="90" time="12.3"></fig-media-controls>`;
    });
    await page.waitForTimeout(50);

    const state = await page.locator("fig-media-controls").evaluate((host) => {
      const slider = host.querySelector("fig-slider");
      const input = slider?.querySelector('input[type="range"]');
      const time = host.querySelector(".fig-media-controls-time");
      return {
        hostRole: host.getAttribute("role"),
        hostLabel: host.getAttribute("aria-label"),
        sliderStep: slider?.getAttribute("step"),
        inputStep: input?.getAttribute("step"),
        sliderLabel: input?.getAttribute("aria-label"),
        sliderValueText: input?.getAttribute("aria-valuetext"),
        timeTag: time?.tagName,
        timeText: time?.textContent,
      };
    });

    expect(state).toEqual({
      hostRole: "group",
      hostLabel: "Media controls",
      sliderStep: "0.01",
      inputStep: "0.01",
      sliderLabel: "Seek",
      sliderValueText: "00:12 of 01:30",
      timeTag: "SPAN",
      timeText: "00:12",
    });

    await page.locator("fig-media-controls").evaluate((host) => {
      host.setAttribute("duration", "120");
      host.setAttribute("time", "30");
    });
    await expect
      .poll(() =>
        page.locator("fig-media-controls fig-slider input").evaluate((input) =>
          input.getAttribute("aria-valuetext"),
        ),
      )
      .toBe("00:30 of 02:00");
  });

  test("fig-media-controls preserves fractional seek values", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-media-controls duration="4.37" time="0"></fig-media-controls>`;
    });

    const state = await page
      .locator("fig-media-controls")
      .evaluate((host: HTMLElement) => {
        let seekTime = null;
        host.addEventListener("seek", (event) => {
          seekTime = (event as CustomEvent).detail.time;
        });
        const input = host.querySelector<HTMLInputElement>(
          'fig-slider input[type="range"]',
        );
        if (!input) throw new Error("Missing media seek input");
        input.value = "4.37";
        input.dispatchEvent(
          new Event("input", { bubbles: true, composed: true }),
        );
        return {
          inputValue: input.value,
          hostTime: host.getAttribute("time"),
          seekTime,
        };
      });

    expect(state).toEqual({
      inputValue: "4.37",
      hostTime: "4.37",
      seekTime: 4.37,
    });
  });

  test("fig-media-controls updates playback presentation without reflecting attributes", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-media-controls duration="10" time="1"></fig-media-controls>`;
    });

    const state = await page.locator("fig-media-controls").evaluate((host) => {
      (host as HTMLElement & { setPresentationTime(value: number): void })
        .setPresentationTime(4.25);
      const slider = host.querySelector("fig-slider");
      const input = slider?.querySelector<HTMLInputElement>(
        'input[type="range"]',
      );
      return {
        hostTime: host.getAttribute("time"),
        sliderValue: slider?.getAttribute("value"),
        inputValue: input?.value,
        complete: slider
          ? getComputedStyle(slider).getPropertyValue("--slider-complete").trim()
          : null,
        valueText: input?.getAttribute("aria-valuetext"),
        timeText: host.querySelector(".fig-media-controls-time")?.textContent,
      };
    });

    expect(state).toEqual({
      hostTime: "1",
      sliderValue: "1",
      inputValue: "4.25",
      complete: "0.425",
      valueText: "00:04 of 00:10",
      timeText: "00:04",
    });
  });

  test("fig-media-controls selects its play button while playing", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-media-controls></fig-media-controls>`;
    });

    const controls = page.locator("fig-media-controls");
    const playButton = controls.locator("fig-button");
    await expect(playButton).not.toHaveAttribute("selected");

    await playButton.click();
    await expect(controls).toHaveAttribute("playing", "");
    await expect(playButton).toHaveAttribute("selected", "");

    await playButton.click();
    await expect(controls).not.toHaveAttribute("playing");
    await expect(playButton).not.toHaveAttribute("selected");
  });

  test("fig-image and fig-media forward native load lifecycle events", async ({
    page,
  }) => {
    const received = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-image id="event-image"></fig-image>
        <fig-media id="event-video" type="video"></fig-media>
      `;

      const image = root.querySelector("#event-image")!;
      const video = root.querySelector("#event-video")!;
      const events: Array<Record<string, unknown>> = [];
      const listen = (host: Element, type: string) => {
        host.addEventListener(
          type,
          (event) => {
            const customEvent = event as CustomEvent;
            events.push({
              host: host.id,
              type: event.type,
              targetIsHost: event.target === host,
              bubbles: event.bubbles,
              composed: event.composed,
              loaded: host.hasAttribute("loaded"),
              mediaTag: customEvent.detail?.media?.tagName,
              originalTargetTag:
                customEvent.detail?.originalEvent?.target?.tagName,
            });
          },
          { once: true },
        );
      };

      listen(image, "load");
      listen(image, "error");
      listen(video, "loadstart");
      listen(video, "loadedmetadata");
      listen(video, "canplay");
      listen(video, "waiting");
      listen(video, "error");

      const img = image.querySelector("img")!;
      const videoEl = video.querySelector("video")!;
      img.dispatchEvent(new Event("load"));
      img.dispatchEvent(new Event("error"));
      ["loadstart", "loadedmetadata", "canplay", "waiting", "error"].forEach(
        (type) => videoEl.dispatchEvent(new Event(type)),
      );

      return events;
    });

    expect(received).toEqual([
      {
        host: "event-image",
        type: "load",
        targetIsHost: true,
        bubbles: true,
        composed: true,
        loaded: true,
        mediaTag: "IMG",
        originalTargetTag: "IMG",
      },
      {
        host: "event-image",
        type: "error",
        targetIsHost: true,
        bubbles: true,
        composed: true,
        loaded: false,
        mediaTag: "IMG",
        originalTargetTag: "IMG",
      },
      ...["loadstart", "loadedmetadata", "canplay", "waiting", "error"].map(
        (type) => ({
          host: "event-video",
          type,
          targetIsHost: true,
          bubbles: true,
          composed: true,
          loaded: false,
          mediaTag: "VIDEO",
          originalTargetTag: "VIDEO",
        }),
      ),
    ]);
  });

  test("fig-image reflects loaded state and resets it for a new source", async ({
    page,
  }) => {
    await page.route("**/next-image.png", async (route) => {
      await route.fulfill({
        contentType: "image/gif",
        body: Buffer.from(
          "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
          "base64",
        ),
      });
    });
    const state = await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `<fig-image id="loaded-image"></fig-image>`;
      const image = root.querySelector("#loaded-image")!;
      const nativeImage = image.querySelector("img")!;
      const initial = image.hasAttribute("loaded");
      nativeImage.dispatchEvent(new Event("load"));
      const afterLoad = image.hasAttribute("loaded");
      image.setAttribute("src", "/next-image.png");
      const afterSourceChange = image.hasAttribute("loaded");
      nativeImage.dispatchEvent(new Event("error"));
      return {
        initial,
        afterLoad,
        afterSourceChange,
        afterError: image.hasAttribute("loaded"),
      };
    });

    expect(state).toEqual({
      initial: false,
      afterLoad: true,
      afterSourceChange: false,
      afterError: false,
    });
  });

  test("generated images show a delayed loading spinner with an opt-out", async ({
    page,
  }) => {
    let releaseRequests!: () => void;
    let markRequestsReady!: () => void;
    const requestsReady = new Promise<void>((resolve) => {
      markRequestsReady = resolve;
    });
    const requestHold = new Promise<void>((resolve) => {
      releaseRequests = resolve;
    });
    let requestCount = 0;

    await page.route("**/slow-loading-*.gif", async (route) => {
      requestCount += 1;
      if (requestCount === 2) markRequestsReady();
      await requestHold;
      await route.fulfill({
        contentType: "image/gif",
        body: Buffer.from(
          "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
          "base64",
        ),
      });
    });

    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-image id="loading-image" src="/slow-loading-image.gif" aspect-ratio="4/3" full style="display:flex"></fig-image>
        <fig-media id="loading-media" type="image" src="/slow-loading-media.gif" aspect-ratio="4/3" full style="display:flex"></fig-media>
      `;
    });

    await requestsReady;
    await page.waitForTimeout(175);

    for (const selector of ["#loading-image", "#loading-media"]) {
      await expect(page.locator(selector)).toHaveAttribute("aria-busy", "true");
      const spinner = page.locator(
        `${selector} > fig-preview > fig-spinner[slot="overlay"][data-loading-indicator][data-generated]`,
      );
      await expect(spinner).toHaveCount(1);
      await expect(spinner).toHaveAttribute("size", "small");
      const centerOffset = await spinner.evaluate((element) => {
        const preview = element.parentElement;
        if (preview?.tagName !== "FIG-PREVIEW") {
          throw new Error("Missing fig-preview");
        }
        const spinnerRect = element.getBoundingClientRect();
        const previewRect = preview.getBoundingClientRect();
        return {
          x:
            spinnerRect.left +
            spinnerRect.width / 2 -
            (previewRect.left + previewRect.width / 2),
          y:
            spinnerRect.top +
            spinnerRect.height / 2 -
            (previewRect.top + previewRect.height / 2),
        };
      });
      expect(Math.abs(centerOffset.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(centerOffset.y)).toBeLessThanOrEqual(1);
    }

    await page.locator("#loading-image").evaluate((element) => {
      element.setAttribute("loading-indicator", "false");
    });
    await expect(page.locator("#loading-image")).not.toHaveAttribute(
      "aria-busy",
      "true",
    );
    await expect(
      page.locator(
        '#loading-image > fig-preview > fig-spinner[slot="overlay"][data-loading-indicator]',
      ),
    ).toHaveCount(0);

    releaseRequests();
    await expect(page.locator("#loading-image")).toHaveAttribute("loaded", "");
    await expect(page.locator("#loading-media")).toHaveAttribute("loaded", "");
    await expect(page.locator("#loading-media")).not.toHaveAttribute(
      "aria-busy",
      "true",
    );
    await expect(
      page.locator(
        '#loading-media > fig-preview > fig-spinner[slot="overlay"][data-loading-indicator]',
      ),
    ).toHaveCount(0);
  });

  test("fig-button and file clear controls expose icon-only button names", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-button id="icon-button" icon aria-label="Rotate">
          <fig-icon name="rotate"></fig-icon>
        </fig-button>
        <fig-input-file variant="overlay" filename="asset.png"></fig-input-file>
      `;
    });
    await page.waitForTimeout(50);

    const labels = await page.evaluate(() => {
      const iconButton = document.querySelector("#icon-button");
      const clearButton = document.querySelector("fig-input-file .fig-input-file-clear");
      return {
        icon: iconButton?.getAttribute("aria-label"),
        clear: clearButton?.getAttribute("aria-label"),
      };
    });

    expect(labels).toEqual({ icon: "Rotate", clear: "Remove" });
  });

  test("fig-image and fig-video support icon upload controls", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-image id="empty-image" upload="icon" label="Add image"></fig-image>
        <fig-video id="empty-video" upload="icon" label="Add video" muted></fig-video>
        <fig-image
          id="loaded-image"
          upload="icon"
          label="Add image"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          alt=""
        ></fig-image>
        <fig-video
          id="loaded-video"
          upload="icon"
          label="Add video"
          src="data:video/mp4;base64,AAAA"
          muted
        ></fig-video>
        <fig-video
          id="poster-video"
          upload="icon"
          label="Add video"
          poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          muted
        ></fig-video>
        <fig-image id="dynamic-image" upload label="Upload image"></fig-image>
      `;
      const loadedImage = root.querySelector("#loaded-image");
      (window as typeof window & { __iconUploadEvents?: unknown[] })
        .__iconUploadEvents = [];
      loadedImage?.addEventListener("change", (event) => {
        if (event.target !== loadedImage) return;
        const detail = (event as CustomEvent).detail;
        (
          window as typeof window & { __iconUploadEvents: unknown[] }
        ).__iconUploadEvents.push({
          cleared: detail?.cleared === true,
          src: loadedImage.getAttribute("src"),
        });
      });
    });

    for (const [id, label, accepts] of [
      ["empty-image", "Add image", "image/*"],
      ["empty-video", "Add video", "video/*"],
      ["poster-video", "Add video", "video/*"],
    ]) {
      const input = page.locator(`#${id} fig-input-file[upload="icon"]`);
      const tooltip = input.locator(`:scope > fig-tooltip[text="${label}"]`);
      const button = tooltip.locator(
        ':scope > fig-button[type="upload"][icon]',
      );
      await expect(tooltip).toHaveCount(1);
      await expect(button).toHaveAttribute("aria-label", label);
      await expect(button.locator('fig-icon[name="add"]')).toHaveCount(1);
      await expect(button.locator('input[type="file"]')).toHaveAttribute(
        "accept",
        accepts,
      );
      await expect(button.locator('input[type="file"]')).toHaveAttribute(
        "aria-label",
        label,
      );
    }

    for (const id of ["loaded-image", "loaded-video"]) {
      const input = page.locator(`#${id} fig-input-file[upload="icon"]`);
      await expect(input.locator('fig-button[type="upload"]')).toHaveCount(0);
      await expect(
        input.locator(':scope > fig-tooltip[text="Remove"]'),
      ).toHaveCount(1);
      await expect(input.locator(".fig-input-file-clear")).toHaveAttribute(
        "aria-label",
        "Remove",
      );
      await expect
        .poll(() =>
          input
            .locator(".fig-input-file-clear")
            .evaluate((button) => getComputedStyle(button).display),
        )
        .toBe("flex");
    }

    await page
      .locator("#loaded-image .fig-input-file-clear")
      .evaluate((button: HTMLElement) => button.click());
    await expect(page.locator("#loaded-image")).not.toHaveAttribute("src");
    await expect(
      page.locator(
        '#loaded-image fig-input-file[upload="icon"] fig-button[type="upload"][icon] fig-icon[name="add"]',
      ),
    ).toHaveCount(1);
    expect(
      await page.evaluate(
        () =>
          (window as typeof window & { __iconUploadEvents?: unknown[] })
            .__iconUploadEvents,
      ),
    ).toEqual([{ cleared: false, src: null }]);

    const dynamic = page.locator("#dynamic-image");
    await expect(
      dynamic.locator('fig-input-file fig-button[type="upload"][icon]'),
    ).toHaveCount(0);
    await dynamic.evaluate((host) => host.setAttribute("upload", "icon"));
    await expect(
      dynamic.locator(
        'fig-input-file[upload="icon"] fig-button[type="upload"][icon] fig-icon[name="add"]',
      ),
    ).toHaveCount(1);
    await dynamic.evaluate((host) => host.setAttribute("upload", "false"));
    await expect(dynamic.locator("fig-input-file[data-generated]")).toHaveCount(
      0,
    );
  });

  test("loaded media upload overlay remains visible on keyboard focus", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-image
          upload
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          alt="Uploaded image preview"
        ></fig-image>
      `;
    });
    await page.waitForTimeout(50);

    const opacityBeforeFocus = await page
      .locator("fig-image > fig-preview > fig-input-file[data-generated]")
      .evaluate((element) => getComputedStyle(element).opacity);
    expect(opacityBeforeFocus).toBe("0");

    await page.locator("fig-image fig-input-file input[type=file]").focus();
    await expect
      .poll(() =>
        page
          .locator("fig-image > fig-preview > fig-input-file[data-generated]")
          .evaluate((element) => getComputedStyle(element).opacity),
      )
      .toBe("1");
  });

  test("loaded video upload overlay stays hidden until hover", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-media
          type="video"
          upload
          src="data:video/mp4;base64,AAAA"
          muted
        ></fig-media>
      `;
    });

    const overlay = page.locator(
      "fig-media > fig-preview > fig-input-file[data-generated]",
    );
    await expect
      .poll(() =>
        overlay.evaluate((element) => getComputedStyle(element).opacity),
      )
      .toBe("0");

    await page.locator("fig-media > fig-preview").hover();
    await expect
      .poll(() =>
        overlay.evaluate((element) => getComputedStyle(element).opacity),
      )
      .toBe("1");
  });

  test("fig-image overlays slotted custom children without reparenting them", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const root = document.querySelector("#fixture-root");
      if (!root) throw new Error("Missing #fixture-root");
      root.innerHTML = `
        <fig-image
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
          alt="Image preview"
        >
          <fig-input-file slot="overlay" accepts="image/*" label="Change" variant="overlay"></fig-input-file>
        </fig-image>
      `;
    });
    await page.waitForTimeout(50);

    await expect(
      page.locator("fig-image > fig-input-file[slot='overlay']"),
    ).toHaveCount(1);
    await expect(
      page.locator("fig-image > fig-preview > fig-input-file[slot='overlay']"),
    ).toHaveCount(0);

    const overlayStyle = await page
      .locator("fig-image > fig-input-file[slot='overlay']")
      .evaluate((element) => {
        const style = getComputedStyle(element);
        const hostStyle = getComputedStyle(element.parentElement as Element);
        return {
          hostDisplay: hostStyle.display,
          opacity: style.opacity,
          gridArea: style.gridArea,
          placeSelf: style.placeSelf,
        };
      });

    expect(overlayStyle).toEqual({
      hostDisplay: "grid",
      opacity: "0",
      gridArea: "media-preview",
      placeSelf: "center",
    });

    await page.locator("fig-image > fig-input-file[slot='overlay'] input[type=file]").focus();
    await expect
      .poll(() =>
        page.locator("fig-image > fig-input-file[slot='overlay']").evaluate((element) =>
          getComputedStyle(element).opacity,
        ),
      )
      .toBe("1");
  });
});
