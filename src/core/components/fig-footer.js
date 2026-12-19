/*
MIT License
Copyright (c) 2026 Rogie King
License: https://github.com/rogie/figui3/blob/main/LICENSE
*/
import {
  HTMLElement,
  figDefineElement,
} from "../runtime/index.js";

/**
 * fig-footer
 * @element fig-footer
 * @attr {string} border - Top divider: "full" (default), "inset" or "none".
 * @attr {boolean} borderless - Legacy alias for border="none" when border is omitted.
 * @attr {boolean} sticky - Pins the footer to the bottom of its scroll container
 */
class FigFooter extends HTMLElement {}
figDefineElement("fig-footer", FigFooter);

export { FigFooter };
