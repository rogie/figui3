import { componentGroups } from "./componentGallery";
import { figui3Sections } from "./figui3Sections";
import { legacyPropsKitSections } from "./sections";

type Anchor = "selector" | "element" | "point" | "viewport" | "header";
type Options = { trigger?: string; anchor?: Anchor; hint?: string; start?: number };
const isCorner = (position: string) => /^(top|bottom) (left|right)$/.test(position);

function example(section: string, id: string) {
  const item = [...figui3Sections, ...legacyPropsKitSections]
    .find(s => s.id === section)?.examples.find(e => e.id === id);
  if (!item) throw new Error(`Missing popup example: ${section}/${id}`);
  return item.markup;
}

// Parse only local playground templates. Keep the original popup contents
// and replace the original trigger with the shared, movable test anchor.
function fixture(name: string, markup: string, options: Options = {}) {
  const template = document.createElement("template");
  template.innerHTML = markup;
  const popup = template.content.querySelector<HTMLDialogElement>('dialog[is="fig-popup"]');
  if (!popup) throw new Error(`Missing dialog for ${name}`);
  popup.id = "test-popup";
  popup.removeAttribute("open");
  popup.removeAttribute("onclose");
  popup.removeAttribute("data-playground-hide-field");
  popup.setAttribute("aria-label", name);
  const anchor = options.anchor ?? "selector";
  if (anchor === "selector" || anchor === "header") popup.setAttribute("anchor", "#test-anchor");
  else popup.removeAttribute("anchor");
  const position = popup.getAttribute("position") ?? "top center";
  const variant = popup.getAttribute("variant") ?? "default";
  return {
    name, ...options, anchor, markup: popup.outerHTML,
    position, variant,
    theme: popup.getAttribute("theme") ?? "default",
    offset: popup.getAttribute("offset") ?? (isCorner(position) ? "0 8" : variant === "tooltip" ? "8 8" : "0 0"),
    margin: popup.getAttribute("viewport-margin") ?? "8",
  };
}

const note = (text: string) => `<fig-content padding><span>${text}</span></fig-content>`;
const row = (text: string) => `<fig-menu-item subtle>${text}</fig-menu-item>`;
const actions = `<fig-menu position="bottom right">
  <fig-button fig-menu-trigger variant="ghost" icon aria-label="Version actions"><fig-icon name="more"></fig-icon></fig-button>
  <fig-menu-item value="restore">Restore this version</fig-menu-item>
  <fig-menu-item value="duplicate">Duplicate version</fig-menu-item>
  <fig-separator></fig-separator>
  <fig-menu-item value="delete">Delete version</fig-menu-item>
</fig-menu>`;
const versions = ["Version 6", "Version 5", "Version 4", "Version 3"];
const chooser = `<fig-header><h3>Choose style</h3></fig-header>
<fig-tab-content style="height:100%;min-height:0;overflow:hidden">
  <fig-content padding="none" style="height:100%;overflow:hidden">
    <fig-chooser layout="vertical" overflow="scrollbar" value="soft-light" style="height:100%">
      ${["Soft light", "Hard light", "Multiply", "Screen", "Overlay", "Darken", "Lighten", "Color dodge", "Color burn", "Difference", "Exclusion", "Luminosity"].map(label =>
        `<fig-choice value="${label.toLowerCase().replace(" ", "-")}">${label}</fig-choice>`).join("\n      ")}
    </fig-chooser>
  </fig-content>
</fig-tab-content>`;
const popup = (name: string, attrs: string, body = note(name), options?: Options) =>
  fixture(name, `<dialog is="fig-popup" ${attrs}>\n  ${body}\n</dialog>`, options);

const fields = example("popup", "fields");
const original = example("popup", "default");
const versionPanel = (control: string) =>
  `<fig-content padding><fig-stack direction="horizontal" gap="4">${control}${actions}</fig-stack></fig-content>`;

const examples = [
  fixture("Appearance", fields, { trigger: "Appearance", hint: "Collapse the group to resize the popup." }),
  fixture("Draggable anchor", original),
  fixture("Version history", example("menu", "popup-list"), { trigger: "Versions", hint: "Drag the header or open a row menu." }),
  fixture("All fields", example("dialog-all-fields", "default"), { trigger: "All fields" }),
  fixture("More options", componentGroups.Feedback.find(item => item.tag === "fig-popup")!.markup),
  // Earlier playground compositions. The version picker uses Core's dropdown.
  popup("Choose style", 'position="left" offset="8 8" style="width:240px;height:220px"', chooser),
  popup("Version picker", 'position="bottom left" offset="8 8" variant="popover" closedby="none"',
    versionPanel(`<fig-dropdown aria-label="Version">${versions.map(v => `<option>${v}</option>`).join("")}</fig-dropdown>`)),
  popup("Version actions", 'position="bottom left" offset="8 8" variant="popover" closedby="none"', versionPanel("<span>Version 6</span>")),
  fixture("Light anchor", original.replace('is="fig-popup"', 'is="fig-popup" theme="light"')),
  popup("Header popover", 'position="center right" variant="popover"', "<fig-header><h3>Popup</h3></fig-header>"),
];

const positions = [
  "top left", "top center", "top right", "center left", "center center", "center right",
  "bottom left", "bottom center", "bottom right", "top", "right", "bottom", "left", "center",
];
function placements(variant: "default" | "popover" | "tooltip") {
  return positions.map((position, index) => {
    const label = position[0].toUpperCase() + position.slice(1);
    const attrs = `position="${position}"` + (isCorner(position) ? "" : ' offset="8 8"');
    if (variant === "tooltip") {
      if (position === "center center") {
        return popup("Without pointer", 'position="top center" variant="tooltip" pointer="false"', "<span>Copy link</span>");
      }
      if (position === "center") {
        return popup("Near bottom edge", 'position="bottom center" variant="tooltip" viewport-margin="80 8"', "<span>Flip above the trigger</span>", { start: 7 });
      }
      const text = ["Copy", "Copy link to selection", "Copy a link to the selected layer in this frame."][index % 3];
      return popup(label, `${attrs} variant="tooltip"`, `<span>${text}</span>`);
    }
    const width = [160, 200, 240, 280, 320, 360, 400][index % 7];
    const items = ["Cut", "Copy", "Paste", "Duplicate", "Rename", "Move to page", "Group selection", "Flatten"];
    const rows = items.slice(0, 2 + (index % 7)).map(row).join("\n");
    // Compare an unconstrained beak here with direct fig-content in Version actions.
    return variant === "popover"
      ? popup(label, `${attrs} variant="popover" style="width:${width}px"`, `<div style="padding:8px 0">${rows}</div>`)
      : popup(label, `${attrs} style="width:${width}px"`, `<fig-content>${rows}</fig-content>`);
  });
}

const sizes = [
  [96, 32], [120, 48], [160, 96], [192, 320], [240, 180], [280, 280],
  [320, 480], [400, 120], [480, 360], [640, 72], [720, 540], [960, 720],
].map(([width, height], index) => {
  const size = `${width} × ${height}`;
  const body = height < 80 ? note(size) : `<fig-content padding="none">
    <img src="/images/attachments/gradient-0${1 + index % 8}.webp" alt="Gradient sample" style="display:block;width:100%;height:100%;object-fit:cover">
  </fig-content>`;
  return popup(size, `position="bottom center" offset="0 8" style="width:${width}px;height:${height}px;max-width:var(--dialog-max-width)"`, body);
});

const themes = [
  ...["light", "dark", "menu", "brand", "canvas"].map(theme =>
    popup(`${theme[0].toUpperCase() + theme.slice(1)} theme`, `theme="${theme}" position="bottom center" offset="0 8"`,
      theme === "menu" ? ["Copy", "Paste", "Duplicate"].map(row).join("") : note("Changes saved"))),
  popup("Canvas label", 'variant="tooltip" theme="canvas" pointer="false"', "<span>128 × 96</span>"),
  popup("Brand tooltip", 'variant="tooltip" theme="brand" position="center right"', "<span>Publish changes</span>"),
  popup("Long tooltip", 'variant="tooltip" theme="dark" position="bottom center"', `<span>LongLayerNameWithoutSpaces${"1234567890".repeat(8)}</span>`),
  popup("No pointer", 'variant="tooltip" pointer="false" position="top right"', "<span>Hide layers</span>"),
  popup("Rounded beak", 'variant="popover" style="--fig-popup-radius:20px;width:228px" offset="0 12"', note("Rounded corners and a centered pointer.")),
  popup("Manual top layer", 'popover="manual" title="Top layer" position="center left" offset="12 0"', note("This dialog uses showPopover().")),
  popup("Automatic top layer", 'popover="auto" position="bottom right" offset="0 12"', note("Click outside to dismiss.")),
];

const layout = [
  popup("No anchor", 'title="Viewport center" style="width:260px"', note("This popup stays centered as you scroll."), { anchor: "viewport" }),
  popup("Element reference", 'position="center right" offset="12 0"', note("Anchored by element reference."), { anchor: "element" }),
  popup("Virtual point", 'theme="menu" position="bottom left" offset="0 0"', ["Copy", "Paste", "Delete"].map(row).join(""), { anchor: "point", hint: "The virtual point follows the button’s bottom-left corner." }),
  popup("Separate opener", 'position="bottom left" popover="manual" title="Border settings" offset="0 8"', '<fig-content><fig-field><label>Width</label><fig-input-number value="2" units="px"></fig-input-number></fig-field></fig-content>', { anchor: "header", trigger: "Settings" }),
  popup("Flush alignment", 'position="bottom left" offset="0 0" viewport-margin="0"', note("No gap at either edge."), { start: 0 }),
  popup("Negative offset", 'position="bottom right" offset="-16 -8"', note("Overlaps the anchor by 8 px.")),
  popup("Relative units", 'position="center left" offset="1.5rem 0.5em" variant="popover"'),
  popup("Fractional offset", 'position="top left" offset="4.5 12.25"'),
  popup("Top edge", 'position="top center" offset="0 12" variant="popover" viewport-margin="48 12"', note("Flip below the anchor."), { start: 1 }),
  popup("Right edge", 'position="right" offset="12 8" viewport-margin="8 32 16"', note("Flip to the left."), { start: 5 }),
  popup("Bottom edge", 'position="bottom center" variant="popover" offset="0 8" viewport-margin="8 16 48 16"', note("Flip above the anchor."), { start: 7 }),
  popup("Bottom right", 'position="bottom right" viewport-margin="24" offset="8 8" style="width:320px"', note("Keep a 24 px viewport margin."), { start: 8 }),
];

const resize = '<fig-content><details style="padding-inline:12px"><summary style="cursor:pointer">Show details</summary><div style="height:120px;padding-top:12px">Expanded content</div></details></fig-content>';
const interaction = [
  popup("Outside click", 'closedby="any" title="Dismissal"', note("Click outside or press Escape.")),
  popup("Escape only", 'closedby="closerequest"', note("Outside clicks leave this popup open.")),
  popup("Explicit close", 'closedby="none" title="Pinned popup"', note("Use the close button to dismiss.")),
  popup("Drag anywhere", 'drag position="center right" offset="8 0"', note("Drag this surface away from its anchor.")),
  popup("Drag header", 'title="Drag me" drag handle="fig-header" style="width:256px"', note("Only the header moves this popup.")),
  popup("Automatic resize", 'autoresize position="center right" offset="8 8" style="width:180px"', resize),
  popup("Resize disabled", 'autoresize="false" position="center right" offset="8 8" style="width:180px"', resize),
  popup("Resize near edge", 'position="center right" offset="8 8" style="width:180px"', resize, { start: 7 }),
  popup("Resize with beak", 'variant="popover" position="center right" offset="8 8" style="width:180px"', resize),
  popup("Nested popup", 'title="Parent" position="bottom center" offset="0 12"', `<fig-content padding>
    <fig-button id="child-trigger" onclick="this.nextElementSibling.showPopup()">Open child</fig-button>
    <dialog is="fig-popup" anchor="#child-trigger" position="center right" offset="8 8" title="Child" popover="manual">${note("Press Escape to return.")}</dialog>
  </fig-content>`),
  popup("Scroll and focus", 'title="Versions" style="width:256px;max-height:192px" position="bottom left"',
    `<fig-content padding="none"><fig-separator sticky label="Today"></fig-separator>
    <fig-menu-item subtle>Changed properties${actions}</fig-menu-item>
    <fig-separator sticky label="Yesterday"></fig-separator>${Array.from({length: 18}, (_, i) => row("Version " + (18 - i))).join("")}</fig-content>`),
  popup("Tabbed chooser", 'style="width:240px;height:180px"', chooser),
];

export const popupCases = Object.entries({
  Examples: examples,
  Placement: placements("default"),
  Popovers: placements("popover"),
  Tooltips: placements("tooltip"),
  Sizes: sizes,
  Appearance: themes,
  Anchors: layout,
  Interaction: interaction,
}).flatMap(([group, cases]) => cases.map(item => ({
  ...item, group, id: `${group}-${item.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
})));

export type PopupCase = typeof popupCases[number];
