/*
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/
import "./fig-button.js";
import "./fig-icon.js";
import "./fig-input-text.js";
import "./fig-tooltip.js";
import { figBooleanAttribute, figCreateElement } from "../../shared/dom.js";
import {
  figDefineCustomElement,
  figWarnInvariant,
} from "../../shared/invariants.js";
import { CustomEvent, HTMLElement } from "../../shared/platform.js";

const actionSelector = [
  '[slot="trailing"]',
  ".fig-layer-actions",
  "button",
  "fig-button",
  "fig-input-text",
  "a[href]",
  "input",
  "select",
  "textarea",
  "summary",
  "label[for]",
  "[contenteditable]",
  "[tabindex]",
  '[role="button"]',
  '[role="link"]',
  '[role="switch"]',
].join(",");

export function isLayerAction(path, layer) {
  return path
    .slice(0, path.indexOf(layer))
    .some((node) => node.matches?.(actionSelector));
}

class FigLayer extends HTMLElement {
  static get observedAttributes() {
    return [
      "label",
      "renamable",
      "selected",
      "open",
      "visible",
      "locked",
      "disabled",
      "actions",
    ];
  }

  #target = figCreateElement("div", { part: "target" });
  #rowSlot;
  #defaultRow;
  #nameElement;
  #edit;
  #group = figCreateElement("div", { role: "group", part: "children" }, [
    figCreateElement("slot"),
  ]);
  #chevron;
  #toggles;
  #observer = new MutationObserver(() => this.#syncRow());
  #savedTabIndex = null;
  #generatedName = null;
  #generatedDescription = null;
  #connectFrame = 0;

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).append(this.#target, this.#group);
    this.addEventListener("click", this.#onClick);
    this.addEventListener("dblclick", this.#onDoubleClick);
    this.addEventListener("keydown", this.#onKeyDown);
  }

  connectedCallback() {
    if (!this.hasAttribute("role")) this.setAttribute("role", "treeitem");
    this.#syncRow();
    if (!this.hasAttribute("label") && this.#defaultRow?.isConnected) {
      this.#connectFrame = requestAnimationFrame(() => {
        if (!this.hasAttribute("label") && this.#defaultRow?.isConnected) {
          figWarnInvariant(
            "fig-layer-row",
            "fig-layer requires a direct .fig-layer-row child or a label attribute.",
          );
        }
      });
    }
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.#connectFrame);
    this.#observer.disconnect();
    this.#finishRename(false);
  }

  #syncRow() {
    // Keep authored rows in light DOM so existing styling and listeners survive.
    this.#observer.disconnect();
    const row = this.querySelector(":scope > .fig-layer-row");
    this.#syncActions(row);
    if (row) {
      this.#rowSlot ??= figCreateElement("slot", { name: "row" });
      if (this.#target.firstChild !== this.#rowSlot)
        this.#target.replaceChildren(this.#rowSlot);
      if (row.slot !== "row") row.slot = "row";
      this.#chevron = row.querySelector(".fig-layer-chevron");
      if (!this.#chevron) {
        this.#chevron = figCreateElement("span", {
          className: "fig-layer-chevron",
        });
        row.prepend(this.#chevron);
      }
      this.#observer.observe(row, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    } else {
      this.#defaultRow ??= figCreateElement("div", { part: "row" }, [
        figCreateElement("span", { part: "chevron" }),
        figCreateElement("slot", { name: "leading" }),
        figCreateElement("label", { part: "label" }),
        figCreateElement("slot", { name: "rename" }),
        figCreateElement("slot", { name: "trailing", part: "actions" }),
        figCreateElement("slot", { name: "toggles" }),
      ]);
      if (this.#target.firstChild !== this.#defaultRow)
        this.#target.replaceChildren(this.#defaultRow);
      this.#chevron = this.#defaultRow.firstElementChild;
      this.#defaultRow.querySelector("label").textContent = this.label;
    }
    this.#observer.observe(this, { childList: true });
    this.#nameElement = row
      ? row.querySelector("label, .fig-layer-name")
      : this.#defaultRow.querySelector("label");
    this.#nameElement?.classList.add("fig-overflow-fade", "fig-overflow-fade-right");
    const name = this.#nameElement?.textContent ?? row?.textContent ?? this.label;
    if (
      this.#edit &&
      (this.#edit.name !== this.#nameElement ||
        this.#edit.previousLabel !== name.trim() ||
        !this.#edit.editor.isConnected)
    ) {
      this.#finishRename(false);
    }
    if (
      !this.hasAttribute("aria-label") ||
      this.getAttribute("aria-label") === this.#generatedName
    ) {
      this.#generatedName = name.trim();
      this.setAttribute("aria-label", this.#generatedName);
    }
    this.#syncState();
  }

  #syncActions(row) {
    const custom = row
      ? row.querySelector(".fig-layer-actions")
      : this.querySelector(':scope > [slot="trailing"]');
    if (!this.actions || custom) {
      this.#toggles?.remove();
      this.#toggles = null;
      return;
    }
    if (!this.#toggles) {
      const toggle = (name, label) => {
        const button = figCreateElement(
          "fig-button",
          {
            type: "toggle",
            icon: true,
            variant: "ghost",
            "data-action": name,
            "aria-label": label,
          },
          figCreateElement("fig-icon", { size: "small" }),
        );
        return figCreateElement("fig-tooltip", { text: label }, button);
      };
      this.#toggles = figCreateElement(
        "span",
        {
          slot: "toggles",
          "data-generated": "layer-actions",
        },
        [
          toggle("locked", "Toggle layer locking"),
          toggle("visible", "Toggle layer visibility"),
        ],
      );
      // FigButton handles pointer and keyboard activation before the click bubbles.
      this.#toggles.addEventListener("click", (event) => {
        event.stopPropagation();
        const button = event.target.closest("fig-button");
        if (!button || this.disabled) return;
        if (button.dataset.action === "locked") this.locked = button.selected;
        else this.visible = button.selected;
      });
    }
    const parent = row ?? this;
    if (this.#toggles.parentNode !== parent) parent.append(this.#toggles);
  }

  #syncIndicators() {
    const inherited =
      !this.locked && this.parentElement?.closest('fig-layer[locked]:not([locked="false"])');
    const lock = this.#toggles?.querySelector('[data-action="locked"]');
    lock?.firstElementChild.setAttribute(
      "name",
      inherited ? "locked-child" : this.locked ? "locked" : "unlocked",
    );
    if (
      !this.hasAttribute("aria-description") ||
      this.getAttribute("aria-description") === this.#generatedDescription
    ) {
      this.#generatedDescription = [
        inherited ? "Locked by parent" : this.locked && "Locked",
        !this.visible && "Hidden",
      ]
        .filter(Boolean)
        .join(", ");
      if (this.#generatedDescription)
        this.setAttribute("aria-description", this.#generatedDescription);
      else this.removeAttribute("aria-description");
    }
  }

  #syncState() {
    if (this.disabled || !this.renamable) this.#finishRename(false);
    const branch = !!this.querySelector(":scope > fig-layer");
    this.#group.hidden = !branch || !this.open;
    this.#target.inert = this.disabled;
    if (this.#toggles) {
      const [lock, visibility] = this.#toggles.querySelectorAll("fig-button");
      lock.toggleAttribute("selected", this.locked);
      visibility.toggleAttribute("selected", this.visible);
      visibility.firstElementChild.setAttribute(
        "name",
        this.visible ? "visible" : "hidden",
      );
      lock.disabled = visibility.disabled = this.disabled;
    }
    if (this.disabled) {
      this.#savedTabIndex ??= this.getAttribute("tabindex") ?? "0";
      this.tabIndex = -1;
    } else if (this.#savedTabIndex !== null || !this.hasAttribute("tabindex")) {
      this.setAttribute("tabindex", this.#savedTabIndex ?? "0");
      this.#savedTabIndex = null;
    }
    this.setAttribute("aria-disabled", String(this.disabled));
    this.setAttribute("aria-selected", String(this.selected));
    this.#syncIndicators();
    const chevron = this.#chevron;
    chevron.tabIndex = -1;
    if (branch) {
      this.setAttribute("aria-expanded", String(this.open));
      chevron.setAttribute("role", "button");
      chevron.setAttribute(
        "aria-label",
        this.open ? "Collapse layer" : "Expand layer",
      );
      chevron.setAttribute("aria-expanded", String(this.open));
      chevron.setAttribute("aria-disabled", String(this.disabled));
    } else {
      this.removeAttribute("aria-expanded");
      for (const attr of [
        "role",
        "aria-label",
        "aria-expanded",
        "aria-disabled",
      ]) {
        chevron.removeAttribute(attr);
      }
    }
  }

  #onClick = (event) => {
    if (this.disabled || event.defaultPrevented) return;
    const path = event.composedPath();
    if (path.find((node) => node instanceof FigLayer) !== this) return;
    if (path.includes(this.#chevron)) {
      event.stopPropagation();
      this.focus({ preventScroll: true });
      if (this.hasAttribute("aria-expanded")) this.open = !this.open;
      return;
    }
    if (path[0] !== this && !path.includes(this.#target)) return;
    if (isLayerAction(path, this)) return;
    this.focus({ preventScroll: true });
    this.#activate();
  };

  #onDoubleClick = (event) => {
    const path = event.composedPath();
    if (event.defaultPrevented || !path.includes(this.#nameElement) || isLayerAction(path, this)) return;
    this.#startRename();
  };

  #startRename() {
    const name = this.#nameElement;
    if (this.disabled || !this.renamable || this.#edit || !name) return;
    // Rich content and interactive labels belong to the author.
    if (name.hidden || name.matches(actionSelector) || name.childElementCount) return;
    const previousLabel = name.textContent.trim();
    const editor = figCreateElement("fig-input-text", {
      slot: "rename",
      full: true,
      value: previousLabel,
      "aria-label": "Layer name",
    });
    this.#edit = { name, editor, previousLabel };
    // Keep draft events separate from the layer's committed change.
    editor.addEventListener("input", (event) => event.stopPropagation());
    editor.addEventListener("change", (event) => event.stopPropagation());
    editor.addEventListener("keydown", (event) => {
      if (event.isComposing || !["Enter", "Escape"].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      this.#finishRename(event.key === "Enter", true);
    });
    name.hidden = true;
    // Keep the editor in light DOM so both row layouts use standard input styles.
    if (this.contains(name)) name.after(editor);
    else this.append(editor);
    const { input } = editor;
    input.autocomplete = "off";
    input.addEventListener("blur", () => this.#finishRename(true));
    input.focus({ preventScroll: true });
    input.select();
  }

  #finishRename(commit, restoreFocus = false) {
    if (!this.#edit) return;
    const { name, editor, previousLabel } = this.#edit;
    this.#edit = null;
    const label = editor.value.trim();
    const changed =
      commit && editor.isConnected && name.isConnected &&
      label && label !== previousLabel && name.textContent.trim() === previousLabel;
    editor.remove();
    name.hidden = false;
    if (restoreFocus) this.focus({ preventScroll: true });
    if (!changed) return;
    // Preserve the authored row, including its icon, actions and listeners.
    if (this.contains(name)) name.textContent = label;
    this.label = label;
    this.dispatchEvent(
      new CustomEvent("change", {
        bubbles: true,
        detail: { value: this.value, selected: this.selected, label, previousLabel },
      }),
    );
  }

  #onKeyDown = (event) => {
    if (
      this.disabled ||
      event.defaultPrevented ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey
    )
      return;
    const [origin] = event.composedPath();
    if (origin === this.#chevron && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) this.#chevron.click();
      return;
    }
    if (origin !== this) return;
    switch (event.key) {
      case "F2":
        if (!this.renamable) return;
        event.preventDefault();
        if (!event.repeat) this.#startRename();
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (!event.repeat) this.#activate();
        break;
      case "ArrowRight":
        if (!this.hasAttribute("aria-expanded")) return;
        event.preventDefault();
        if (!this.open) this.open = true;
        else
          this.querySelector(
            ':scope > fig-layer:not([aria-disabled="true"])',
          )?.focus();
        break;
      case "ArrowLeft":
        event.preventDefault();
        if (this.open && this.hasAttribute("aria-expanded")) this.open = false;
        else if (
          this.parentElement instanceof FigLayer &&
          !this.parentElement.disabled
        )
          this.parentElement.focus();
        break;
    }
  };

  #rootLayer() {
    let root = this;
    while (root.parentElement instanceof FigLayer) root = root.parentElement;
    return root;
  }

  #activate() {
    const allowed = this.dispatchEvent(
      new CustomEvent("activate", {
        bubbles: true,
        cancelable: true,
        detail: { value: this.value },
      }),
    );
    if (
      !allowed ||
      !this.autoSelect ||
      this.selected ||
      !this.isConnected ||
      this.disabled
    )
      return;
    // A nested layer belongs to its outermost layer. Separate roots stay independent.
    const root = this.#rootLayer();
    if (root.selected && root.autoSelect) root.selected = false;
    for (const layer of root.querySelectorAll("fig-layer[selected]")) {
      if (layer.selected && layer.autoSelect && layer.#rootLayer() === root)
        layer.selected = false;
    }
    this.selected = true;
    this.dispatchEvent(
      new CustomEvent("change", {
        bubbles: true,
        detail: { selected: true, value: this.value },
      }),
    );
  }

  get label() {
    return this.getAttribute("label") ?? "";
  }
  set label(value) {
    this.setAttribute("label", value ?? "");
  }
  get renamable() {
    return this.getAttribute("renamable") !== "false";
  }
  set renamable(value) {
    this.setAttribute("renamable", String(value));
  }
  get acceptChildren() {
    return this.getAttribute("accept-children") !== "false";
  }
  set acceptChildren(value) {
    this.setAttribute("accept-children", String(value));
  }
  get value() {
    return this.getAttribute("value") ?? "";
  }
  set value(value) {
    this.setAttribute("value", value ?? "");
  }
  get variant() {
    return this.getAttribute("variant") === "component" ? "component" : "default";
  }
  set variant(value) {
    if (value === "component") this.setAttribute("variant", value);
    else this.removeAttribute("variant");
  }
  get autoSelect() {
    return (
      this.closest("fig-layer[auto-select]")?.getAttribute("auto-select") !==
      "false"
    );
  }
  set autoSelect(value) {
    this.setAttribute("auto-select", String(value));
  }
  get selected() {
    return figBooleanAttribute(this, "selected");
  }
  set selected(value) {
    this.#setFlag("selected", value);
  }
  get locked() {
    return figBooleanAttribute(this, "locked");
  }
  set locked(value) {
    this.#setFlag("locked", value);
  }
  get actions() {
    return this.getAttribute("actions") !== "false";
  }
  set actions(value) {
    this.setAttribute("actions", String(value));
  }
  get disabled() {
    return figBooleanAttribute(this, "disabled");
  }
  set disabled(value) {
    this.#setFlag("disabled", value);
  }
  get open() {
    return figBooleanAttribute(this, "open");
  }
  set open(value) {
    this.setAttribute(
      "open",
      String(value != null && value !== false && value !== "false"),
    );
  }
  get visible() {
    return this.getAttribute("visible") !== "false";
  }
  set visible(value) {
    this.setAttribute("visible", String(value !== false && value !== "false"));
  }

  #setFlag(name, value) {
    if (value === false || value === "false" || value == null)
      this.removeAttribute(name);
    else this.setAttribute(name, "");
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    // During custom element upgrade attribute callbacks precede connectedCallback.
    if (this.isConnected && this.#chevron) {
      if (name === "open" && !this.open) {
        const focused = this.getRootNode().activeElement;
        if (
          focused &&
          this.contains(focused) &&
          focused.closest("fig-layer") !== this
        )
          this.focus();
      }
      if (name === "label" || name === "actions") this.#syncRow();
      else this.#syncState();
    }
    if (!["open", "visible", "locked"].includes(name)) return;
    const previous =
      oldValue !== "false" && (name === "visible" || oldValue !== null);
    if (previous === this[name]) return;
    if (name === "locked" && this.isConnected) {
      // Inheritance changes the indicator, never the descendant's own lock.
      for (const layer of this.querySelectorAll("fig-layer")) {
        if (layer instanceof FigLayer) layer.#syncIndicators();
      }
    }
    const type = {
      open: "openchange",
      visible: "visibilitychange",
      locked: "lockchange",
    }[name];
    this.dispatchEvent(
      new CustomEvent(type, { bubbles: true, detail: { [name]: this[name] } }),
    );
  }
}

figDefineCustomElement("fig-layer", FigLayer);

export { FigLayer };
