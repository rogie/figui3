/*
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/
import { figInvariantId } from "./invariants.js";

const support = new WeakMap();
const anchors = new WeakMap();

function matchesPosition(rect, left, top) {
  return Math.abs(rect.left - left) < 1 && Math.abs(rect.top - top) < 1;
}

// Some engines parse anchor() but ignore transforms or scroll offsets. Test
// the actual fixed-position layout once, without opening a focusable overlay.
export function supportsPopupAnchoring(doc) {
  if (support.has(doc)) return support.get(doc);
  const view = doc.defaultView;
  if (!doc.body) return false;
  if (
    !view?.IntersectionObserver ||
    !view.ResizeObserver ||
    !view.CSS?.supports("anchor-name", "--probe") ||
    !view.CSS.supports("position-anchor", "--probe") ||
    !view.CSS.supports("left", "calc(anchor(left) + 1px)")
  ) {
    support.set(doc, false);
    return false;
  }

  const name = `--${figInvariantId("fig-probe")}`;
  const scroller = doc.createElement("div");
  const target = doc.createElement("div");
  const follower = doc.createElement("div");
  scroller.style.cssText = `
    all: initial; position: fixed; inset: 0 auto auto 0; visibility: hidden;
    width: 32px; height: 32px; overflow: hidden;
  `;
  target.style.cssText = `
    all: initial; display: block; visibility: hidden; height: 100px;
    transform: translate(11px, 19px); anchor-name: ${name};
  `;
  follower.style.cssText = `
    all: initial; position: fixed; visibility: hidden; position-anchor: ${name};
    left: anchor(left); top: anchor(top);
  `;
  scroller.append(target);
  doc.body.append(scroller);
  try {
    scroller.scrollTop = 7;
    doc.body.append(follower);
    const works = matchesPosition(follower.getBoundingClientRect(), 11, 12);
    support.set(doc, works);
    return works;
  } finally {
    scroller.remove();
    follower.remove();
  }
}

// Keep author names usable and share one generated name across popups.
function acquireName(anchor) {
  let entry = anchors.get(anchor);
  if (!entry) {
    const name = `--${figInvariantId("fig-popup")}`;
    const existing = getComputedStyle(anchor).getPropertyValue("anchor-name");
    const value = existing && existing !== "none" ? `${existing}, ${name}` : name;
    const previous = anchor.style.getPropertyValue("anchor-name");
    const priority = anchor.style.getPropertyPriority("anchor-name");
    anchor.style.setProperty("anchor-name", value, priority);
    entry = { name, previous, priority, value, count: 0 };
    anchors.set(anchor, entry);
  }
  entry.count++;
  return entry.name;
}

function releaseName(anchor) {
  const entry = anchors.get(anchor);
  if (--entry.count) return;
  anchors.delete(anchor);
  if (anchor.style.getPropertyValue("anchor-name") === entry.value) {
    anchor.style.setProperty("anchor-name", entry.previous, entry.priority);
  }
}

// JS chooses the placement and beak. CSS owns both axes between layout
// changes, including scrolling inside nested containers.
export function attachPopupAnchor(popup, anchor, implicit) {
  const name = implicit ? "auto" : acquireName(anchor);
  const suspendedName = `--${figInvariantId("fig-popup-suspended")}`;
  const previous = popup.style.getPropertyValue("position-anchor");
  const priority = popup.style.getPropertyPriority("position-anchor");

  let size;
  let boundsObserver;
  let preferredObserver;
  function watchBounds(current, margins, onFit) {
    const rootMargin = margins.map(value => `${-value}px`).join(" ");
    if (current?.rootMargin === rootMargin) return current;
    current?.disconnect();
    const observer = new IntersectionObserver(([entry]) => {
      if ((entry.intersectionRatio === 1) !== onFit) return;
      // ResizeObserver already schedules a minimal shift for growing content.
      // A full reposition here would override that request in the same frame.
      const { width, height } = entry.boundingClientRect;
      if (popup.autoresize && (size.width !== width || size.height !== height)) return;
      popup.queueReposition();
    }, { rootMargin, threshold: 1 });
    observer.observe(popup);
    return { rootMargin, disconnect: () => observer.disconnect() };
  }

  function update(rect, coords, margins, preferred, verified) {
    popup.style.setProperty("position-anchor", name);
    popup.style.left = `calc(anchor(left) + ${coords.left - rect.left}px)`;
    popup.style.top = `calc(anchor(top) + ${coords.top - rect.top}px)`;

    // Validate the actual containing block and tree scope once per anchor.
    // When reattaching after clamping, Chromium can report the pre-scroll
    // rectangle until paint even though the anchor is working.
    size = popup.getBoundingClientRect();
    if (!verified && !matchesPosition(size, coords.left, coords.top)) return false;

    const { top, right, bottom, left } = margins;
    boundsObserver = watchBounds(boundsObserver, [top, right, bottom, left], false);

    // For a flipped popup, shift the observed viewport by the distance to
    // the preferred position. Reconsider it as soon as it would fit again.
    const dx = preferred.left - coords.left;
    const dy = preferred.top - coords.top;
    if (dx || dy) {
      preferredObserver = watchBounds(
        preferredObserver, [top - dy, right + dx, bottom + dy, left - dx], true,
      );
    } else {
      preferredObserver?.disconnect();
      preferredObserver = null;
    }
    return true;
  }

  function suspend() {
    // An unresolved name disables both explicit and implicit anchoring.
    // Switching to auto can retain a stale scroll translation in Chromium.
    popup.style.setProperty("position-anchor", suspendedName);
    boundsObserver?.disconnect();
    preferredObserver?.disconnect();
    boundsObserver = preferredObserver = null;
  }

  function detach() {
    suspend();
    if (!implicit) releaseName(anchor);
    popup.style.setProperty("position-anchor", previous, priority);
    popup.style.left = "";
    popup.style.top = "";
  }

  return {
    update,
    suspend,
    get active() {
      return Boolean(boundsObserver);
    },
    detach,
    resized(rect) {
      size = rect;
    },
  };
}
