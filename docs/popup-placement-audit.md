# Popup placement audit

Tested all 100 [popup examples](http://localhost:6601/popups) at 1440 × 900 in Chromium, Firefox and WebKit, plus Chromium at 960 × 680. Each run sampled 13 states including wheel scrolling, horizontal and vertical pans, clipping, 25%, 50%, 200% and 400% zoom, and a return to 100%. Chromium screenshots cover six states per example. The wheel step used programmatic scrolling when the popup covered the available canvas.

Across 5,200 settled states the dialogs and first children retained their identity. No page errors or viewport margin violations. All 1,681 visible beaks pointed within the trigger span to within 1 CSS px. Rounded corners sometimes shift the tip away from the trigger center. After extending the fix to plain panels, all six affected examples passed another 312 checks across the four configurations.

## Timing and flashing

A separate headless Chromium run at 1280 × 800 sampled 1,500 frame intervals during pans without screenshot capture. Median interval was 8.3 ms, p95 8.8 ms and maximum 9.4 ms. The 478 JavaScript positioning calls took 0.3 ms median, 0.6 ms p95 and 1.1 ms maximum. All 100 examples recovered their original positions on the first sampled frame after returning. These are local measurements.

The first Chromium screencast caught five one-frame gaps in tooltip examples 039, 040, 043, 049 and 071. A repeat sweep caught the same problem in [090 Escape only](http://localhost:6601/popups#interaction-escape-only), a plain panel. Native anchoring could move the panel entirely offscreen before the viewport observer requested a correction.

When the scroller fully clips the trigger, the popup now switches to viewport-constrained pixel coordinates. Native tracking resumes when the trigger returns and the panel fits. In the five-step upward pan the trigger reached y = −31.5 px while all six panels stayed at y = 8 px. The final Chromium sweep recorded **zero missing panel outlines in 3,117 captured frames** across all 100 examples. The dialogs stayed open with their original content. Regression tests sample each animation frame of the pan and check that native tracking returns.

## Fixed and verified

- Tooltips follow the same beak visibility rules as popovers. A centered popover hides its beak when it covers its trigger. Tooltips default to top center for unsupported center placement. Persistent tooltips honor `pointer="false"` when their trigger scrolls back into view.

- [032 Bottom center](http://localhost:6601/popups#popovers-bottom-center) kept its beak at the rounded corner after the anchor moved past it. The beak now stays visible while its tip can still point at any part of the anchor. It hides when the tip misses or a scroller fully clips the anchor, then returns on the way back. The popup stays open.

- [025 Top left](http://localhost:6601/popups#popovers-top-left) and [031 Bottom left](http://localhost:6601/popups#popovers-bottom-left) drifted during horizontal pans. On a 1280 px viewport, Chromium reported x=872 for the clamped 400 px popup but painted it at x=1158. Keeping the trigger name registered while suspending the popup’s anchor reference during pixel positioning removed the stale scroll translation. On returning to CSS positioning, computing the beak from the resolved coordinates also prevented a stale pointer offset. A Chromium screenshot test checks painted pixels at multiple stops. During continuous wheel input the pointer can still lag by one scroll step while clamped.

- [081 Flush alignment](http://localhost:6601/popups#anchors-flush-alignment) could lose native tracking after a pan forced viewport clamping. Chromium returned a stale rectangle before paint when CSS anchoring resumed. The popup now retains its verified support result until close or retargeting. In the diagonal wheel reproduction, visible drift dropped from 52 of 142 measurable frames to 0 of 90. A separate horizontal sweep still showed a single transitional frame on leaving the right clamp. Continued panning stayed aligned.

- [011 Top left](http://localhost:6601/popups#placement-top-left) and [013 Top right](http://localhost:6601/popups#placement-top-right) specified `offset="8 8"`. That correctly inset the matching edge 8 px. All 12 corner examples now omit the attribute. Their edges align with the anchor and the vertical gap measures 8 px across all three desktop engines before and after scrolling. Narrow tooltips aim within the anchor to keep the edge flush.
- Explicit `offset="8 8"` still insets the edge. Explicit `offset="0 0"` removes the gap. Menus keep their zero gap. At 960 px wide the 400 px examples 017 and 031 shift 13 px to respect the 8 px viewport margin, then align flush when space returns.


- [097 Resize with beak](http://localhost:6601/popups#interaction-resize-with-beak) and 007, 008, 074, 083, 085 and 087 clipped their pointers when the dialog contained fig-content directly. The content now handles scrolling and rounded corners. In 097 the left beak stayed centered at 28, 88, 46 and 28 px on collapse, expansion, constrained scrolling and reset in all three engines.
- Short popovers and tooltips (010, 042, 049, 051, 071 and 083) rejected valid lateral placements. Capping the corner inset at half the edge length lets the pointer fit.
- Chromium shrank auto-sized panels near the right edge. After 400% zoom, 002, 009 and 078 returned 8–24 px too high on the narrow canvas. Using intrinsic width restored all 100 starting rectangles within 1 px at both Chromium widths.
- [098 Nested popup](http://localhost:6601/popups#interaction-nested-popup) passed real pointer and keyboard checks in Chromium, Firefox and WebKit. Clicking inside the parent closes only the child. Clicking outside both closes both. Each Escape dismisses one level and restores focus to that level’s opener.

## Playground issues

### P2 · Top edge example does not exercise a flip

[085 Top edge](http://localhost:6601/popups#anchors-top-edge) says it will flip below. At 1440 × 900 the anchor starts at y=123.5. A 40 px popup plus a 12 px gap leaves y=71.5, safely above the 48 px minimum. Scrolling the anchor up 32 px produces the intended flip. Adjust the fixture margin or starting position in `playground/src/data/popupCases.ts`. The placement engine is respecting the viewport.

### P2 · Narrow layout loses the bottom-edge starting position

[087 Bottom edge](http://localhost:6601/popups#anchors-bottom-edge) at 960 × 680. Switch from 086 to 087. The stats row wraps and the canvas shrinks to 499 px high. The anchor recenters and the popup appears below it despite the example promising a flip above. The latest sweep returned to the same position, but the starting position still missed the bottom edge. The gap stays correct. Reserve stable stats space or defer initial placement until the layout settles in `playground/src/PopupsApp.tsx` and `PopupsApp.css`.

### P2 · Position pad intercepts the anchor

[088 Bottom right](http://localhost:6601/popups#anchors-bottom-right). Try to drag from the middle of the anchor. Hit testing returns the pad's “Move anchor to bottom” button. Move the pad outside the test surface or reserve space for it. The popup itself respects its 24 px margin.

## Behavior to decide

- When neither vertical side fits, 059, 063 and 064 overlap the trigger at desktop size. At 960 × 680, 003, 056 and 061 do too. Decide whether to cap height and scroll internally, or keep these as stress cases.
- In [012 Top center](http://localhost:6601/popups#placement-top-center), scroll the anchor up 440 px. The clipped trigger disappears behind the toolbar while the popup remains visible. Decide whether to hide it when its anchor leaves the scroll container.

## Other checks

All 100 returned to their starting rectangles within 1 px in all three desktop engines. No page errors or settled viewport margin violations. Chromium and WebKit started 93 cases with CSS anchors, six with JavaScript and one centered in the viewport. Firefox used the JavaScript path for all 99 anchored cases. In Chromium, expanding 094–097, scrolling the nested popup in 098 and scrolling content inside 099 preserved the intended alignment. The child in 098 kept an 8 px horizontal gap and zero vertical center error.
