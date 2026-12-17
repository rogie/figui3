/*!
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/

/**
 * Canonical FigUI icon registry.
 *
 * `component` preserves the fig-icon mapping:
 * - a number uses one token for every component size
 * - an object maps the component's medium/small sizes independently
 * - omission keeps the asset available only as a CSS custom property
 */
export const FIG_ICON_MANIFEST = Object.freeze([
  { name: "add", sizes: [24], component: 24 },
  {
    name: "adjust",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "angle", sizes: [24], component: 24 },
  { name: "animated", sizes: [16], component: 16 },
  { name: "arrow", sizes: [16], component: 16 },
  {
    name: "arrow-left",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "audio", sizes: [24], component: 24 },
  { name: "audio-layer", sizes: [16], component: 16 },
  { name: "autolayout-absolute-position", sizes: [16], component: 16 },
  { name: "autolayout-grid", sizes: [16], component: 16 },
  { name: "autolayout-horizontal-bottom", sizes: [16], component: 16 },
  { name: "autolayout-horizontal-center", sizes: [16], component: 16 },
  { name: "autolayout-horizontal-top", sizes: [16], component: 16 },
  { name: "autolayout-vertical-center", sizes: [16], component: 16 },
  { name: "autolayout-vertical-left", sizes: [16], component: 16 },
  { name: "autolayout-vertical-right", sizes: [16], component: 16 },
  { name: "autolayout-vertical-wrap-bottom", sizes: [16], component: 16 },
  { name: "autolayout-vertical-wrap-center", sizes: [16], component: 16 },
  { name: "autolayout-vertical-wrap-top", sizes: [16], component: 16 },
  { name: "autolayout-wrap-center", sizes: [16], component: 16 },
  { name: "autolayout-wrap-left", sizes: [16], component: 16 },
  { name: "autolayout-wrap-right", sizes: [16], component: 16 },
  { name: "back", sizes: [24], component: 24 },
  { name: "boolean-exclude", sizes: [16], component: 16 },
  { name: "boolean-intersect", sizes: [16], component: 16 },
  { name: "boolean-subtract", sizes: [16], component: 16 },
  { name: "boolean-union", sizes: [16], component: 16 },
  { name: "brush", sizes: [16], component: 16 },
  {
    name: "checkmark",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  {
    name: "chevron",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  {
    name: "close",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "code-component", sizes: [16], component: 16 },
  { name: "code-instance", sizes: [16], component: 16 },
  { name: "code-layer", sizes: [16], component: 16 },
  { name: "component", sizes: [16], component: 16 },
  { name: "component-set", sizes: [16], component: 16 },
  { name: "connector-noodle", sizes: [16], component: 16 },
  {
    name: "copy",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "detach", sizes: [16, 24] },
  { name: "download", sizes: [24], component: 24 },
  { name: "drag-handle", sizes: [16], component: 16 },
  {
    name: "edit",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "ellipse", sizes: [16], component: 16 },
  { name: "embed", sizes: [16], component: 16 },
  { name: "eyedropper", sizes: [24], component: 24 },
  { name: "flatten", sizes: [16], component: 16 },
  { name: "forward", sizes: [24], component: 24 },
  { name: "frame", sizes: [16], component: 16 },
  {
    name: "globe",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "group", sizes: [16], component: 16 },
  {
    name: "hidden",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  {
    name: "image",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "instance", sizes: [16], component: 16 },
  { name: "line", sizes: [16], component: 16 },
  { name: "line-elbow", sizes: [16], component: 16 },
  { name: "locked", sizes: [16], component: 16 },
  { name: "locked-child", sizes: [16], component: 16 },
  { name: "locked-layer-child", sizes: [16], component: 16 },
  { name: "make-layer", sizes: [16], component: 16 },
  { name: "mask", sizes: [16], component: 16 },
  { name: "minus", sizes: [24], component: 24 },
  { name: "missing-image", sizes: [16], component: 16 },
  { name: "moon", sizes: [24], component: 24 },
  {
    name: "more",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "other", sizes: [16], component: 16 },
  { name: "pause", sizes: [24], component: 24 },
  { name: "pen", sizes: [16], component: 16 },
  { name: "play", sizes: [24], component: 24 },
  { name: "polygon", sizes: [16], component: 16 },
  { name: "rectangle", sizes: [16], component: 16 },
  {
    name: "reset",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "rich-text", sizes: [16], component: 16 },
  { name: "rotate", sizes: [24], component: 24 },
  { name: "rotate3d", sizes: [24], component: 24 },
  { name: "search", sizes: [24], component: 24 },
  { name: "section", sizes: [16], component: 16 },
  {
    name: "send",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  {
    name: "settings",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "shape-text", sizes: [16], component: 16 },
  { name: "shapes", sizes: [16], component: 16 },
  { name: "slice", sizes: [16], component: 16 },
  { name: "slide", sizes: [16], component: 16 },
  { name: "slot", sizes: [16], component: 16 },
  {
    name: "sound",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  {
    name: "sound-off",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "spinner", sizes: [16, 24] },
  { name: "star", sizes: [16], component: 16 },
  { name: "steppers", sizes: [24], component: 24 },
  { name: "sticky", sizes: [16], component: 16 },
  { name: "sun", sizes: [24], component: 24 },
  { name: "swap", sizes: [24], component: 24 },
  { name: "table", sizes: [16], component: 16 },
  { name: "text", sizes: [16], component: 16 },
  {
    name: "trash",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "unlocked", sizes: [16], component: 16 },
  { name: "upload", sizes: [24], component: 24 },
  { name: "variable", sizes: [14, 16] },
  { name: "variant", sizes: [16], component: 16 },
  { name: "vector", sizes: [16], component: 16 },
  {
    name: "video",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  {
    name: "visible",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  {
    name: "warning",
    sizes: [16, 24],
    component: { medium: 24, small: 16 },
  },
  { name: "widget", sizes: [16], component: 16 },
]);

const tokenName = (size, name) => `--icon-${size}-${name}`;

export const FIG_ICON_TOKENS = Object.freeze(
  Object.fromEntries(
    FIG_ICON_MANIFEST.filter((icon) => icon.component).map((icon) => {
      if (typeof icon.component === "number") {
        return [icon.name, tokenName(icon.component, icon.name)];
      }
      return [
        icon.name,
        Object.freeze({
          medium: tokenName(icon.component.medium, icon.name),
          small: tokenName(icon.component.small, icon.name),
        }),
      ];
    }),
  ),
);

export const FIG_ICON_SET_16 = Object.freeze(
  FIG_ICON_MANIFEST.filter(
    (icon) => icon.component && icon.sizes.includes(16),
  ).map((icon) => icon.name),
);

export const FIG_ICON_SET_24 = Object.freeze(
  FIG_ICON_MANIFEST.filter(
    (icon) => icon.component && icon.sizes.includes(24),
  ).map((icon) => icon.name),
);
