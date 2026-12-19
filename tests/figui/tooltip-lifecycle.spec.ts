import { expect, test, type Page } from "@playwright/test";
import { bootFigFixture } from "./helpers";
import type { FigTooltipElement } from "../../types/index";

const POPUP = "dialog[data-tooltip-managed]";
const DELAY = 500;

type Mode = "hover" | "click" | "manual" | "programmatic" | "forced";

async function mount(page: Page, mode: Mode, shadow = false) {
  await page.evaluate(({ mode, shadow, delay }) => {
    const host = document.createElement("div");
    document.querySelector("#fixture-root")!.append(host);
    const root = shadow ? host.attachShadow({ mode: "open" }) : host;
    root.innerHTML = `
      <span id="description">Authored description</span>
      <button id="trigger" aria-describedby="description">Trigger</button>
      <button id="outside">Outside</button>
    `;
    if (mode === "programmatic") return;
    const trigger = root.querySelector("#trigger")!;
    const tip = document.createElement("fig-tooltip");
    tip.id = "tip";
    tip.setAttribute("text", "Helpful tooltip");
    tip.setAttribute("delay", String(delay));
    if (mode === "forced") tip.setAttribute("show", "");
    else tip.setAttribute("action", mode);
    trigger.replaceWith(tip);
    tip.append(trigger);
  }, { mode, shadow, delay: DELAY });
}

async function start(page: Page, mode: Mode, visible: boolean) {
  await page.locator("#trigger").evaluate((trigger, { mode, delay }) => {
    if (mode === "click") (trigger as HTMLButtonElement).click();
    if (mode === "hover") {
      trigger.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    }
    if (mode === "manual") trigger.parentElement!.setAttribute("open", "");
    if (mode === "programmatic") {
      const Tooltip = customElements.get("fig-tooltip") as CustomElementConstructor & {
        show(anchor: Element, text: string, options: { delay: number }): void;
      };
      Tooltip.show(trigger, "Helpful tooltip", { delay });
    }
  }, { mode, delay: DELAY });
  if (visible) {
    await page.clock.runFor(DELAY + 50);
    await expect(page.locator(POPUP)).toBeVisible();
  } else {
    await expect(page.locator(POPUP)).toHaveCount(0);
  }
}

async function expectDismissed(page: Page) {
  await page.clock.runFor(DELAY + 50);
  await expect(page.locator(POPUP)).toHaveCount(0);
  await expect(page.locator("#trigger")).toHaveAttribute("aria-describedby", "description");
}

test.beforeEach(async ({ page }) => {
  await bootFigFixture(page);
  await page.evaluate(() => Promise.all(
    ["fig-tooltip", "fig-popup", "fig-menu"].map((tag) => customElements.whenDefined(tag)),
  ));
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(10_000);
});

for (const visible of [false, true]) {
  const phase = visible ? "visible" : "pending";

  for (const mode of ["hover", "click", "programmatic"] as const) {
    test(`window blur dismisses ${phase} ${mode} tooltips`, async ({ page }) => {
      await mount(page, mode, true);
      await start(page, mode, visible);
      await page.evaluate(() => window.dispatchEvent(new FocusEvent("blur")));
      await expectDismissed(page);
      await page.evaluate(() => window.dispatchEvent(new FocusEvent("focus")));
      await page.locator("#trigger").evaluate((trigger) => {
        trigger.dispatchEvent(new FocusEvent("focus"));
      });
      await expectDismissed(page);
      await start(page, mode, true);
    });
  }

  test(`hiding the document dismisses a ${phase} hover tooltip`, async ({ page }) => {
    await mount(page, "hover");
    await start(page, "hover", visible);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expectDismissed(page);
    await page.evaluate(() => {
      Reflect.deleteProperty(document, "hidden");
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expectDismissed(page);
  });

  test(`opening a Fig menu dismisses a ${phase} shadow-root tooltip`, async ({ page }) => {
    await mount(page, "hover", true);
    await page.evaluate(() => {
      document.querySelector("#fixture-root")!.insertAdjacentHTML("beforeend", `
        <fig-menu id="menu">
          <button fig-menu-trigger>Actions</button>
          <fig-menu-item value="copy">Copy</fig-menu-item>
        </fig-menu>
      `);
    });
    await start(page, "hover", visible);
    await page.locator("#menu").evaluate((element) => {
      (element as HTMLElement & { open: boolean }).open = true;
    });
    await expect(page.locator("#menu dialog")).toBeVisible();
    await expectDismissed(page);
  });

  test(`outside press dismisses a ${phase} click tooltip`, async ({ page }) => {
    await mount(page, "click", true);
    await start(page, "click", visible);
    await page.locator("#outside").evaluate((outside) => {
      outside.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true,
        composed: true,
      }));
    });
    await expectDismissed(page);
  });

  test(`Escape dismisses a ${phase} hover tooltip without moving focus`, async ({ page }) => {
    await mount(page, "hover");
    await page.locator("#outside").focus();
    await start(page, "hover", visible);
    await page.keyboard.press("Escape");
    await expectDismissed(page);
    await expect(page.locator("#outside")).toBeFocused();
  });

  test(`replacing a trigger cleans up a ${phase} tooltip and binds the new trigger`, async ({ page }) => {
    await mount(page, "hover");
    await start(page, "hover", visible);
    const originalDescription = await page.locator("#trigger").evaluate(async (trigger) => {
      trigger.replaceWith(trigger.cloneNode());
      const replacement = document.querySelector("#trigger")!;
      replacement.setAttribute("aria-describedby", "description");
      await Promise.resolve();
      return trigger.getAttribute("aria-describedby");
    });
    expect(originalDescription).toBe("description");
    await expectDismissed(page);
    await start(page, "hover", true);
  });

  test(`removing a programmatic anchor dismisses its ${phase} tooltip`, async ({ page }) => {
    await mount(page, "programmatic", true);
    await start(page, "programmatic", visible);
    await page.locator("#trigger").evaluate((anchor) => {
      (anchor.getRootNode() as ShadowRoot).host.remove();
    });
    await page.clock.runFor(DELAY + 50);
    await expect(page.locator(POPUP)).toHaveCount(0);
  });
}

test("fresh keyboard input allows a new focus tooltip after reactivation", async ({ page }) => {
  await mount(page, "hover");
  await page.locator("#trigger").focus();
  await page.clock.runFor(DELAY + 50);
  await expect(page.locator(POPUP)).toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(new FocusEvent("blur"));
    window.dispatchEvent(new FocusEvent("focus"));
    document.querySelector("#trigger")!.dispatchEvent(new FocusEvent("focus"));
  });
  await expectDismissed(page);
  await page.locator("#outside").focus();
  await page.keyboard.press("ArrowLeft");
  await page.locator("#trigger").focus();
  await page.clock.runFor(DELAY + 50);
  await expect(page.locator(POPUP)).toBeVisible();
});

for (const dismissal of ["close button", "outside click", "Escape"] as const) {
  test(`closing a popup via ${dismissal} restores opener focus without showing its tooltip`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Chromium popup focus restoration");
    await page.evaluate((delay) => {
      const root = document.querySelector("#fixture-root")!;
      root.innerHTML = `
        <fig-header id="settings-header">
          <fig-tooltip text="Border settings" delay="${delay}">
            <fig-button id="trigger" aria-controls="settings">Border settings</fig-button>
          </fig-tooltip>
          <dialog is="fig-popup" id="settings" anchor="#settings-header" position="bottom left" popover="manual">
            <input id="inside" aria-label="Border width">
            <fig-button id="close">Close</fig-button>
          </dialog>
        </fig-header>
        <button id="next">Next control</button>
        <div id="outside" style="position: fixed; right: 24px; bottom: 24px; padding: 12px;">Outside</div>
      `;
      const popup = root.querySelector<HTMLDialogElement>("#settings")!;
      root.querySelector("#trigger")!.addEventListener("click", () => { popup.open = true; });
      root.querySelector("#close")!.addEventListener("click", () => { popup.open = false; });
    }, DELAY);

    const opener = page.locator("#trigger");
    const popup = page.locator("#settings");
    const outside = page.locator("#outside");
    const tooltip = page.locator(POPUP);
    await opener.hover();
    await page.clock.runFor(DELAY + 50);
    await expect(tooltip).toBeVisible();

    await opener.click();
    await expect(popup).toBeVisible();
    const inside = page.locator("#inside");
    await inside.click();
    await expect(inside).toBeFocused();
    await expect(tooltip).toHaveCount(0);
    await page.clock.runFor(50);

    if (dismissal === "close button") {
      await page.locator("#close").click();
    } else if (dismissal === "outside click") {
      await outside.click();
    } else {
      await outside.hover();
      await page.keyboard.press("Escape");
    }

    await expect(popup).toBeHidden();
    await expect.poll(async () => {
      await page.clock.runFor(32);
      return opener.evaluate((element) => element.matches(":focus"));
    }).toBe(true);
    await page.clock.runFor(DELAY + 50);
    await expect(tooltip).toHaveCount(0);

    await opener.hover();
    await page.clock.runFor(DELAY + 50);
    await expect(tooltip).toBeVisible();
    await outside.hover();
    await expect(tooltip).toHaveCount(0);

    await page.keyboard.press("Tab");
    await expect(page.locator("#next")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(opener).toBeFocused();
    await page.clock.runFor(DELAY + 50);
    await expect(tooltip).toBeVisible();
  });
}

test("opening a native popover dismisses a tooltip inside the same shadow root", async ({ page }) => {
  await mount(page, "hover", true);
  await start(page, "hover", true);
  await page.locator("#trigger").evaluate((trigger) => {
    const overlay = document.createElement("div");
    overlay.id = "native";
    overlay.setAttribute("popover", "");
    overlay.textContent = "Native popover";
    trigger.getRootNode().appendChild(overlay);
    overlay.showPopover();
  });
  await expect(page.locator("#native")).toBeVisible();
  await expectDismissed(page);
});

test("closing a native popover dismisses its nested tooltip", async ({ page }) => {
  await mount(page, "hover", true);
  await page.locator("#tip").evaluate((tip) => {
    const overlay = document.createElement("div");
    overlay.id = "native";
    overlay.setAttribute("popover", "");
    tip.replaceWith(overlay);
    overlay.append(tip);
    overlay.showPopover();
  });
  await start(page, "hover", true);
  await page.locator("#native").evaluate((overlay) => (overlay as HTMLElement).hidePopover());
  await expectDismissed(page);
});

test("scroll inside a shadow root dismisses its tooltip", async ({ page }) => {
  await mount(page, "hover", true);
  await start(page, "hover", true);
  await page.locator("#tip").evaluate((tip) => {
    tip.dispatchEvent(new Event("scroll"));
  });
  await expectDismissed(page);
});

for (const mode of ["hover", "programmatic"] as const) {
  test(`${mode} tooltip reuses its popup and content after dismissal`, async ({ page }) => {
    await mount(page, mode);
    await start(page, mode, true);
    const popup = page.locator(POPUP);
    const original = await popup.evaluateHandle(el => [el, el.firstElementChild]);
    await page.keyboard.press("Escape");
    await expectDismissed(page);
    await start(page, mode, true);
    expect(await popup.evaluate((el, nodes) =>
      el === nodes[0] && el.firstElementChild === nodes[1], original)).toBe(true);
    await original.dispose();
  });
}

test("Escape removes the programmatic popup", async ({ page }) => {
  await mount(page, "programmatic");
  await start(page, "programmatic", true);
  await page.keyboard.press("Escape");
  await expectDismissed(page);
});

test("changing action invalidates the previous trigger's pending request", async ({ page }) => {
  await mount(page, "hover");
  await start(page, "hover", false);
  await page.locator("#tip").evaluate((tip) => tip.setAttribute("action", "manual"));
  await expectDismissed(page);
  await start(page, "manual", true);
});

test("a forced tooltip remains visible until show is removed", async ({ page }) => {
  await mount(page, "forced");
  await start(page, "forced", true);
  await page.evaluate(() => window.dispatchEvent(new FocusEvent("blur")));
  await page.keyboard.press("Escape");
  await expect(page.locator(POPUP)).toBeVisible();
  await page.locator("#tip").evaluate((tip) => tip.removeAttribute("show"));
  await expectDismissed(page);
});

test("deactivation invalidates a tooltip opening through its public method", async ({ page }) => {
  await mount(page, "hover");
  await page.locator("#tip").evaluate((tip) => {
    (tip as FigTooltipElement).showPopup();
    window.dispatchEvent(new FocusEvent("blur"));
  });
  await expectDismissed(page);
});
