import { figui3Sections } from "./figui3Sections";
import { DEMO_FILL_VIDEO } from "../lib/videos";

// Reuse the playground example unless a tile needs a smaller composition.
// Child elements and compatibility names link to their owning example.
function demo(name: string, route = name, preview?: string) {
  const [sectionId, exampleId] = route.split("/");
  const section = figui3Sections.find((item) => item.id === sectionId);
  const example = exampleId
    ? section?.examples.find((item) => item.id === exampleId)
    : section?.examples[0];
  if (!example) throw new Error(`No playground example for fig-${name} at ${route}`);
  return {
    tag: `fig-${name}`,
    href: `/propskit#${sectionId}/${example.id}`,
    markup: preview ?? example.markup,
  };
}

const artwork = (index: number) => `/images/attachments/gradient-0${index}.webp`;

export const componentGroups = {
  Essentials: [
    demo("button", "button", `<fig-button>Primary</fig-button><fig-button variant="secondary">Secondary</fig-button>`),
    demo("badge", "badge/variants", `<fig-badge variant="brand">New</fig-badge><fig-badge variant="success">Ready</fig-badge><fig-badge variant="warning">Draft</fig-badge>`),
    demo("chip", "chip/color", `<fig-chip label="Ocean blue" trailing="select"><fig-swatch slot="leading" background="#0D99FF" padding="false" disabled></fig-swatch></fig-chip>`),
    demo("avatar", "avatar", `<fig-avatar name="Ada Lovelace"></fig-avatar><fig-avatar name="Grace Hopper" src="${artwork(4)}"></fig-avatar><fig-avatar name="Lin Park" src="${artwork(2)}"></fig-avatar>`),
    demo("icon", "icon", `<fig-icon name="add"></fig-icon><fig-icon name="image"></fig-icon><fig-icon name="edit"></fig-icon><fig-icon name="search"></fig-icon>`),
    demo("button-combo"),
    demo("checkbox", "checkbox", `<fig-checkbox checked>Show grid</fig-checkbox>`),
    demo("radio", "radio/group", `<fig-radio name="fit" checked value="fit">Fit</fig-radio><fig-radio name="fit" value="fill">Fill</fig-radio>`),
    demo("switch", "switch", `<fig-switch checked>Live preview</fig-switch>`),
    demo("truncate"),
  ],
  Inputs: [
    demo("input-text", "text-input"),
    demo("input-number", "number-input"),
    demo("slider"),
    demo("dropdown"),
    demo("split-input"),
    demo("input-combo"),
    demo("combo-input", "split-input", `<fig-combo-input options="Auto,Fill,Fit" value="Auto"></fig-combo-input>`),
    demo("input-file", "file-input"),
    demo("options"),
    demo("segmented-control"),
    demo("segment", "segmented-control/icons"),
    demo("chooser", "chooser", `<fig-chooser layout="grid" columns="2" value="cool" full><fig-choice value="warm">Warm</fig-choice><fig-choice value="cool">Cool</fig-choice></fig-chooser>`),
    demo("choice", "chooser/images", `<fig-chooser layout="grid" columns="2" value="a"><fig-choice value="a"><fig-image size="large" alt="First" src="${artwork(3)}"></fig-image></fig-choice><fig-choice value="b"><fig-image size="large" alt="Second" src="${artwork(6)}"></fig-image></fig-choice></fig-chooser>`),
  ],
  Color: [
    demo("swatch", "swatch/all-sizes"),
    demo("chit", "swatch", `<fig-chit background="#14AE5C" size="large" aria-label="Green"></fig-chit>`),
    demo("color-tip"),
    demo("input-color", "color", `<fig-input-color value="#0D99FF" text full aria-label="Accent color"></fig-input-color>`),
    demo("input-fill", "fill-input/solid"),
    demo("input-gradient", "gradient"),
    demo("input-palette", "palette"),
  ],
  Layout: [
    demo("layer", "layer/with-icon"),
    demo("layer-tree"),
    demo("stack"),
    demo("property"),
    demo("field"),
    demo("group", "group/collapsible", `<fig-group name="Layout" collapsible open><fig-field><label>Width</label><fig-input-number value="120" units="px" full></fig-input-number></fig-field></fig-group>`),
    demo("header"),
    demo("content", "content", `<fig-content padding><p>Choose a canvas size.</p></fig-content>`),
    demo("footer", "footer/default"),
    demo("separator", "separator/labeled"),
  ],
  Navigation: [
    demo("tabs"),
    demo("tab", "tabs/single-tab"),
    demo("tab-content", "tabs/tab-content", `<div><fig-tabs><fig-tab selected content="#design">Design</fig-tab><fig-tab content="#export">Export</fig-tab></fig-tabs>
      <fig-tab-content id="design">Canvas settings</fig-tab-content><fig-tab-content id="export">Export settings</fig-tab-content></div>`),
    demo("toolbelt", "toolbelt/default"),
    demo("toolbelt-group", "toolbelt", `<fig-toolbelt><fig-toolbelt-group aria-label="Shapes"><fig-button variant="ghost">Rectangle</fig-button><fig-button variant="ghost">Ellipse</fig-button></fig-toolbelt-group></fig-toolbelt>`),
    demo("toolbelt-item", "toolbelt/default", `<fig-toolbelt><fig-toolbelt-item value="move" selected><fig-button variant="ghost">Move</fig-button></fig-toolbelt-item><fig-toolbelt-item value="edit"><fig-button variant="ghost">Edit</fig-button></fig-toolbelt-item></fig-toolbelt>`),
    demo("menu"),
    demo("menu-item", "menu/append-slot"),
    demo("menu-separator", "separator/menu-alias"),
  ],
  Motion: [
    demo("angle"),
    demo("3d-rotate"),
    demo("joystick"),
    demo("origin-grid", "origin-grid", `<fig-origin-grid value="50% 50%" aspect-ratio="2/1" drag fields></fig-origin-grid>`),
    demo("easing-curve", "easing"),
    demo("handle"),
  ],
  Feedback: [
    demo("dialog", "dialog", `<fig-button onclick="this.nextElementSibling.showModal()">Open dialog</fig-button>
      <dialog is="fig-dialog" title="Rename layer" modal closedby="any">
        <fig-content><fig-input-text aria-label="Layer name" value="Cover" full></fig-input-text></fig-content>
        <fig-footer><fig-button close-dialog>Done</fig-button></fig-footer>
      </dialog>`),
    demo("popup", "popup", `<fig-button id="more" aria-controls="details" onclick="this.nextElementSibling.showPopup()">Show popup</fig-button>
      <dialog is="fig-popup" id="details" anchor="#more" position="bottom center"><fig-content padding>More options</fig-content></dialog>`),
    demo("toast"),
    demo("tooltip"),
    demo("spinner"),
    demo("shimmer"),
    demo("skeleton", "skeleton", `<fig-skeleton><fig-field label="Opacity"><fig-slider value="65" full></fig-slider></fig-field></fig-skeleton>`),
  ],
  Media: [
    demo("card", "card", `<fig-card label="Aurora" src="${artwork(1)}" aspect-ratio="16/9" fit="cover"></fig-card>`),
    demo("image", "image", `<fig-image src="${artwork(5)}" alt="Abstract gradient" fit="cover" aspect-ratio="16/9"></fig-image>`),
    demo("media", "media", `<fig-media src="${artwork(2)}" alt="Color study" fit="cover" aspect-ratio="16/9" upload="icon"></fig-media>`),
    demo("preview", "preview", `<fig-preview full aspect-ratio="16/9" fit="cover"><img alt="Gradient preview" src="${artwork(8)}"></fig-preview>`),
    demo("carousel", "carousel", `<fig-carousel autoplay="false" navigation="dots">${[4,6,7].map(i => `<fig-image src="${artwork(i)}" alt="Gradient ${i}" aspect-ratio="16/9" fit="cover"></fig-image>`).join("")}</fig-carousel>`),
    demo("video", "video", `<fig-video aria-label="Flower" src="${DEMO_FILL_VIDEO.src}" poster="${artwork(3)}" aspect-ratio="16/9" fit="cover" controls muted></fig-video>`),
    demo("audio"),
    demo("audio-waveform"),
    demo("media-controls"),
    demo("button-play"),
  ],
};
