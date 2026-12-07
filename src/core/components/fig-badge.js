/*
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/
import { HTMLElement, figDefineElement } from "../runtime/index.js";

/**
 * A non-interactive inline text badge.
 * @attr {string} variant - "default", "brand", "inverse", "success", "warning", "danger", or "inactive"
 * @attr {boolean} outline - Uses an inset outline on a transparent background
 */
class FigBadge extends HTMLElement {}
figDefineElement("fig-badge", FigBadge);

export { FigBadge };
