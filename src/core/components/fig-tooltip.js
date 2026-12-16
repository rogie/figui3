/*
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/
import {
  HTMLElement,
  figBuiltInPolyfillReady,
  figDefineElement,
  figGetOverlayRoot,
  figUniqueId,
} from "../runtime/index.js";

/* Tooltip */
/**
 * A custom tooltip element that displays on hover, focus, or click.
 * @attr {string} action - The trigger action: "hover" (default), "click", or "manual"
 * @attr {number} delay - Delay in milliseconds before showing tooltip (default: 500)
 * @attr {string} text - The tooltip text content
 * @attr {string} theme - Optional theme passed to the underlying popup (e.g. "brand").
 * @attr {string} pointer - "false" to hide the beak.
 * @attr {boolean} show - When set, force-show the tooltip (ignores hide).
 *
 * Call {@link FigTooltip.dismissHoverTooltips} when opening menus/dialogs so
 * hover tips do not stay visible over interactive overlays.
 */
class FigTooltip extends HTMLElement {
  static #warmupWindow = 1000;
  static #documents = new WeakMap();
  static #programmatic = new WeakMap();

  #boundShowDelayedPopup;
  #boundHandlePointerLeave;
  #boundHandleTriggerPopupLifecycle;
  #boundHandleFocus;
  #boundHandleBlur;
  #boundHandleTouchStart;
  #boundHandleTouchMove;
  #boundHandleTouchEnd;
  #boundHandleTouchCancel;
  #boundHandleDialogClose;
  #boundHandlePopupLifecycle;
  #parentDialog = null;
  #triggerEl = null;
  #describedTrigger = null;
  #childObserver = null;
  #documentState = null;
  #suppressFocusOpen = false;
  #interactiveOverlayOpen = false;
  #openTimer;
  #openFrame;
  #touchTimeout;
  #isTouching = false;
  #requestGeneration = 0;
  constructor() {
    super();
    this.action = this.getAttribute("action") || "hover";
    let delay = parseInt(this.getAttribute("delay"));
    this.delay = !isNaN(delay) ? delay : 500;

    this.#boundShowDelayedPopup = this.showDelayedPopup.bind(this);
    this.#boundHandlePointerLeave = this.#handlePointerLeave.bind(this);
    this.#boundHandleTriggerPopupLifecycle = (event) => {
      this.#handleTriggerPopupState(event.detail?.state);
    };
    this.#boundHandleFocus = () => {
      if (
        !this.#suppressFocusOpen &&
        !this.#documentState?.suppressRestoredFocus &&
        !this.#documentState?.overlayOpening
      ) {
        this.showDelayedPopup();
      }
    };
    this.#boundHandleBlur = () => {
      if (!this.#interactiveOverlayOpen) this.#suppressFocusOpen = false;
      this.hidePopup();
    };
    this.#boundHandleTouchStart = this.#handleTouchStart.bind(this);
    this.#boundHandleTouchMove = this.#handleTouchMove.bind(this);
    this.#boundHandleTouchEnd = this.#handleTouchEnd.bind(this);
    this.#boundHandleTouchCancel = this.#handleTouchCancel.bind(this);
    this.#boundHandlePopupLifecycle = (event) => {
      const state = event.detail?.state;
      this.isOpen = state === "opening" || state === "open";
      if (state === "closed") this.#dismiss(true);
    };
    this.#boundHandleDialogClose = () => this.#dismiss(true);
  }
  connectedCallback() {
    this.#documentState = FigTooltip.#getDocumentState(this.ownerDocument);
    FigTooltip.#listenForRootEvents(this.#documentState, this.getRootNode());
    this.setup();
    this.#bindTriggerListeners();
    this.#childObserver = new MutationObserver(() => {
      if (this.#triggerEl === this.firstElementChild) return;
      this.#dismiss(true);
      this.#bindTriggerListeners();
      if (this.#showPersisted) this.showPopup();
    });
    this.#childObserver.observe(this, { childList: true });
    this.#parentDialog = this.closest("dialog");
    if (this.#parentDialog) {
      this.#parentDialog.addEventListener("close", this.#boundHandleDialogClose);
    }
    if (this.#showPersisted) this.showPopup();
    else if (this.open) this.#scheduleAttributeOpen();
  }

  disconnectedCallback() {
    this.#dismiss(true);
    this.#unbindTriggerListeners();
    this.#childObserver?.disconnect();
    this.#childObserver = null;
    if (this.#parentDialog) {
      this.#parentDialog.removeEventListener("close", this.#boundHandleDialogClose);
      this.#parentDialog = null;
    }
    this.#documentState = null;
  }

  #bindTriggerListeners() {
    this.#unbindTriggerListeners();

    const trigger = this.firstElementChild;
    this.#triggerEl = trigger;
    if (!trigger) return;
    if (this.action === "hover") {
      if (!this.isTouchDevice()) {
        trigger.addEventListener("pointerenter", this.#boundShowDelayedPopup);
        trigger.addEventListener("pointerleave", this.#boundHandlePointerLeave);
      }
      trigger.addEventListener(
        "fig-popup-lifecycle",
        this.#boundHandleTriggerPopupLifecycle,
      );
      trigger.addEventListener("touchstart", this.#boundHandleTouchStart, {
        passive: true,
      });
      trigger.addEventListener("touchmove", this.#boundHandleTouchMove, {
        passive: true,
      });
      trigger.addEventListener("touchend", this.#boundHandleTouchEnd, {
        passive: true,
      });
      trigger.addEventListener("touchcancel", this.#boundHandleTouchCancel, {
        passive: true,
      });
      trigger.addEventListener("focus", this.#boundHandleFocus);
      trigger.addEventListener("blur", this.#boundHandleBlur);
    } else if (this.action === "click") {
      trigger.addEventListener("click", this.#boundShowDelayedPopup);
      trigger.addEventListener("touchstart", this.#boundShowDelayedPopup, {
        passive: true,
      });
    }
  }

  #unbindTriggerListeners() {
    const trigger = this.#triggerEl;
    if (!trigger) return;
    if (this.action === "hover") {
      trigger.removeEventListener("pointerenter", this.#boundShowDelayedPopup);
      trigger.removeEventListener("pointerleave", this.#boundHandlePointerLeave);
      trigger.removeEventListener(
        "fig-popup-lifecycle",
        this.#boundHandleTriggerPopupLifecycle,
      );
      trigger.removeEventListener("touchstart", this.#boundHandleTouchStart);
      trigger.removeEventListener("touchmove", this.#boundHandleTouchMove);
      trigger.removeEventListener("touchend", this.#boundHandleTouchEnd);
      trigger.removeEventListener("touchcancel", this.#boundHandleTouchCancel);
      trigger.removeEventListener("focus", this.#boundHandleFocus);
      trigger.removeEventListener("blur", this.#boundHandleBlur);
    } else if (this.action === "click") {
      trigger.removeEventListener("click", this.#boundShowDelayedPopup);
      trigger.removeEventListener("touchstart", this.#boundShowDelayedPopup);
    }
    this.#triggerEl = null;
    this.#interactiveOverlayOpen = false;
    this.#suppressFocusOpen = false;
  }

  setup() {
    this.style.display = "contents";
  }

  render() {
    this.destroy();
    const doc = this.ownerDocument;
    const trigger = this.firstElementChild;
    const supportsPopover =
      typeof HTMLElement !== "undefined" &&
      "popover" in HTMLElement.prototype;

    const content = doc.createElement("span");
    // Customized built-in: `is` MUST be passed via createElement options;
    // setAttribute("is", ...) after the fact is a no-op per the HTML spec.
    this.popup = doc.createElement("dialog", { is: "fig-popup" });
    // Also set the `is` attribute explicitly so CSS selectors like
    // `dialog[is="fig-popup"]` match. createElement's `is` option upgrades
    // the element but doesn't reflect to the attribute in all engines.
    this.popup.setAttribute("is", "fig-popup");
    this.popup.setAttribute("variant", "tooltip");
    this.popup.setAttribute("data-tooltip-managed", "");
    this.popup.setAttribute("role", "tooltip");
    this.popup.setAttribute("closedby", "none");
    this.popup.addEventListener(
      "fig-popup-lifecycle",
      this.#boundHandlePopupLifecycle,
    );
    if (supportsPopover) this.popup.setAttribute("popover", "manual");

    const tooltipId = figUniqueId();
    this.popup.setAttribute("id", tooltipId);
    const theme = this.getAttribute("theme");
    if (theme) this.popup.setAttribute("theme", theme);
    const pointer = this.getAttribute("pointer");
    if (pointer !== null) this.popup.setAttribute("pointer", pointer);

    this.popup.append(content);
    content.innerText = this.getAttribute("text") ?? "";

    // Preserve any descriptions supplied by the consumer and append the
    // transient tooltip id for as long as this popup exists.
    if (trigger) {
      const describedBy = new Set(
        (trigger.getAttribute("aria-describedby") || "")
          .split(/\s+/)
          .filter(Boolean),
      );
      describedBy.add(tooltipId);
      trigger.setAttribute(
        "aria-describedby",
        [...describedBy].join(" "),
      );
      this.#describedTrigger = trigger;
    }

    // Attach to DOM.
    // - With popover support, body is fine because top-layer promotion handles
    //   stacking above any open <dialog> (including modal).
    // - Without popover support, fall back to today's behavior: nearest open
    //   <dialog> ancestor if present, else document.body.
    if (supportsPopover) {
      (figGetOverlayRoot(doc) ?? doc.body).append(this.popup);
    } else {
      const parentDialog = this.closest("dialog");
      if (parentDialog && parentDialog.open) {
        parentDialog.append(this.popup);
      } else {
        (figGetOverlayRoot(doc) ?? doc.body).append(this.popup);
      }
    }

    // Bind the popup's anchor to this tooltip's trigger child so fig-popup
    // can position itself and update its beak via data-beak-side.
    this.popup.anchor = trigger;
  }

  destroy() {
    if (this.popup) {
      this.#removeDescribedBy(this.popup.id);
      this.#describedTrigger = null;
      this.popup.removeEventListener(
        "fig-popup-lifecycle",
        this.#boundHandlePopupLifecycle,
      );
      this.popup.open = false;
      this.popup.remove();
      this.popup = null;
    }
    this.isOpen = false;
  }
  #removeDescribedBy(id) {
    const trigger = this.#describedTrigger;
    if (!trigger || !id) return;
    const value = trigger.getAttribute("aria-describedby");
    if (!value) return;
    const next = value
      .split(/\s+/)
      .filter((token) => token && token !== id)
      .join(" ");
    if (next) trigger.setAttribute("aria-describedby", next);
    else trigger.removeAttribute("aria-describedby");
  }
  isTouchDevice() {
    return (
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      navigator.msMaxTouchPoints > 0
    );
  }

  get #showPersisted() {
    return this.hasAttribute("show") && this.getAttribute("show") !== "false";
  }

  #isWarmSession() {
    const { hoverOpen, lastShownAt, lastHiddenAt } = this.#documentState;
    const now = Date.now();
    const windowMs = FigTooltip.#warmupWindow;
    return (
      (this.action === "hover" && hoverOpen !== null) ||
      now - lastShownAt < windowMs ||
      now - lastHiddenAt < windowMs
    );
  }

  #trackOpenRequest() {
    const state = this.#documentState;
    if (!state || !this.isConnected || !this.firstElementChild) return false;
    if (this.#showPersisted) return true;
    if (state.windowInactive || this.ownerDocument.hidden) return false;
    if (this.action === "hover" && this.#interactiveOverlayOpen) return false;
    state.active.add(this);
    return true;
  }

  #cancelOpenRequest() {
    this.#requestGeneration += 1;
    clearTimeout(this.#openTimer);
    if (this.#openFrame !== undefined) {
      this.ownerDocument.defaultView?.cancelAnimationFrame(this.#openFrame);
    }
    this.#openTimer = undefined;
    this.#openFrame = undefined;
  }

  #scheduleAttributeOpen() {
    if (this.#showPersisted || !this.#trackOpenRequest()) return;
    this.#cancelOpenRequest();
    this.#openFrame = this.ownerDocument.defaultView?.requestAnimationFrame(() => {
      this.#openFrame = undefined;
      this.showDelayedPopup();
    });
  }

  showDelayedPopup(event) {
    if (this.#showPersisted || !this.#trackOpenRequest()) return;
    if (event?.type === "click" && this.action === "click" && this.isOpen) {
      this.hidePopup();
      return;
    }
    this.#cancelOpenRequest();
    if (event?.type === "pointerenter") {
      const trigger = this.#triggerEl;
      const openSelect =
        trigger?.matches?.("fig-select[open]") ||
        trigger?.querySelector?.("fig-select[open]");
      if (openSelect) {
        this.hidePopup();
        return;
      }
    }
    if (this.#isWarmSession()) {
      this.showPopup();
      return;
    }
    this.#openTimer = setTimeout(() => {
      this.#openTimer = undefined;
      this.showPopup();
    }, this.delay);
  }

  async showPopup() {
    if (!this.#trackOpenRequest()) return;
    this.#cancelOpenRequest();
    const generation = this.#requestGeneration;
    const doc = this.ownerDocument;
    const trigger = this.firstElementChild;
    await figBuiltInPolyfillReady;
    await doc.defaultView?.customElements.whenDefined("fig-popup");
    if (generation !== this.#requestGeneration) return;
    if (
      trigger !== this.firstElementChild ||
      !this.#trackOpenRequest() ||
      (this.#parentDialog && !this.#parentDialog.open && !this.#parentDialog.matches(":popover-open"))
    ) {
      this.#dismiss(true);
      return;
    }
    const state = this.#documentState;
    if (
      this.action === "hover" &&
      !this.#showPersisted &&
      state.hoverOpen &&
      state.hoverOpen !== this
    ) {
      state.hoverOpen.hidePopup();
    }
    if (!this.popup) this.render();
    if (!this.popup) return;
    this.popup.open = true;

    if (this.#showPersisted) state.active.delete(this);
    else if (this.action === "hover" && this.isOpen) state.hoverOpen = this;
    state.lastShownAt = Date.now();
  }

  hidePopup() {
    this.#dismiss();
  }

  #dismiss(force = false) {
    if (!force && this.#showPersisted) return;
    this.#cancelOpenRequest();
    clearTimeout(this.#touchTimeout);
    this.#isTouching = false;
    const wasShowing = this.isOpen;
    const state = this.#documentState;
    if (state) {
      state.active.delete(this);
      if (state.hoverOpen === this) state.hoverOpen = null;
      if (wasShowing) state.lastHiddenAt = Date.now();
    }
    this.destroy();
  }

  hidePopupOutsideClick(event) {
    const path = event.composedPath();
    if (path.includes(this.#triggerEl) || path.includes(this.popup)) return;
    this.hidePopup();
  }

  // Pointer event handlers
  #handlePointerLeave(event) {
    // Don't hide immediately if we're in a touch interaction
    if (!this.#isTouching) {
      this.hidePopup();
    }
  }

  #handleTriggerPopupState(state) {
    if (state === "opening" || state === "open") {
      this.#interactiveOverlayOpen = true;
      this.#suppressFocusOpen = true;
      this.hidePopup();
      return;
    }
    if (state === "closing") {
      this.#interactiveOverlayOpen = true;
      return;
    }
    if (state !== "closed") return;

    this.#interactiveOverlayOpen = false;
    requestAnimationFrame(() => {
      const trigger = this.#triggerEl;
      if (
        !this.#interactiveOverlayOpen &&
        trigger !== this.ownerDocument.activeElement &&
        !trigger?.matches?.(":focus, :focus-within")
      ) {
        this.#suppressFocusOpen = false;
      }
    });
  }

  // Touch event handlers for mobile support
  #handleTouchStart(event) {
    if (this.action === "hover") {
      this.#isTouching = true;
      // Clear any existing touch timeout
      clearTimeout(this.#touchTimeout);
      // Show popup on touch start for hover action
      this.showDelayedPopup();
    }
  }

  #handleTouchMove(event) {
    if (this.action === "hover" && this.#isTouching) {
      // If user is scrolling/moving, cancel the tooltip after a delay
      clearTimeout(this.#touchTimeout);
      this.#touchTimeout = setTimeout(() => {
        this.#isTouching = false;
        this.hidePopup();
      }, 150);
    }
  }

  #handleTouchEnd(event) {
    if (this.action === "hover" && this.#isTouching) {
      // Delay setting isTouching to false to prevent pointerleave from hiding immediately
      clearTimeout(this.#touchTimeout);
      this.#touchTimeout = setTimeout(() => {
        this.#isTouching = false;
        this.hidePopup();
      }, 300); // Increased delay for better mobile UX
    }
  }

  #handleTouchCancel(event) {
    if (this.action === "hover" && this.#isTouching) {
      this.#isTouching = false;
      clearTimeout(this.#touchTimeout);
      this.hidePopup();
    }
  }

  #suppressFocusAfterDismissal() {
    this.#suppressFocusOpen = true;
    setTimeout(() => {
      if (!this.#interactiveOverlayOpen && !this.#triggerEl?.matches(":focus-within")) {
        this.#suppressFocusOpen = false;
      }
    }, 0);
  }

  static get observedAttributes() {
    return ["action", "delay", "open", "pointer", "show", "text", "theme"];
  }
  get text() {
    return this.getAttribute("text") ?? "";
  }
  set text(value) {
    this.setAttribute("text", value);
  }
  #updateText(value) {
    if (!this.popup) return;
    const content = this.popup.firstElementChild ?? this.popup.firstChild;
    if (!content) return;
    content.innerText = value;
    // fig-popup observes content size changes and will reposition itself.
  }
  get open() {
    return this.hasAttribute("open") && this.getAttribute("open") !== "false";
  }
  set open(value) {
    if (value === false || value === "false" || value === null) {
      this.removeAttribute("open");
    } else {
      this.setAttribute("open", "true");
    }
  }
  attributeChangedCallback(name, _oldValue, newValue) {
    if (name === "action") {
      this.hidePopup();
      this.#unbindTriggerListeners();
      this.action = newValue || "hover";
      if (this.isConnected) this.#bindTriggerListeners();
    }
    if (name === "delay") {
      let delay = parseInt(newValue);
      this.delay = !isNaN(delay) ? delay : 500;
    }
    if (name === "open") {
      if (this.open) this.#scheduleAttributeOpen();
      else this.hidePopup();
    }
    if (name === "show") {
      const on = newValue !== null && newValue !== "false";
      if (on) {
        this.#cancelOpenRequest();
        if (this.#documentState?.hoverOpen === this) {
          this.#documentState.hoverOpen = null;
        }
        this.#documentState?.active.delete(this);
        this.showPopup();
      } else {
        this.hidePopup();
      }
    }
    if (name === "text") {
      this.#updateText(newValue ?? "");
    }
    if (name === "pointer") {
      if (this.popup) {
        if (newValue !== null) this.popup.setAttribute("pointer", newValue);
        else this.popup.removeAttribute("pointer");
      }
    }
    if (name === "theme") {
      if (this.popup) {
        if (newValue) this.popup.setAttribute("theme", newValue);
        else this.popup.removeAttribute("theme");
      }
    }
  }

  static #getDocumentState(doc) {
    const existing = FigTooltip.#documents.get(doc);
    if (existing) return existing;
    const state = {
      active: new Set(),
      programmatic: new Set(),
      roots: new WeakSet(),
      overlayOpening: false,
      hoverOpen: null,
      lastShownAt: -Infinity,
      lastHiddenAt: -Infinity,
      windowInactive: false,
      suppressRestoredFocus: false,
    };
    FigTooltip.#documents.set(doc, state);
    const win = doc.defaultView;
    FigTooltip.#listenForRootEvents(state, doc);

    const handlePointerLeftDocument = () => {
      FigTooltip.#dismissActive(state, { hoverOnly: true });
    };
    const handleViewportChange = () => {
      FigTooltip.#dismissActive(state);
    };
    const deactivate = () => {
      state.suppressRestoredFocus = true;
      FigTooltip.#dismissActive(state);
    };

    doc.documentElement.addEventListener("mouseleave", handlePointerLeftDocument);
    doc.addEventListener("mouseout", (event) => {
      if (event.relatedTarget) return;
      handlePointerLeftDocument();
    });
    win?.addEventListener("scroll", handleViewportChange, { passive: true });
    win?.visualViewport?.addEventListener("scroll", handleViewportChange, {
      passive: true,
    });
    win?.visualViewport?.addEventListener("resize", handleViewportChange, {
      passive: true,
    });
    win?.addEventListener("blur", () => {
      state.windowInactive = true;
      deactivate();
    });
    win?.addEventListener("focus", () => {
      state.windowInactive = false;
    });
    win?.addEventListener("pagehide", deactivate);
    doc.addEventListener("visibilitychange", () => {
      if (doc.hidden) deactivate();
    });
    doc.addEventListener("pointerdown", (event) => {
      state.suppressRestoredFocus = false;
      for (const tip of state.active) {
        if (tip.action === "click") {
          tip.hidePopupOutsideClick(event);
        } else if (tip.action === "hover") {
          tip.#suppressFocusAfterDismissal();
          tip.hidePopup();
        }
      }
    }, true);
    doc.addEventListener("click", (event) => {
      for (const tip of state.active) {
        if (tip.action === "click") tip.hidePopupOutsideClick(event);
      }
    }, true);
    doc.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") {
        state.suppressRestoredFocus = false;
        return;
      }
      const visible = [...state.active].some((tip) => tip.isOpen) ||
        [...state.programmatic].some((anchor) => FigTooltip.#programmatic.get(anchor)?.popup?.open);
      FigTooltip.#dismissActive(state);
      if (visible) event.preventDefault();
    }, true);

    // Same-origin embed: leaving the iframe element (e.g. into a parent dialog).
    try {
      const frame = win?.frameElement;
      if (frame) {
        frame.addEventListener("mouseleave", handlePointerLeftDocument);
      }
    } catch {}

    win?.addEventListener("message", (event) => {
      if (event?.data?.type !== "figui:dismiss-tooltips") return;
      if (win.parent !== win && event.source !== win.parent) return;
      handlePointerLeftDocument();
    });
    return state;
  }

  static #listenForRootEvents(state, root) {
    if (state.roots.has(root)) return;
    state.roots.add(root);
    root.addEventListener("scroll", () => FigTooltip.#dismissActive(state), {
      capture: true,
      passive: true,
    });
    root.addEventListener("beforetoggle", (event) => {
      const overlay = event.target;
      if (!overlay.matches?.("[popover], dialog") ||
        overlay.matches('[data-tooltip-managed], [variant="tooltip"]')) return;
      if (event.newState === "open") {
        FigTooltip.#dismissForOpeningOverlay(state);
      } else if (event.newState === "closed") {
        FigTooltip.#dismissActive(state, { overlay });
      }
    }, true);
  }

  static #isWithin(node, ancestor) {
    for (; node; node = node.assignedSlot ?? node.parentNode ?? node.host) {
      if (node === ancestor) return true;
    }
    return false;
  }

  static #dismissActive(state, { hoverOnly = false, overlay = null } = {}) {
    for (const tip of state.active) {
      if (hoverOnly && tip.action !== "hover") continue;
      if (overlay && !FigTooltip.#isWithin(tip, overlay)) continue;
      if (hoverOnly) tip.#suppressFocusAfterDismissal();
      tip.hidePopup();
    }
    for (const anchor of state.programmatic) {
      if (!overlay || FigTooltip.#isWithin(anchor, overlay)) FigTooltip.hide(anchor);
    }
  }

  static #dismissForOpeningOverlay(state) {
    // Dialogs synchronously move focus to their first focusable child.
    state.overlayOpening = true;
    queueMicrotask(() => { state.overlayOpening = false; });
    FigTooltip.#dismissActive(state, { hoverOnly: true });
  }

  /**
   * Dismiss open/pending hover tooltips and programmatic {@link FigTooltip.show} tips.
   * Skips `show`-persisted and `action="click"` tooltips. Call when opening menus/dialogs.
   */
  static dismissHoverTooltips(doc = document) {
    const state = FigTooltip.#documents.get(doc);
    if (state) FigTooltip.#dismissForOpeningOverlay(state);
  }

  static handleOpenerPopupState(opener, state) {
    const tip = opener.parentElement;
    if (
      tip instanceof FigTooltip &&
      tip.#triggerEl === opener &&
      tip.action === "hover"
    ) {
      tip.#handleTriggerPopupState(state);
    }
  }

  static show(anchor, text, options = {}) {
    FigTooltip.hide(anchor);
    if (!anchor?.isConnected) return;
    const doc = anchor.ownerDocument;
    const documentState = FigTooltip.#getDocumentState(doc);
    if (doc.hidden || documentState.windowInactive) return;
    FigTooltip.#listenForRootEvents(documentState, anchor.getRootNode());
    const openSelect =
      anchor?.matches?.("fig-select[open]") ||
      anchor?.querySelector?.("fig-select[open]");
    if (openSelect) return;
    const delay = options.delay ?? 500;
    const warm =
      Date.now() - documentState.lastShownAt < FigTooltip.#warmupWindow;
    const effectiveDelay = warm ? 0 : delay;

    const watchAncestors = () => {
      observer.disconnect();
      for (let node = anchor.parentNode; node; node = node.parentNode ?? node.host) {
        observer.observe(node, { childList: true });
      }
    };
    const observer = new MutationObserver(() => {
      if (!anchor.isConnected || anchor.ownerDocument !== doc) {
        FigTooltip.hide(anchor);
      } else {
        watchAncestors();
      }
    });
    watchAncestors();
    const state = { timeout: null, popup: null, observer, documentState };
    FigTooltip.#programmatic.set(anchor, state);
    documentState.programmatic.add(anchor);

    state.timeout = setTimeout(async () => {
      await figBuiltInPolyfillReady;
      await doc.defaultView?.customElements.whenDefined("fig-popup");
      if (FigTooltip.#programmatic.get(anchor) !== state) return;
      if (!anchor.isConnected || anchor.ownerDocument !== doc || doc.hidden || documentState.windowInactive) {
        FigTooltip.hide(anchor);
        return;
      }
      const supportsPopover =
        typeof HTMLElement !== "undefined" &&
        "popover" in HTMLElement.prototype;

      const popup = doc.createElement("dialog", { is: "fig-popup" });
      popup.setAttribute("is", "fig-popup");
      popup.setAttribute("variant", "tooltip");
      popup.setAttribute("data-tooltip-managed", "");
      popup.setAttribute("role", "tooltip");
      popup.setAttribute("closedby", "none");
      if (supportsPopover) popup.setAttribute("popover", "manual");
      const content = doc.createElement("span");
      content.innerText = text;
      popup.append(content);

      if (supportsPopover) {
        (figGetOverlayRoot(doc) ?? doc.body).append(popup);
      } else {
        const parentDialog = anchor.closest?.("dialog");
        if (parentDialog && parentDialog.open) {
          parentDialog.append(popup);
        } else {
          (figGetOverlayRoot(doc) ?? doc.body).append(popup);
        }
      }

      popup.anchor = anchor;
      popup.addEventListener("fig-popup-lifecycle", (event) => {
        if (event.detail?.state === "closed" && FigTooltip.#programmatic.get(anchor) === state) {
          FigTooltip.hide(anchor);
        }
      });
      state.popup = popup;
      popup.open = true;

      documentState.lastShownAt = Date.now();
    }, effectiveDelay);
  }

  static hide(anchor) {
    const state = FigTooltip.#programmatic.get(anchor);
    if (!state) return;
    clearTimeout(state.timeout);
    state.observer.disconnect();
    FigTooltip.#programmatic.delete(anchor);
    state.documentState.programmatic.delete(anchor);
    if (state.popup) {
      state.popup.remove();
      state.documentState.lastHiddenAt = Date.now();
    }
  }
}

figDefineElement("fig-tooltip", FigTooltip);

export { FigTooltip };
