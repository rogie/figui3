/*
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/
import { CustomEvent, HTMLElement, figDefineElement } from "../runtime/index.js";
import { isLayerAction } from "./fig-layer.js";

const actions = '[data-generated="layer-actions"]';
const childLayers = (parent) => Array.from(parent.querySelectorAll(":scope > fig-layer"));

function rowAtPoint(layer, x, y) {
  const row = layer?.shadowRoot?.querySelector('[part="target"]')?.getBoundingClientRect();
  if (!row || x < row.left || x >= row.right || y < row.top || y >= row.bottom) return null;
  return row;
}

/** Coordinates row reordering and lock/visibility gestures within one tree. */
class FigLayerTree extends HTMLElement {
  #drag;
  #suppressClick;

  constructor() {
    super();
    this.addEventListener("pointerdown", this.#startDrag);
    // WebKit can start a native text drag on a repeated press, interrupting
    // pointer moves and release. Only cancel it for gestures the tree owns.
    this.addEventListener("dragstart", (event) => {
      if (this.#drag) event.preventDefault();
    });
    this.addEventListener("pointermove", this.#moveDrag);
    this.addEventListener("pointerup", this.#endDrag);
    this.addEventListener("pointercancel", this.#endDrag);
    this.addEventListener("lostpointercapture", this.#endDrag);
    this.addEventListener("scroll", () => {
      if (this.#drag?.previews) this.#updateDrop(this.#drag);
    });
    // The release click must not select a row or toggle a button after a drag.
    this.addEventListener("click", (event) => {
      if (!event.detail || !this.#suppressClick) return;
      this.#suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  connectedCallback() {
    if (!this.hasAttribute("role")) this.setAttribute("role", "tree");
  }

  disconnectedCallback() {
    this.#cancelDrag();
    this.#suppressClick = false;
  }

  #startDrag = (event) => {
    if (!event.isPrimary || event.button !== 0 || event.defaultPrevented) return;
    this.#cancelDrag();
    this.#suppressClick = false;
    const layer = event.target.closest("fig-layer");
    if (!layer || layer.disabled || layer.closest("fig-layer-tree") !== this) return;

    const button = event.target.closest(`${actions} > fig-tooltip > fig-button`);
    const action = button?.dataset.action;
    const path = event.composedPath();
    if (button) {
      if (button.disabled || (action !== "locked" && action !== "visible")) return;
    } else if (
      isLayerAction(path, layer) ||
      !layer.parentElement.matches("fig-layer, fig-layer-tree")
    ) {
      return;
    }

    // Capture on the original element to preserve label double-clicks and button clicks.
    const handle = button ?? path[0];
    handle.setPointerCapture(event.pointerId);
    this.#drag = {
      handle,
      layer,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      action,
      value: action && !layer[action],
      visited: action && new Set(),
    };
  };

  #moveDrag = (event) => {
    const drag = this.#drag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.layer.disabled || !drag.handle.hasPointerCapture(event.pointerId)) {
      this.#cancelDrag();
      return;
    }
    const { x, y } = drag;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (!this.#suppressClick) {
      if ((drag.action ? Math.abs(dy) : Math.hypot(dx, dy)) < 4) return;
      this.#suppressClick = true;
      if (!drag.action) {
        drag.previews = new Map();
        drag.layer.setAttribute("data-layer-dragging", "");
        this.ownerDocument.addEventListener("keydown", this.#onKeyDown, true);
        // A removed capture target sends lostpointercapture to the document.
        this.ownerDocument.addEventListener("lostpointercapture", this.#endDrag, true);
        this.ownerDocument.defaultView.addEventListener("blur", this.#cancelDrag);
      }
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (drag.action) {
      this.#sweep(drag, x, y, dx, dy);
    } else {
      this.#updateDrop(drag);
    }
  };

  #sweep({ action, value, visited }, x, y, dx, dy) {
    const root = this.getRootNode();
    // Sample between events so a quick sweep cannot skip a 24px row.
    const steps = Math.max(1, Math.ceil(Math.abs(dy) / 12));
    for (let i = visited.size ? 1 : 0; i <= steps; i++) {
      const t = i / steps;
      const hit = root.elementFromPoint(x + dx * t, y + dy * t);
      const layer = hit?.closest("fig-layer");
      if (!layer || visited.has(layer) || layer.disabled || layer.closest("fig-layer-tree") !== this)
        continue;
      const toggles = layer.querySelector(`:scope > ${actions}, :scope > .fig-layer-row > ${actions}`);
      if (!toggles?.getClientRects().length) continue;
      visited.add(layer);
      if (layer[action] !== value) layer[action] = value;
    }
  }

  #dropAt({ layer, x, y }, hit) {
    if (hit?.closest("fig-layer-tree") !== this) return null;
    if (hit === this) {
      // Empty space above or below the rows provides a way back to the root.
      const roots = childLayers(this);
      const first = roots[0];
      const last = roots.at(-1);
      if (first && y < first.getBoundingClientRect().top && first !== layer) {
        return { target: first, position: "before", parent: this, index: 0, before: first };
      }
      if (last && y >= last.getBoundingClientRect().bottom && last !== layer) {
        const index = roots.length - Number(layer.parentElement === this);
        return { target: last, position: "after", parent: this, index, before: null };
      }
      return null;
    }
    // A layer's hit area can include descendants and overflowing content.
    // Only its own row can supply a before/inside/after position.
    let target = hit.closest("fig-layer");
    let row = rowAtPoint(target, x, y);
    if (!row) {
      for (const element of this.getRootNode().elementsFromPoint(x, y)) {
        if (element === this) break;
        if (element.localName !== "fig-layer" || element === target) continue;
        row = rowAtPoint(element, x, y);
        if (row) {
          target = element;
          break;
        }
      }
    }
    if (!row || target.disabled || layer.contains(target) || target.closest("fig-layer-tree") !== this)
      return null;
    const fraction = (y - row.top) / row.height;
    const inside = target.acceptChildren && fraction >= 0.25 && fraction <= 0.75;
    let position = inside ? "inside" : fraction < 0.5 ? "before" : "after";
    // The gap under an expanded row is above its first child, not at the
    // bottom of the entire branch.
    if (position === "after" && target.open) {
      const first = target.querySelector(":scope > fig-layer");
      if (first) {
        target = first;
        position = "before";
      }
    }
    const parent = inside ? target : target.parentElement;
    if (parent !== this && (!parent.acceptChildren || parent.disabled)) return null;
    const siblings = childLayers(parent);
    const previousIndex = siblings.indexOf(layer);
    const index = inside ? 0 : siblings.indexOf(target) + Number(position === "after");
    const nextIndex = previousIndex !== -1 && previousIndex < index ? index - 1 : index;
    if (previousIndex === nextIndex) return null;
    return { target, position, parent, index: nextIndex, before: siblings[index] ?? null };
  }

  #restorePreviews(drag, shouldKeep) {
    let changed = false;
    for (const [branch, original] of drag.previews) {
      if (shouldKeep(branch)) continue;
      drag.previews.delete(branch);
      if (original === null) branch.removeAttribute("open");
      else branch.setAttribute("open", original);
      changed = true;
    }
    return changed;
  }

  #updateDrop(drag) {
    const root = this.getRootNode();
    let hit = root.elementFromPoint(drag.x, drag.y);
    // Closing a branch above the pointer would pull the next target out
    // from under it. Keep those previews until release or until we move up.
    const changed = this.#restorePreviews(drag, branch =>
      branch.contains(hit) || (this.contains(hit) && branch.getBoundingClientRect().bottom <= drag.y)
    );
    if (changed) hit = root.elementFromPoint(drag.x, drag.y);
    const drop = this.#dropAt(drag, hit);
    if (drag.drop?.target !== drop?.target || drag.drop?.position !== drop?.position) {
      clearTimeout(drag.expandTimer);
      drag.drop?.target.removeAttribute("data-layer-drop");
      drop?.target.setAttribute("data-layer-drop", drop.position);
      if (drop?.position === "inside" && !drop.target.open) {
        const branch = drop.target;
        drag.expandTimer = setTimeout(() => {
          if (this.#drag !== drag || branch.open) return;
          const current = this.#dropAt(drag, root.elementFromPoint(drag.x, drag.y));
          if (current?.target !== branch || current.position !== "inside") return;
          drag.previews.set(branch, branch.getAttribute("open"));
          branch.open = true;
          if (this.#drag === drag) this.#updateDrop(drag);
        }, 400);
      }
    }
    drag.drop = drop;
    if (drag.frame != null || this.scrollHeight <= this.clientHeight) return;
    // Use the latest pointer position once per frame. The scroll event
    // refreshes the target even when the pointer itself stays still.
    drag.frame = requestAnimationFrame(() => {
      drag.frame = null;
      const { left, right, top, bottom } = this.getBoundingClientRect();
      if (drag.x < left || drag.x > right || drag.y < top || drag.y > bottom) return;
      const edge = Math.min(drag.y - top, bottom - drag.y);
      if (edge >= 20) return;
      const speed = Math.ceil(6 * (1 - edge / 20));
      this.scrollTop += drag.y - top < bottom - drag.y ? -speed : speed;
    });
  }

  #onKeyDown = (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    this.#cancelDrag();
  };

  #cancelDrag = () => this.#finishDrag();

  #finishDrag(destination = null) {
    const drag = this.#drag;
    if (!drag) return;
    this.#drag = null;
    cancelAnimationFrame(drag.frame);
    clearTimeout(drag.expandTimer);
    this.ownerDocument.removeEventListener("keydown", this.#onKeyDown, true);
    this.ownerDocument.removeEventListener("lostpointercapture", this.#endDrag, true);
    this.ownerDocument.defaultView.removeEventListener("blur", this.#cancelDrag);
    drag.layer.removeAttribute("data-layer-dragging");
    drag.drop?.target.removeAttribute("data-layer-drop");
    if (drag.handle.hasPointerCapture(drag.pointerId)) {
      drag.handle.releasePointerCapture(drag.pointerId);
    }
    if (drag.previews) this.#restorePreviews(drag, branch => branch.contains(destination));
  }

  #endDrag = (event) => {
    if (this.#drag?.pointerId !== event.pointerId) return;
    if (event.type === "pointerup") this.#moveDrag(event);
    const drag = this.#drag;
    this.#finishDrag(event.type === "pointerup" ? drag?.drop?.parent : null);
    if (!drag?.drop || event.type !== "pointerup") return;
    const { layer, drop } = drag;
    const { parent, index, before, position } = drop;
    const previousParent = layer.parentElement;
    const previousIndex = childLayers(previousParent).indexOf(layer);
    parent.insertBefore(layer, before);
    if (position === "inside" && !parent.open) parent.open = true;
    layer.focus({ preventScroll: true });
    this.dispatchEvent(new CustomEvent("reorder", {
      bubbles: true,
      detail: { layer, previousParent, previousIndex, parent, index },
    }));
  };
}
figDefineElement("fig-layer-tree", FigLayerTree);

export { FigLayerTree };
