# FigUI3 component reference

The [core bundle](BUNDLES.md) registers 70 components. Open `/components` on the playground server for a live grid or use the [index](#index) below. The examples use plain HTML. Replace sample media URLs with your own files.

```js
import "@rogieking/figui3/fig.css"
import "@rogieking/figui3"
```

## Using the API

- **Attributes** go in HTML. Use `setAttribute` and `removeAttribute` for runtime changes. A bare flag enables it. Remove the attribute to return to the default. For options that default on, use `"false"` where documented.
- **Properties** are JavaScript accessors on the element. Read-only accessors are listed separately. The [DOM types](types/index.d.ts) and [React types](types/react.d.ts) cover typed usage.
- **Events** describe the component's own notifications. Payloads are in `event.detail` unless a direct event field is named. Listen for `input` during editing and `change` on commit where both are supported. For controls with `resetToDefault()`, `isDefault` compares the current value to the reset target.
- **Content** covers named slots and expected children. For a slot named `prepend`, add `slot="prepend"` to the child. Use `<dialog is="…">` for `fig-dialog`, `fig-popup` and `fig-toast`.
- **Optional editors** such as the fill picker come from FigUI3 Extended. The entries here cover the elements registered by this repository. PropsKit is a separate [configuration API](propskit.md).

**Upgrading to 13.5.0** — Add `steppers` to `fig-input-number` to keep the spin buttons visible. PropsKit's exact number control still shows them by default and accepts `stepper: false` to hide them.

## Index

- **Buttons and inputs**  [`fig-button`](#fig-button) · [`fig-button-combo`](#fig-button-combo) · [`fig-button-play`](#fig-button-play) · [`fig-checkbox`](#fig-checkbox) · [`fig-combo-input`](#fig-combo-input) · [`fig-dropdown`](#fig-dropdown) · [`fig-input-combo`](#fig-input-combo) · [`fig-input-file`](#fig-input-file) · [`fig-input-number`](#fig-input-number) · [`fig-input-text`](#fig-input-text) · [`fig-radio`](#fig-radio) · [`fig-slider`](#fig-slider) · [`fig-split-input`](#fig-split-input) · [`fig-switch`](#fig-switch)
- **Selection and navigation**  [`fig-choice`](#fig-choice) · [`fig-chooser`](#fig-chooser) · [`fig-options`](#fig-options) · [`fig-segment`](#fig-segment) · [`fig-segmented-control`](#fig-segmented-control) · [`fig-tab`](#fig-tab) · [`fig-tab-content`](#fig-tab-content) · [`fig-tabs`](#fig-tabs) · [`fig-toolbelt`](#fig-toolbelt) · [`fig-toolbelt-group`](#fig-toolbelt-group) · [`fig-toolbelt-item`](#fig-toolbelt-item)
- **Layers and layout**  [`fig-content`](#fig-content) · [`fig-field`](#fig-field) · [`fig-footer`](#fig-footer) · [`fig-group`](#fig-group) · [`fig-header`](#fig-header) · [`fig-layer`](#fig-layer) · [`fig-layer-tree`](#fig-layer-tree) · [`fig-property`](#fig-property) · [`fig-separator`](#fig-separator) · [`fig-stack`](#fig-stack)
- **Color and fills**  [`fig-color-tip`](#fig-color-tip) · [`fig-input-color`](#fig-input-color) · [`fig-input-fill`](#fig-input-fill) · [`fig-input-gradient`](#fig-input-gradient) · [`fig-input-palette`](#fig-input-palette) · [`fig-swatch`](#fig-swatch)
- **Geometry and motion**  [`fig-3d-rotate`](#fig-3d-rotate) · [`fig-easing-curve`](#fig-easing-curve) · [`fig-handle`](#fig-handle) · [`fig-joystick`](#fig-joystick) · [`fig-origin-grid`](#fig-origin-grid)
- **Menus, dialogs and feedback**  [`fig-dialog`](#fig-dialog) · [`fig-menu`](#fig-menu) · [`fig-menu-item`](#fig-menu-item) · [`fig-menu-separator`](#fig-menu-separator) · [`fig-popup`](#fig-popup) · [`fig-shimmer`](#fig-shimmer) · [`fig-skeleton`](#fig-skeleton) · [`fig-spinner`](#fig-spinner) · [`fig-toast`](#fig-toast) · [`fig-tooltip`](#fig-tooltip)
- **Inline text and icons**  [`fig-avatar`](#fig-avatar) · [`fig-badge`](#fig-badge) · [`fig-chip`](#fig-chip) · [`fig-icon`](#fig-icon) · [`fig-truncate`](#fig-truncate)
- **Media and previews**  [`fig-audio`](#fig-audio) · [`fig-audio-waveform`](#fig-audio-waveform) · [`fig-card`](#fig-card) · [`fig-carousel`](#fig-carousel) · [`fig-image`](#fig-image) · [`fig-media`](#fig-media) · [`fig-media-controls`](#fig-media-controls) · [`fig-preview`](#fig-preview) · [`fig-video`](#fig-video)

## Buttons and inputs

### `fig-button`

Runs an action, follows a link, or toggles a pressed state.

Use `type="toggle"` with `selected`, `select` for a chevron, `submit` for a form or `upload` for a file action. The default style is primary. Other variants include `secondary`, `property`, `ghost`, `link`, `destructive`, `destructiveSecondary`, `destructiveGhost` and `destructiveLink`. `icon="compact"` removes side padding. Use `size="large"` for a larger target.

- **Attributes**  `disabled`, `selected`, `type`, `variant`, `icon`, `pill`, `size`, `full`, `inline`, `align`, `href`, `target`
- **Properties**  `type`, `selected`, `disabled`
- **Content**  Text or `slot="label"` for truncation, with `prepend` and `append` for accessories. Give icon-only buttons an accessible name.
- **Events**  Listen for `click`. Read `selected` on a toggle.

```html
<fig-button type="toggle" variant="secondary">Snap to grid</fig-button>
```

[Source](src/core/components/fig-button.js) · [Styles](src/core/components/fig-button.css) · [Index](#index)

### `fig-button-combo`

Joins adjacent buttons into a single visual group.

`full` fills the available width. Configure each action individually.

- **Attributes**  `full`
- **Content**  Place buttons or a button and menu trigger side by side.
- **Events**  Listen on each button or delegate `click`.

```html
<fig-button-combo>
  <fig-button>Save</fig-button>
  <fig-button type="select" aria-label="Save options"></fig-button>
</fig-button-combo>
```

[Source](src/core/components/fig-button-combo.js) · [Styles](src/core/components/fig-button-combo.css) · [Index](#index)

### `fig-button-play`

Shows a play/pause toggle with a progress ring.

`duration` defaults to 5 seconds. Supplying `progress` (0–1) gives the app control of time. `playing` sets playback state. `disabled` pauses the timer. The inner button defaults to `secondary`.

- **Attributes**  `playing`, `duration`, `progress`, `disabled`, `variant`, `size`, `aria-label`, `aria-labelledby`, `aria-describedby`, `title`
- **Properties**  `playing`, `duration`, `progress`, `disabled`
- **Methods**  `play()`, `pause()`, `toggle()`, `reset()`
- **Events**  `play` and `pause` report playback state. `complete` fires at the end of the internal timer.

```html
<fig-button-play duration="8" aria-label="Play preview"></fig-button-play>
```

[Source](src/core/components/fig-button-play.js) · [Styles](src/core/components/fig-button-play.css) · [Index](#index)

### `fig-input-text`

Edits a line of text or a multiline value.

Use `type="text"` (default) or `number`. `multiline` uses a textarea. `readonly` keeps the text selectable. `size="large"` increases height, `variant="ghost"` removes the normal fill. Numeric mode uses `min`, `max`, `step` and a display multiplier `transform`.

- **Attributes**  `value`, `default`, `placeholder`, `label`, `disabled`, `readonly`, `type`, `multiline`, `step`, `min`, `max`, `transform`, `name`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-required`, `full`, `size`, `variant`, `tabular`, `autoresize`, `resizable`
- **Properties**  `value`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `resetToDefault()`
- **Content**  `prepend` and `append` flank the editable area.
- **Events**  `input` and `change` carry the current text.

```html
<fig-input-text label="Project" placeholder="Untitled" full></fig-input-text>
```

[Source](src/core/components/fig-input-text.js) · [Styles](src/core/components/fig-input-text.css) · [Index](#index)

### `fig-input-number`

Edits a number with optional units, scrubbing and an app-owned binding.

`steppers` is **off by default**. Add `steppers` or `steppers="true"` for spin buttons. `step` also governs keyboard increments. `precision` controls decimal places. `transform` scales the display. Use `unit-position="prefix"` or `suffix`. `units-allow` and `units-disallow` take comma-separated lists. A `binding` makes `value` return the key or expression. `binding-label` changes the chip text. Delete detaches a selected binding and restores the literal. Scrubbing detaches it too.

- **Attributes**  `value`, `binding`, `binding-label`, `default`, `placeholder`, `disabled`, `step`, `min`, `max`, `transform`, `name`, `units`, `units-allow`, `units-disallow`, `unit-position`, `steppers`, `precision`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-required`, `size`, `variant`, `full`, `tabular`
- **Properties**  `default`, `defaultValue`, `value`, `binding`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `resetToDefault()`, `setBinding(binding, { emit })`
- **Content**  Drag `prepend` or `append` to scrub, or Alt-drag the input. Bound fields hide the spin buttons.
- **Events**  `input` and `change` carry a number or binding string. Read `event.units` directly. Binding changes also expose `event.binding` and `event.previousBinding`. Use `setBinding(null, { emit: true })` to detach and notify.

```html
<fig-input-number value="16" units="px" units-allow="px,rem" min="0" step="1" steppers>
  <fig-icon slot="prepend">W</fig-icon>
</fig-input-number>
```

[Source](src/core/components/fig-input-number.js) · [Styles](src/core/components/fig-input-number.css) · [Index](#index)

### `fig-slider`

Adjusts a numeric value along a track.

`type` supports `range` (default), `hue`, `opacity`, `delta` and `stepper`. The usual range is 0–100 with step 1. `default` adds a reference point. `text="false"` hides the field. `color` sets the opacity track color. `transform` scales the displayed value. `variant="classic"` uses the older style.

- **Attributes**  `value`, `step`, `min`, `max`, `type`, `variant`, `disabled`, `color`, `units`, `transform`, `text`, `placeholder`, `default`, `precision`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-required`, `aria-valuetext`, `full`
- **Properties**  `value`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `resetToDefault()`, `setPresentationValue(value)`
- **Events**  `input` tracks movement and `change` commits the value. Read the current value from `detail`.

```html
<fig-slider value="65" min="0" max="100" units="%" default="50"></fig-slider>
```

[Source](src/core/components/fig-slider.js) · [Styles](src/core/components/fig-slider.css) · [Index](#index)

### `fig-dropdown`

Presents a native select with FigUI3 styling.

`value` selects an option. `label` names the internal select. `type` accepts `select` or `dropdown`. Use `variant="ghost"` or `size="large"` to change the presentation.

- **Attributes**  `value`, `type`, `label`, `disabled`, `variant`, `size`, `full`, `autoresize`
- **Properties**  `label`, `value`
- **Methods**  `focus()`, `blur()`
- **Content**  Supply native `option` children.
- **Events**  `input` and `change` carry the selected value.

```html
<fig-dropdown label="Scale" value="2">
  <option value="1">1×</option>
  <option value="2">2×</option>
</fig-dropdown>
```

[Source](src/core/components/fig-dropdown.js) · [Styles](src/core/components/fig-dropdown.css) · [Index](#index)

### `fig-split-input`

Pairs a free-form field with a list of suggestions.

`type` is `text` or `number`. Pass comma-separated `options`. An exact match checks the suggestion. Other values remain editable.

- **Attributes**  `type`, `options`, `placeholder`, `value`, `disabled`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-required`, `full`
- **Properties**  `value`
- **Methods**  `focus()`
- **Events**  `input` and `change` carry `{ value }`.

```html
<fig-split-input type="number" options="8,16,24,32" value="16"></fig-split-input>
```

[Source](src/core/components/fig-split-input.js) · [Index](#index)

### `fig-combo-input`

Legacy name for [fig-split-input](#fig-split-input).

Use `fig-split-input` for new code. It accepts the same text or number type and comma-separated suggestions.

- **Attributes**  `type`, `options`, `placeholder`, `value`, `disabled`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-required`, `full`
- **Properties**  `value`
- **Methods**  `focus()`
- **Events**  `input` and `change` carry `{ value }`.

```html
<fig-combo-input options="Auto,Fill,Fit" value="Auto"></fig-combo-input>
```

[Source](src/core/components/fig-combo-input.js) · [Styles](src/core/components/fig-combo-input.css) · [Index](#index)

### `fig-input-combo`

Places separate controls in one joined horizontal row.

`full` stretches the group. Each child keeps its own value and validation.

- **Attributes**  `full`
- **Content**  Place inputs and buttons directly inside.
- **Events**  Listen to child controls.

```html
<fig-input-combo>
  <fig-input-number value="24" aria-label="Width"></fig-input-number>
  <fig-input-number value="32" aria-label="Height"></fig-input-number>
</fig-input-combo>
```

[Source](src/core/components/fig-input-combo.js) · [Styles](src/core/components/fig-input-combo.css) · [Index](#index)

### `fig-input-file`

Chooses files or displays a previously stored file URL.

Use `accepts` for the file filter, `multiple` for several files and `preview` or `preview="large"` for media. `upload="icon"` shows compact actions. `remove="false"` hides removal. `url` and `filename` describe an external file. `value` is the filename or count. Read `files` for the selected files.

- **Attributes**  `accepts`, `preview`, `label`, `disabled`, `multiple`, `variant`, `url`, `filename`, `default-url`, `default-filename`, `remove`, `upload`, `full`
- **Properties**  `default`, `defaultValue`
- **Read-only properties**  `files`, `value`, `isDefault`
- **Methods**  `focus()`, `activate()`, `clear()`, `resetToDefault()`
- **Events**  `input` and `change` carry `{ files }`. Clearing adds `cleared: true`.

```html
<fig-input-file accepts="image/*" label="Choose cover" preview></fig-input-file>
```

[Source](src/core/components/fig-input-file.js) · [Styles](src/core/components/fig-input-file.css) · [Index](#index)

### `fig-checkbox`

Toggles an independent choice and supports a partial state.

`checked` controls state, `indeterminate` shows a partial selection and `default-checked` sets the reset state. `value` identifies the option.

- **Attributes**  `disabled`, `label`, `checked`, `default-checked`, `name`, `value`, `indeterminate`, `full`
- **Properties**  `value`, `checked`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `activate()`, `resetToDefault()`
- **Content**  Use child text or the `label` attribute.
- **Events**  `input` and `change` carry `{ checked, value }`.

```html
<fig-checkbox name="grid" value="grid" checked>Show grid</fig-checkbox>
```

[Source](src/core/components/fig-checkbox.js) · [Styles](src/core/components/fig-checkbox.css) · [Index](#index)

### `fig-radio`

Selects one option from a named group.

Give related radios the same `name` and distinct `value` strings. `checked` selects one and `default-checked` sets the reset state.

- **Attributes**  `disabled`, `label`, `checked`, `default-checked`, `name`, `value`, `indeterminate`, `full`
- **Properties**  `value`, `checked`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `activate()`, `resetToDefault()`
- **Content**  Use child text or `label`.
- **Events**  `input` and `change` carry `{ checked, value }`.

```html
<fig-radio name="fit" value="fit" checked>Fit</fig-radio>
<fig-radio name="fit" value="fill">Fill</fig-radio>
```

[Source](src/core/components/fig-radio.js) · [Styles](src/core/components/fig-radio.css) · [Index](#index)

### `fig-switch`

Turns a setting on or off.

Use `checked` for the current state and `default-checked` for reset. The `value` string identifies the setting.

- **Attributes**  `disabled`, `label`, `checked`, `default-checked`, `name`, `value`, `indeterminate`, `full`
- **Properties**  `value`, `checked`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `activate()`, `resetToDefault()`
- **Content**  Use child text or `label`.
- **Events**  `input` and `change` carry `{ checked, value }`.

```html
<fig-switch checked>Live preview</fig-switch>
```

[Source](src/core/components/fig-switch.js) · [Styles](src/core/components/fig-switch.css) · [Index](#index)

## Selection and navigation

### `fig-segmented-control`

Selects a single value in a radio group or represents mixed values.

`mixed` clears the selection, hides the indicator and returns `""` for `value` and `null` for `selectedSegment`. Picking a segment or assigning a valid value clears it. `sizing` is `equal` or `auto`. `animated` moves the indicator. `size="large"` increases height.

- **Attributes**  `disabled`, `value`, `mixed`, `animated`, `sizing`, `name`, `full`, `size`
- **Properties**  `selectedSegment`, `value`, `mixed`
- **Content**  Use direct `fig-segment` children. Arrows, Home and End navigate. Space and Enter select.
- **Events**  User selection emits `input` then `change` with the selected string. Setting `value` or `mixed` in code is silent.

```html
<fig-segmented-control mixed aria-label="Alignment">
  <fig-segment value="left">Left</fig-segment>
  <fig-segment value="center">Center</fig-segment>
</fig-segmented-control>
```

[Source](src/core/components/fig-segmented-control.js) · [Styles](src/core/components/fig-segmented-control.css) · [Index](#index)

### `fig-segment`

Defines one radio option in a segmented control.

Give each option a distinct `value`. Set `selected` for initial state or `disabled` to skip it during navigation.

- **Attributes**  `selected`, `value`, `disabled`
- **Properties**  `value`, `selected`
- **Content**  Supply text or an icon with an accessible name.
- **Events**  Listen on the parent `fig-segmented-control`.

```html
<fig-segmented-control aria-label="View">
  <fig-segment value="list" selected>List</fig-segment>
  <fig-segment value="grid">Grid</fig-segment>
</fig-segmented-control>
```

[Source](src/core/components/fig-segment.js) · [Styles](src/core/components/fig-segmented-control.css) · [Index](#index)

### `fig-options`

Switches between segments and a dropdown as space changes.

Supply `options` as comma-separated text, newline-separated text, JSON or an array assigned to the property. Entries may be strings or `{ value, label }` objects. `sizing` controls segment widths.

- **Attributes**  `options`, `value`, `disabled`, `full`, `sizing`
- **Properties**  `value`, `options`
- **Events**  `input` and `change` carry the selection. `optionhover` reports the hovered value.

```html
<fig-options options="Auto,Light,Dark" value="Auto" full></fig-options>
```

[Source](src/core/components/fig-options.js) · [Styles](src/core/components/fig-options.css) · [Index](#index)

### `fig-chooser`

Selects a thumbnail, card or other item in a list or grid.

`layout` is `vertical`, `horizontal` or `grid`. Grids default to two columns. Omit `value` for the first option or pass `value=""` to clear. `choice-element` accepts a selector. `drag` scrolls the list and `loop` wraps keyboard navigation. `auto-scroll="false"` disables centering. `scroll-behavior` accepts `smooth` or `auto`.

- **Attributes**  `value`, `disabled`, `choice-element`, `columns`, `drag`, `layout`, `overflow`, `loop`, `auto-scroll`, `scroll-behavior`, `full`
- **Properties**  `autoScroll`, `scrollBehavior`, `selectedChoice`, `value`
- **Read-only properties**  `choices`
- **Methods**  `scrollSelectionIntoView()`
- **Content**  Use `fig-choice` or elements matching `choice-element`.
- **Events**  `input` and `change` carry the selected string.

```html
<fig-chooser layout="grid" columns="2" value="b">
  <fig-choice value="a">Warm</fig-choice>
  <fig-choice value="b">Cool</fig-choice>
</fig-chooser>
```

[Source](src/core/components/fig-chooser.js) · [Styles](src/core/components/fig-chooser.css) · [Index](#index)

### `fig-choice`

Wraps one selectable item in a chooser.

`value` identifies the item. `selected` is reflected to direct children. `disabled` prevents selection.

- **Attributes**  `selected`, `disabled`, `value`, `padding`
- **Content**  Accepts text, media or a card.
- **Events**  Read the selection from the parent `fig-chooser`.

```html
<fig-chooser>
  <fig-choice value="cover"><fig-card label="Cover"></fig-card></fig-choice>
</fig-chooser>
```

[Source](src/core/components/fig-choice.js) · [Styles](src/core/components/fig-choice.css) · [Index](#index)

### `fig-tabs`

Manages a list of tabs and their associated panels.

Set `value` to the selected tab key. `name` identifies the group. `overflow="buttons"` pages the list and `overflow="fade"` fades its edges.

- **Attributes**  `value`, `name`, `disabled`, `overflow`
- **Properties**  `value`
- **Content**  Place `fig-tab` children inside. Each tab can point to a separate panel.
- **Events**  `input` and `change` carry the selected value.

```html
<fig-tabs value="design">
  <fig-tab value="design">Design</fig-tab>
  <fig-tab value="inspect">Inspect</fig-tab>
</fig-tabs>
```

[Source](src/core/components/fig-tabs.js) · [Styles](src/core/components/fig-tabs.css) · [Index](#index)

### `fig-tab`

Names and activates one panel in a tab list.

`value` is the selection key. `content` is a CSS selector for the panel. `selected` shows the matching panel.

- **Attributes**  `selected`, `disabled`, `value`, `content`, `label`, `full`
- **Properties**  `selected`
- **Content**  Use label text inside the tab.
- **Events**  Listen for selection on `fig-tabs`.

```html
<fig-tabs value="notes">
  <fig-tab value="notes" content="#notes">Notes</fig-tab>
</fig-tabs>
<fig-tab-content id="notes">Draft</fig-tab-content>
```

[Source](src/core/components/fig-tab.js) · [Styles](src/core/components/fig-tab.css) · [Index](#index)

### `fig-tab-content`

Holds the content associated with a tab.

Match its `id` with a tab’s `content` selector. The tab manages panel visibility and accessibility relationships.

- **Attributes**  `id`
- **Content**  Place arbitrary panel content inside.
- **Events**  The parent tab list reports selection.

```html
<fig-tabs value="style">
  <fig-tab value="style" content="#styles">Style</fig-tab>
</fig-tabs>
<fig-tab-content id="styles">Text styles</fig-tab-content>
```

[Source](src/core/components/fig-tab-content.js) · [Styles](src/core/components/fig-tab-content.css) · [Index](#index)

### `fig-toolbelt`

Arranges tools with keyboard navigation and optional automatic selection.

`layout` is `horizontal` or `vertical`. `overflow` defaults to `scrollbar` and also accepts `buttons`. `auto-select="false"` leaves selection to the app while preserving arrow navigation and button activation.

- **Attributes**  `value`, `auto-select`, `disabled`, `layout`, `overflow`
- **Properties**  `value`
- **Read-only properties**  `selectedItem`
- **Content**  Use `fig-toolbelt-item`, `fig-button` or groups. `prepend` and `append` pin tools outside the scrolling region.
- **Events**  `input` and `change` carry the selected tool value. Handle button `click` for app-managed actions.

```html
<fig-toolbelt value="move" aria-label="Tools">
  <fig-toolbelt-item value="move">Move</fig-toolbelt-item>
  <fig-toolbelt-item value="pen">Pen</fig-toolbelt-item>
</fig-toolbelt>
```

[Source](src/core/components/fig-toolbelt.js) · [Styles](src/core/components/fig-toolbelt.css) · [Index](#index)

### `fig-toolbelt-group`

Groups related tools inside a toolbelt.

Name the group for assistive technology. The enclosing toolbelt owns layout and selection.

- **Attributes**  `aria-label`
- **Content**  Accepts toolbelt items, buttons and button combos.
- **Events**  Listen on child buttons or the toolbelt.

```html
<fig-toolbelt>
  <fig-toolbelt-group aria-label="Shapes">
    <fig-button value="rect">Rectangle</fig-button>
    <fig-button value="oval">Ellipse</fig-button>
  </fig-toolbelt-group>
</fig-toolbelt>
```

[Source](src/core/components/fig-toolbelt-group.js) · [Styles](src/core/components/fig-toolbelt-group.css) · [Index](#index)

### `fig-toolbelt-item`

Provides a selectable tool with its own value.

Use `selected` for the current tool and `disabled` to exclude it from navigation.

- **Attributes**  `selected`, `disabled`, `value`
- **Properties**  `value`, `selected`, `disabled`
- **Content**  Supply a visible label or a named icon.
- **Events**  The parent toolbelt reports the selected value.

```html
<fig-toolbelt>
  <fig-toolbelt-item value="pan" selected>Pan</fig-toolbelt-item>
</fig-toolbelt>
```

[Source](src/core/components/fig-toolbelt-item.js) · [Styles](src/core/components/fig-toolbelt-item.css) · [Index](#index)

## Layers and layout

### `fig-layer-tree`

Coordinates dragging and reordering across nested layers.

Name the tree with `aria-label`. Drop on a parent to insert its first child. The ring marks a sibling position. Hover over a collapsed branch for 400 ms to preview its children. Escape cancels. Drag a lock or eye across rows to apply one state.

- **Attributes**  `aria-label`
- **Content**  Nest `fig-layer` elements directly. Set `accept-children="false"` on leaves.
- **Events**  `reorder` carries `{ layer, previousParent, previousIndex, parent, index }`. Parents are elements. Indices count direct layer siblings from zero. A no-op emits nothing.

```html
<fig-layer-tree aria-label="Poster layers">
  <fig-layer label="Poster" value="poster" open>
    <fig-layer label="Photo" value="photo" accept-children="false"></fig-layer>
  </fig-layer>
  <fig-layer label="Credits" value="credits"></fig-layer>
</fig-layer-tree>
```

[Source](src/core/components/fig-layer-tree.js) · [Styles](src/core/components/fig-layer-tree.css) · [Index](#index)

### `fig-layer`

Displays a selectable, expandable and renameable layer row.

`variant="component"` colors a branch. `auto-select="false"` gives the app selection control. `renamable="false"` disables double-click and F2 editing. `visible="false"` dims the label and icon. `locked` records state. The app enforces editing restrictions. `actions="false"` hides the buttons. `accept-children="false"` prevents nesting drops.

- **Attributes**  `label`, `renamable`, `selected`, `open`, `visible`, `locked`, `disabled`, `actions`, `value`, `auto-select`, `accept-children`, `variant`
- **Properties**  `label`, `renamable`, `acceptChildren`, `value`, `variant`, `autoSelect`, `selected`, `locked`, `actions`, `disabled`, `open`, `visible`
- **Content**  Use `leading` and `trailing` slots or a direct `.fig-layer-row`. Nested layers form the child branch.
- **Events**  `activate` carries `{ value }` and is cancelable. Selection sends `change` with `{ value, selected }`. Renaming adds `label` and `previousLabel`. `openchange`, `lockchange` and `visibilitychange` carry the corresponding boolean in `{ open }`, `{ locked }` and `{ visible }`.

```html
<fig-layer label="Cover photo" value="photo" accept-children="false">
  <fig-icon slot="leading" name="image" size="small"></fig-icon>
</fig-layer>
```

[Source](src/core/components/fig-layer.js) · [Styles](src/core/components/fig-layer.css) · [Index](#index)

### `fig-stack`

Aligns children in a row, column or grid.

`direction` defaults to `horizontal` and accepts `vertical` or `grid`. `gap` takes a spacer token such as `2` (default) or `half`, or a CSS length. `align` accepts `start`, `center`, `end`, `stretch` or `baseline`. `justify` also supports `between` and `around`. For grids set a count or template in `columns` or an auto-fill `min-width`.

- **Attributes**  `gap`, `columns`, `min-width`, `direction`, `align`, `justify`, `wrap`, `full`

```html
<fig-stack direction="horizontal" gap="2" align="center">
  <fig-badge>Draft</fig-badge> Cover
</fig-stack>
```

[Source](src/core/components/fig-stack.js) · [Styles](src/core/components/fig-stack.css) · [Index](#index)

### `fig-field`

Pairs a label with a control and optional accessories.

Place the label beside the control or use `direction="vertical"` to stack them. `columns` accepts `thirds`, `half` or `2/5`.

- **Attributes**  `label`, `direction`, `columns`, `full`
- **Methods**  `focus()`
- **Content**  Put a direct `<label>` before the primary control. Changing the `label` attribute updates that existing label. Use `leading` or `trailing` for accessories.
- **Events**  Listen for events on the supplied control.

```html
<fig-field columns="thirds">
  <label>Width</label>
  <fig-input-number value="120" units="px" full></fig-input-number>
</fig-field>
```

[Source](src/core/components/fig-field.js) · [Styles](src/core/components/fig-field.css) · [Index](#index)

### `fig-property`

Builds an inspector row with reset, accessory actions and delegated activation.

Use `ratio="1:1"` for equal columns. `activation="row"` delegates clicks to the input. `context-menu="none"` disables the reset menu. Use `leading="drag"` or `trailing="add"`, `remove`, `bind` or `space`. Accessories appear on hover or focus. Set `show-leading` or `show-trailing` to keep them visible, or `"false"` to hide them.

- **Attributes**  `label`, `leading`, `trailing`, `show-leading`, `show-trailing`, `activation`, `ratio`, `selected`, `context-menu`
- **Properties**  `ratio`
- **Read-only properties**  `input`, `isDefault`
- **Methods**  `focus()`, `activate()`, `resetToDefault()`
- **Content**  Use `input` for controls. Authored `leading` and `trailing` override generated accessories.
- **Events**  Generated `add`, `remove` and `bind` actions expose `detail.input`. Child events bubble normally.

```html
<fig-property label="Size" ratio="1:1" trailing="remove">
  <fig-input-number slot="input" value="16" units="px" full></fig-input-number>
</fig-property>
```

[Source](src/core/components/fig-property.js) · [Styles](src/core/components/fig-property.css) · [Index](#index)

### `fig-group`

Collects related rows under an optional collapsible header.

`name` generates a header. Add `collapsible` and `open` for an initially expanded section. `chevron` accepts `start` or `end`. `toggle-target` scopes toggling to a selector within the header. `compact` reduces header spacing.

Adjacent groups have a separator above each group after the first. Set `border="inset"` to indent that separator, `border="none"` to hide it, or `border="full"` for the default width. When `border` is omitted, `borderless` on the preceding group still hides the separator.

- **Attributes**  `name`, `collapsible`, `open`, `compact`, `chevron`, `toggle-target`, `border`, `borderless`
- **Properties**  `open`
- **Content**  Supply a direct `fig-header` for custom actions, followed by the grouped content.
- **Events**  `openchange` carries `{ open }`.

```html
<fig-group name="Typography" collapsible open>
  <fig-field><label>Size</label><fig-input-number value="12"></fig-input-number></fig-field>
</fig-group>
```

[Source](src/core/components/fig-group.js) · [Styles](src/core/components/fig-group.css) · [Index](#index)

### `fig-header`

Aligns a section title with actions at the top of a panel.

`compact` reduces spacing. Headers use 8px inline padding, or 16px directly inside a `fig-group`. The bottom divider spans the full width by default (`border="full"`). Use `border="inset"` for a 16px inset on each side (`--spacer-3`) or `border="none"` to hide it. The legacy `borderless` attribute still hides the divider when `border` is omitted.

- **Attributes**  `border`, `compact`, `borderless`
- **Content**  Use a heading or label followed by action buttons.
- **Events**  Listen to the buttons directly.

```html
<fig-header>
  <h3>Layers</h3>
  <fig-button variant="ghost" icon aria-label="Add layer"><fig-icon name="add"></fig-icon></fig-button>
</fig-header>
```

[Source](src/core/components/fig-header.js) · [Styles](src/core/components/fig-header.css) · [Index](#index)

### `fig-content`

Provides a content area for a panel or dialog.

Use `padding` to add spacing or `padding="none"` to remove it.

- **Attributes**  `padding`
- **Content**  Place content between a header and footer.
- **Events**  No component-specific events.

```html
<fig-content padding><p>Choose a canvas size.</p></fig-content>
```

[Source](src/core/components/fig-content.js) · [Styles](src/core/components/fig-content.css) · [Index](#index)

### `fig-footer`

Aligns actions at the bottom of a panel.

`sticky` keeps actions at the lower edge during scrolling. Footers use 12px padding. The top divider spans the full width by default (`border="full"`). Use `border="inset"` for a 16px inset on each side (`--spacer-3`) or `border="none"` to hide it. The legacy `borderless` attribute still hides the divider when `border` is omitted.

- **Attributes**  `border`, `borderless`, `sticky`
- **Content**  Accepts buttons and other actions.
- **Events**  Listen on the child controls.

```html
<fig-footer>
  <fig-button variant="secondary">Cancel</fig-button>
  <fig-button>Apply</fig-button>
</fig-footer>
```

[Source](src/core/components/fig-footer.js) · [Styles](src/core/components/fig-footer.css) · [Index](#index)

### `fig-separator`

Divides nearby content or labels a section.

`border="full"` draws the default full-width line. `border="inset"` aligns the horizontal line with the edges of the row hover highlight (`--spacer-2` on each side). Labels keep their local padding. `border="none"` hides the line while keeping the label and spacing.

`direction="vertical"` draws a column divider. The default is horizontal. `label` adds a heading. `sticky` pins the labeled separator while scrolling.

- **Attributes**  `border`, `label`, `direction`, `sticky`
- **Properties**  `label`

```html
<fig-separator label="Recent" sticky></fig-separator>
```

[Source](src/core/components/fig-separator.js) · [Styles](src/core/components/fig-separator.css) · [Index](#index)

## Color and fills

### `fig-swatch`

Previews a color, CSS gradient or image and supports native color picking.

Set `background` to a CSS paint and `alpha` to 0–1. Paint widths for `extra-small`, `small` (default), `medium` and `large` are 14, 16, 24 and 32 px. The two smallest keep 20 and 24 px outer targets even with `padding="false"`. `selected` adds an outline.

The paint defaults to `shape="square"`. Set `shape="circle"` to round the paint, checkerboard and inset border while keeping the outer control unchanged. Medium and large swatches have a transparent background unless you enable `padding`.

- **Attributes**  `background`, `size`, `shape`, `selected`, `disabled`, `alpha`, `aria-label`, `aria-labelledby`, `aria-describedby`, `padding`, `full`
- **Properties**  `background`, `alpha`
- **Methods**  `focus()`
- **Events**  For a solid color, native `input` and `change` bubble from the color input. Read `background`.

```html
<fig-swatch background="#0D99FF" size="small" aria-label="Accent"></fig-swatch>
```

[Source](src/core/components/fig-swatch.js) · [Styles](src/core/components/fig-swatch.css) · [Index](#index)

### `fig-color-tip`

Shows a small color stop or an add/remove action above a track.

`value` accepts a CSS color. `alpha` enables opacity editing. Set `control="add"` or `control="remove"` for an icon action.

- **Attributes**  `value`, `selected`, `disabled`, `alpha`, `control`, `aria-label`, `aria-labelledby`, `aria-describedby`
- **Properties**  `value`, `selected`, `disabled`
- **Events**  Color edits send `input` and `change` with color and opacity data. Action tips emit `add` or `remove`.

```html
<fig-color-tip value="#336699" alpha aria-label="Stop color"></fig-color-tip>
```

[Source](src/core/components/fig-color-tip.js) · [Styles](src/core/components/fig-color-tip.css) · [Index](#index)

### `fig-input-color`

Edits one color and its opacity.

Set the `value` attribute to a hex color. Read `value`, `hexWithAlpha` and `rgba` on the element. Eight digits split into RGB and alpha, so `#33669980` has alpha 128/255. Add `text` for the text field and set `alpha="false"` to hide opacity controls. `mode` chooses the color representation. `picker-*` settings pass through to an available picker.

- **Attributes**  `value`, `default`, `mode`, `alpha`, `text`, `disabled`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-required`, `full`, `swatch-disabled`, `picker-*`
- **Properties**  `alpha`, `mode`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `resetToDefault()`
- **Events**  `input` and `change` expose `value`, `rgba`, `color`, `alpha` (0–1) and `opacity` (percent). Use `detail.color` for the six-digit RGB hex string.

```html
<fig-input-color value="#33669980" text aria-label="Tint"></fig-input-color>
```

[Source](src/core/components/fig-input-color.js) · [Styles](src/core/components/fig-input-color.css) · [Index](#index)

### `fig-input-fill`

Edits a solid, gradient, image, video or webcam fill.

Pass a JSON fill in the attribute or an object via `value`. `mode` restricts available fill modes. A solid can carry hex with embedded alpha, or separate `alpha` (0–1) or `opacity` (0–100). `alpha="false"` hides opacity controls. `webcam-mode` accepts `live` or `snapshot`. `default-video` supplies a sample clip.

- **Attributes**  `value`, `disabled`, `mode`, `alpha`, `webcam-mode`, `default-video`, `aria-label`, `aria-describedby`, `aria-invalid`, `aria-required`, `full`, `picker-*`
- **Properties**  `value`
- **Read-only properties**  `webcamStream`
- **Methods**  `releaseWebcam()`
- **Events**  `input` and `change` carry the fill object. `loaded` and `webcamstream` forward relevant media events.

```html
<fig-input-fill mode="solid" value='{"type":"solid","color":"#336699","alpha":0.4}'></fig-input-fill>
```

[Source](src/core/components/fig-input-fill.js) · [Styles](src/core/components/fig-input-fill.css) · [Index](#index)

### `fig-input-gradient`

Edits a gradient and its ordered stops.

`value` accepts a gradient fill. Stop `position` and `opacity` are percentages. `edit` defaults to inline editing. Use `false` for a preview or `picker` for an optional popup. `mode="tip"` keeps color tips above the track and `handle` uses handles. `size="large"` enlarges the track.

Tab enters or leaves the gradient. Up and Down select adjacent stops in gradient order. Left and Right move the active stop. In tip mode, Enter or Space opens the color picker.

- **Attributes**  `value`, `default`, `disabled`, `edit`, `mode`, `size`, `full`
- **Properties**  `value`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `activate()`, `refreshLayout()`, `resetToDefault()`
- **Events**  `input` and `change` carry `{ type, gradient }`.

```html
<fig-input-gradient mode="tip"
  value='{"type":"gradient","gradient":{"type":"linear","angle":90,"stops":[{"position":0,"color":"#0D99FF","opacity":100},{"position":100,"color":"#9747FF","opacity":100}]}}'>
</fig-input-gradient>
```

[Source](src/core/components/fig-input-gradient.js) · [Styles](src/core/components/fig-input-gradient.css) · [Index](#index)

### `fig-input-palette`

Manages an ordered list of solid colors.

Use a JSON array of hex strings or `{ color, alpha }` objects. `min` and `max` default to 2 and 8. `fixed` locks the count. `edit` accepts `true` (inline), `false` (preview) or `picker`. `open` expands the editor.

- **Attributes**  `value`, `default`, `disabled`, `min`, `max`, `open`, `fixed`, `edit`, `full`
- **Properties**  `open`, `value`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`
- **Methods**  `focus()`, `activate()`, `resetToDefault()`
- **Events**  `input` and `change` carry the full palette. `openchange` carries `{ open }`.

```html
<fig-input-palette value='["#0D99FF","#14AE5C","#FFCD29"]' open></fig-input-palette>
```

[Source](src/core/components/fig-input-palette.js) · [Styles](src/core/components/fig-input-palette.css) · [Index](#index)

## Geometry and motion

### `fig-3d-rotate`

Rotates a cube to edit a CSS transform.

Set `value` to a rotation string. `default-x`, `default-y` and `default-z` set reset angles. `fields` exposes numeric controls. `drag="false"` disables dragging. `selected` highlights a face. `perspective`, `perspective-origin`, `transform-origin` and `aspect-ratio` configure the scene.

- **Attributes**  `value`, `default-x`, `default-y`, `default-z`, `precision`, `aspect-ratio`, `fields`, `perspective`, `perspective-origin`, `transform-origin`, `selected`, `drag`
- **Properties**  `value`, `default`, `defaultValue`
- **Read-only properties**  `isDefault`, `rotateX`, `rotateY`, `rotateZ`
- **Methods**  `resetToDefault()`
- **Events**  `input` and `change` carry `{ value, rotateX, rotateY, rotateZ }`.

```html
<fig-3d-rotate value="rotateX(20deg) rotateY(-35deg) rotateZ(0deg)" fields></fig-3d-rotate>
```

[Source](src/core/components/fig-3d-rotate.js) · [Styles](src/core/components/fig-3d-rotate.css) · [Index](#index)

### `fig-joystick`

Moves a point freely on a two-dimensional plane.

Use a pair such as `50% 50%`. `coordinates="screen"` puts the origin at top left and `math` at bottom left. `axis-labels` accepts one, two or four labels. `fields` displays X and Y. `precision` controls rounding and `transform` scales the output.

- **Attributes**  `value`, `precision`, `transform`, `fields`, `coordinates`, `aspect-ratio`, `axis-labels`
- **Properties**  `value`
- **Methods**  `focus()`
- **Events**  `input` and `change` carry `{ value, x, y }`.

```html
<fig-joystick value="25% 75%" fields aspect-ratio="1 / 1"></fig-joystick>
```

[Source](src/core/components/fig-joystick.js) · [Styles](src/core/components/fig-joystick.css) · [Index](#index)

### `fig-origin-grid`

Picks a transform origin from a grid or an exact point.

`value` is a CSS origin pair, initially `50% 50%`. Use `fields` for numeric entry, `precision` for decimal places and `drag="false"` to disable free dragging.

- **Attributes**  `value`, `precision`, `aspect-ratio`, `drag`, `fields`
- **Properties**  `value`
- **Events**  `input` and `change` carry `{ value, x, y }`.

```html
<fig-origin-grid value="50% 50%" fields></fig-origin-grid>
```

[Source](src/core/components/fig-origin-grid.js) · [Styles](src/core/components/fig-origin-grid.css) · [Index](#index)

### `fig-easing-curve`

Edits a Bézier curve or spring and exposes its CSS representation.

`value` accepts four control coordinates, `spring(200, 15, 1)` or a serialized easing object. `mode` limits input to `bezier` or `spring`. `presets="false"` hides the selector and `text="false"` hides the text field. `edit="false"` uses the compact control.

- **Attributes**  `value`, `default`, `mode`, `precision`, `aspect-ratio`, `edit`, `presets`, `text`
- **Properties**  `value`, `default`, `defaultValue`, `spring`
- **Read-only properties**  `cssValue`, `preset`, `isDefault`
- **Methods**  `focus()`, `activate()`, `resetToDefault()`
- **Events**  `input` and `change` carry `{ mode, value, cssValue, preset, spring? }`.

```html
<fig-easing-curve value="0.42, 0, 0.58, 1" mode="bezier"></fig-easing-curve>
```

[Source](src/core/components/fig-easing-curve.js) · [Styles](src/core/components/fig-easing-curve.css) · [Index](#index)

### `fig-handle`

Places a draggable point or color stop on a surface.

`value` is an X/Y pair. Use percentages or pixels. Enable `drag` and optionally set a `drag-surface` selector, `drag-axes` (`x`, `y` or `xy`) and `drag-snapping` (`true` or `modifier` for Shift). `tip` accepts `color`, `add` or `remove`. `hit-area` expands the target in pixels, for example `8 circle`.

- **Attributes**  `color`, `selected`, `disabled`, `drag`, `drag-surface`, `drag-axes`, `drag-snapping`, `value`, `precision`, `type`, `tip`, `hit-area`, `hit-area-mode`, `aria-label`, `aria-labelledby`, `size`
- **Properties**  `value`, `precision`
- **Methods**  `select()`, `deselect()`, `showColorTip()`, `hideColorTip()`
- **Content**  Place in a positioned parent with a nonzero size.
- **Events**  Dragging sends `input` and `change` with pixel `x`, `y` and normalized center `px`, `py`. `hit-area-mode="delegate"` sends `hitareadown` with `originalEvent`.

```html
<div style="position: relative; width: 200px; height: 80px">
  <fig-handle drag value="50% 50%" aria-label="Position"></fig-handle>
</div>
```

[Source](src/core/components/fig-handle.js) · [Styles](src/core/components/fig-handle.css) · [Index](#index)

## Menus, dialogs and feedback

### `fig-menu`

Opens a list of commands from a trigger or pointer location.

`position` defaults to `bottom left`. Set `offset` for spacing, `closedby` for dismissal and `trigger="contextmenu"` for right-click. `open` shows the menu and `disabled` blocks interaction.

- **Attributes**  `position`, `offset`, `closedby`, `disabled`, `open`, `trigger`, `value`
- **Properties**  `value`, `open`
- **Methods**  `showAt(x, y)`
- **Content**  Mark one trigger with `fig-menu-trigger` or `slot="trigger"`. Add `fig-menu-item` and separators as siblings.
- **Events**  `change` carries `{ value, item }` for a chosen command.

```html
<fig-menu>
  <fig-button fig-menu-trigger>Actions</fig-button>
  <fig-menu-item value="copy">Copy</fig-menu-item>
  <fig-menu-item value="paste">Paste</fig-menu-item>
</fig-menu>
```

[Source](src/core/components/fig-menu.js) · [Styles](src/core/components/fig-menu.css) · [Index](#index)

### `fig-menu-item`

Defines a command in a menu.

`value` supplies the command ID. The menu falls back to the item text. `disabled` excludes the item. `size="large"` and `subtle` adjust appearance.

- **Attributes**  `value`, `disabled`, `size`, `subtle`
- **Properties**  `value`
- **Content**  Place text between `prepend` and `append` accessories.
- **Events**  Listen for `change` on `fig-menu`.

```html
<fig-menu>
  <fig-button fig-menu-trigger>Edit</fig-button>
  <fig-menu-item value="add"><fig-icon slot="prepend" name="add"></fig-icon>Add</fig-menu-item>
</fig-menu>
```

[Source](src/core/components/fig-menu-item.js) · [Styles](src/core/components/fig-menu-item.css) · [Index](#index)

### `fig-menu-separator`

Separates menu sections using the behavior of [fig-separator](#fig-separator).

Use `label` for a section title and `sticky` to keep it visible. `direction` defaults to horizontal.

- **Attributes**  `border`, `label`, `direction`, `sticky`
- **Properties**  `label`
- **Content**  Place between menu items.
- **Events**  No selection event.

```html
<fig-menu>
  <fig-button fig-menu-trigger>File</fig-button>
  <fig-menu-item value="save">Save</fig-menu-item>
  <fig-menu-separator label="Export"></fig-menu-separator>
  <fig-menu-item value="pdf">PDF</fig-menu-item>
</fig-menu>
```

[Source](src/core/components/fig-menu-separator.js) · [Styles](src/core/components/fig-separator.css) · [Index](#index)

### `fig-dialog`

Presents a native dialog with optional drag, resizing and a generated header.

Dialogs open in the center of the viewport by default. Use `position` to change placement, `title` for a generated heading and `modal` for modal behavior. `drag` enables movement and `handle` scopes it to a CSS selector. `closedby` controls dismissal. Create it as a customized `dialog` element.

- **Attributes**  `modal`, `drag`, `position`, `handle`, `title`, `resizable`, `closedby`, `autoresize`, `aria-label`, `aria-labelledby`, `open`
- **Properties**  `autoresize`
- **Methods**  `show()`, `showModal()`, `close(returnValue)`
- **Content**  Compose `fig-header`, `fig-content` and `fig-footer`. Mark a dismissing button with `close-dialog`.
- **Events**  Native `cancel` and `close`. Read `returnValue` after closing.

```html
<dialog is="fig-dialog" id="rename" title="Rename">
  <fig-content><fig-input-text aria-label="Name"></fig-input-text></fig-content>
  <fig-footer><fig-button close-dialog>Done</fig-button></fig-footer>
</dialog>
```

[Source](src/core/components/fig-dialog.js) · [Styles](src/core/components/fig-dialog.css) · [Index](#index)

### `fig-popup`

Positions a dismissible dialog relative to an anchor.

With no `offset`, `top left`, `top right`, `bottom left` and `bottom right` align to the matching anchor edge with an 8 px vertical gap. Listbox popups stay flush with their trigger by default. Use `offset="0 0"` to remove the gap or `offset="8 8"` to inset the aligned edge by 8 px.

Popups follow element anchors with CSS when the browser passes a layout check. JavaScript handles viewport collisions, virtual anchors and unsupported layouts. A popover hides its beak when the anchor scrolls out of view or the tip can no longer point at it. Panning back restores the beak. Dragging a popup detaches it and hides its beak until the next open.

`anchor` takes a selector or an element through the property. `position` defaults to `top center`. `offset` adjusts the placement. `viewport-margin` defaults to 8 px. `variant="popover"` adds a beak. Set `closedby` to `any`, `closerequest` or `none`. `autoresize` tracks content size. Use `aria-controls` on an opener that differs from the anchor.

- **Attributes**  `open`, `anchor`, `position`, `offset`, `variant`, `theme`, `drag`, `handle`, `autoresize`, `viewport-margin`, `title`, `closedby`, `pointer`
- **Properties**  `open`, `anchor`, `autoresize`
- **Read-only properties**  `lifecycleState`
- **Methods**  `showPopup()`, `hidePopup()`
- **Content**  Use a customized `dialog` and supply popup content directly.
- **Events**  `fig-popup-lifecycle` carries `{ state, previousState, requestedOpen }`. Escape requests a cancelable `cancel`.

```html
<fig-button id="more" aria-controls="details">More</fig-button>
<dialog is="fig-popup" id="details" anchor="#more" position="bottom left">
  <fig-content padding>Details</fig-content>
</dialog>
<script>
  document.getElementById("more").onclick = () => document.getElementById("details").showPopup()
</script>
```

[Source](src/core/components/fig-popup.js) · [Styles](src/core/components/fig-popup.css) · [Index](#index)

### `fig-toast`

Announces a brief status message using a customized dialog.

Add `open` to show. `duration` defaults to 5000 ms and zero disables automatic dismissal. `offset` sets bottom spacing. `theme` accepts `dark`, `light`, `danger`, `brand` or `auto`. `live="assertive"` raises announcement priority. `icon` names an icon and `dismiss` adds a close button.

- **Attributes**  `duration`, `offset`, `open`, `theme`, `live`, `icon`, `dismiss`
- **Methods**  `showToast()`, `hideToast()`
- **Content**  Use a short message as child content.
- **Events**  `toast-show`, `toast-hide` and `fig-toast-lifecycle`. Lifecycle details include `state`, `previousState` and `requestedOpen`.

```html
<dialog is="fig-toast" duration="3000" dismiss open>Changes saved</dialog>
```

[Source](src/core/components/fig-toast.js) · [Styles](src/core/components/fig-toast.css) · [Index](#index)

### `fig-tooltip`

Describes a trigger on hover or focus, on click, or under app control.

`text` sets the message. `action` accepts `hover` (default), `click` or `manual`. `delay` is in milliseconds, initially 500. Use `open` for programmatic visibility, `show` for persistent display and `pointer="false"` to hide the beak.

While a tooltip stays open, its beak hides if the trigger scrolls out of view or the tip can no longer point at it. The beak returns when it can point at the trigger again, unless `pointer="false"` is set.

- **Attributes**  `action`, `delay`, `open`, `pointer`, `show`, `text`, `theme`
- **Properties**  `text`, `open`
- **Methods**  `showPopup()`, `hidePopup()`
- **Content**  Wrap a focusable trigger. Give icon-only controls their own accessible name.
- **Events**  Read `open` for visibility. The wrapped element still owns clicks.

```html
<fig-tooltip text="Add a layer">
  <fig-button icon variant="ghost" aria-label="Add a layer"><fig-icon name="add"></fig-icon></fig-button>
</fig-tooltip>
```

[Source](src/core/components/fig-tooltip.js) · [Styles](src/core/components/fig-tooltip.css) · [Index](#index)

### `fig-spinner`

Shows indeterminate loading activity.

Use `size="small"` for a compact spinner. Provide an accessible status message near the indicator.

- **Attributes**  `size`

```html
<span role="status"><fig-spinner size="small"></fig-spinner> Saving</span>
```

[Source](src/core/components/fig-spinner.js) · [Styles](src/core/components/fig-spinner.css) · [Index](#index)

### `fig-shimmer`

Animates a highlight across a placeholder.

`duration` is a CSS time, initially `1.5s`. `playing="false"` pauses the effect. `direction` supports horizontal, vertical and diagonal motion.

- **Attributes**  `duration`, `playing`, `aria-label`, `aria-labelledby`, `direction`
- **Properties**  `playing`
- **Read-only properties**  `durationPropertyName`

```html
<fig-shimmer duration="2s" aria-label="Loading" style="display:block;height:24px"></fig-shimmer>
```

[Source](src/core/components/fig-shimmer.js) · [Styles](src/core/components/fig-shimmer.css) · [Index](#index)

### `fig-skeleton`

Turns an example layout into a loading placeholder.

`duration` sets the CSS animation time. `playing="false"` pauses it. Set `direction="vertical"` or `diagonal` to change the sweep.

- **Attributes**  `duration`, `playing`, `aria-label`, `aria-labelledby`, `direction`
- **Properties**  `playing`
- **Read-only properties**  `durationPropertyName`
- **Content**  Provide children shaped like the content being loaded.
- **Events**  No component-specific events.

```html
<fig-skeleton aria-label="Loading settings">
  <fig-field><label>Name</label><fig-input-text></fig-input-text></fig-field>
</fig-skeleton>
```

[Source](src/core/components/fig-skeleton.js) · [Styles](src/core/components/fig-skeleton.css) · [Index](#index)

## Inline text and icons

### `fig-badge`

Labels a status without adding an interactive control.

`variant` accepts `default`, `brand`, `inverse`, `success`, `warning`, `danger` or `inactive`. `outline` replaces the solid fill with an inset stroke.

- **Attributes**  `variant`, `outline`
- **Content**  Put the badge text directly inside.
- **Events**  No selection or dismissal events.

```html
<fig-badge variant="success" outline>Published</fig-badge>
```

[Source](src/core/components/fig-badge.js) · [Styles](src/core/components/fig-badge.css) · [Index](#index)

### `fig-chip`

Shows an inline reference that users can select or remove.

`size` is `medium` (24 px) or `small` (20 px). `variant` accepts `default`, `variable` or `secondary`. `trailing="select"` adds a chevron and `trailing="remove"` adds a close button. `selected` reflects the toggle state.

- **Attributes**  `label`, `selected`, `trailing`, `size`, `variant`
- **Properties**  `label`, `size`, `trailing`, `selected`
- **Methods**  `focus()`
- **Content**  `leading` and `trailing` take accessories. Use `label` for the name.
- **Events**  `change` carries `{ selected }`. `remove` is cancelable. Call `preventDefault()` to keep the chip in the DOM.

```html
<fig-chip label="Ocean blue" size="small" trailing="remove">
  <fig-swatch slot="leading" background="#0D99FF" size="extra-small" padding="false" disabled></fig-swatch>
</fig-chip>
```

[Source](src/core/components/fig-chip.js) · [Styles](src/core/components/fig-chip.css) · [Index](#index)

### `fig-icon`

Displays a named FigUI3 glyph or a short text mark.

`name` resolves against the [icon manifest](icons/manifest.js). `size` is `medium` (24 px) or `small` (16 px). `color` accepts a color alias such as `brand` or `secondary`.

- **Attributes**  `name`, `size`, `color`
- **Content**  Omit `name` and supply a short letter for a text icon.
- **Events**  No custom events.

```html
<fig-icon name="image" size="small" aria-hidden="true"></fig-icon>
```

[Source](src/core/components/fig-icon.js) · [Styles](src/core/components/fig-icon.css) · [Index](#index)

### `fig-avatar`

Shows a profile image or initials derived from a name.

`name` supplies the fallback and image alt text. `src` sets the image URL. `size="large"` enlarges it. Use an enclosing link for navigation.

- **Attributes**  `src`, `href`, `name`, `size`, `borderless`
- **Methods**  `setSrc(src)`, `getInitials(name)`
- **Events**  No custom events.

```html
<fig-avatar name="Ada Lovelace" size="large"></fig-avatar>
```

[Source](src/core/components/fig-avatar.js) · [Styles](src/core/components/fig-avatar.css) · [Index](#index)

### `fig-truncate`

Shortens a string when the available width is constrained.

Use `position="right"` (default), `left` or `middle`. In middle mode, `tail` marks the start of the suffix to preserve. `overflow="fade"` fades the edge. `tooltip` exposes the full text.

- **Attributes**  `overflow`, `position`, `tail`, `text`, `tooltip`
- **Content**  Supply plain child text or override it with `text`.
- **Events**  No custom events.

```html
<fig-truncate position="middle" tail=".svg" tooltip>festival-poster-final.svg</fig-truncate>
```

[Source](src/core/components/fig-truncate.js) · [Styles](src/core/components/fig-truncate.css) · [Index](#index)

## Media and previews

### `fig-preview`

Frames an image, canvas, video or custom preview.

Use `aspect-ratio` for the frame (default `4/3`) and `fit` for the content (default `contain`). `checkerboard` reveals transparent areas.

- **Attributes**  `fit`, `aspect-ratio`, `full`, `checkerboard`
- **Content**  Place the preview surface directly inside.

```html
<fig-preview aspect-ratio="16/9" checkerboard>
  <canvas width="320" height="180"></canvas>
</fig-preview>
```

[Source](src/core/components/fig-preview.js) · [Styles](src/core/components/fig-preview.css) · [Index](#index)

### `fig-card`

Pairs a media preview with a title and optional secondary line.

`src` creates an image with `fit="contain"` and a square crop area by default. `label` takes priority over `text`. `label-line-clamp` accepts `1` or `2`. `label-overflow` accepts `ellipsis` or `fade`. Use `direction="horizontal"` for a list row and `size="large"` for more padding. Set `selected` from your app.

- **Attributes**  `src`, `alt`, `label`, `text`, `sublabel`, `selected`, `disabled`, `full`, `size`, `direction`, `aspect-ratio`, `fit`, `label-line-clamp`, `label-overflow`
- **Content**  Supply your own preview or `fig-footer` for a custom layout.

```html
<fig-card src="lake.jpg" alt="Lake Como" label="Cover" sublabel="Italy" selected></fig-card>
```

[Source](src/core/components/fig-card.js) · [Styles](src/core/components/fig-card.css) · [Index](#index)

### `fig-media`

Displays an image or video and optionally lets the user replace it.

`type` selects `image` (default) or `video`. `size` accepts `small`, `medium`, `large` or `auto`. Use `aspect-ratio` for a responsive frame. `upload` adds a file chooser and `upload="icon"` uses icon buttons. `currentTime` and `duration` use seconds.

- **Attributes**  `src`, `type`, `alt`, `upload`, `multiple`, `loading-indicator`, `label`, `aspect-ratio`, `fit`, `checkerboard`, `caption`, `controls`, `autoplay`, `loop`, `muted`, `poster`, `aria-label`, `aria-labelledby`, `title`, `size`, `full`
- **Properties**  `src`, `currentTime`
- **Read-only properties**  `mediaKind`, `file`, `mediaEl`, `playbackEl`, `animated`, `duration`, `paused`
- **Methods**  `getBase64()`, `play()`, `pause()`, `toggle()`
- **Events**  `change` signals file selection or removal. `loaded` fires on file selection and when media becomes ready. Read `detail.src` and `detail.file`. Listen for `error`, `play`, `pause` and `ended` as needed.

```html
<fig-media src="lake.jpg" alt="Lake Como" upload="icon" aspect-ratio="16/9"></fig-media>
```

[Source](src/core/components/fig-media.js) · [Styles](src/core/components/fig-media.css) · [Index](#index)

### `fig-image`

Displays an image with optional transparency preview and GIF playback.

Uses `fig-media` with the kind fixed to image. Supply `alt` for the image. `loading-indicator="false"` hides the spinner. The component reflects `loaded` after success and `animated` for decoded animated GIFs. Playback methods apply to animated images.

- **Attributes**  `src`, `type`, `alt`, `upload`, `multiple`, `loading-indicator`, `label`, `aspect-ratio`, `fit`, `checkerboard`, `caption`, `controls`, `autoplay`, `loop`, `muted`, `poster`, `aria-label`, `aria-labelledby`, `title`, `size`, `full`
- **Properties**  `src`, `currentTime`
- **Read-only properties**  `mediaKind`, `file`, `mediaEl`, `playbackEl`, `animated`, `duration`, `paused`
- **Methods**  `getBase64()`, `play()`, `pause()`, `toggle()`
- **Events**  `load`, `loaded`, `error` and upload `change`. Animated images also emit playback events.

```html
<fig-image src="mark.png" alt="Company logo" checkerboard size="large"></fig-image>
```

[Source](src/core/components/fig-image.js) · [Styles](src/core/components/fig-media.css) · [Index](#index)

### `fig-video`

Plays a video with optional upload and playback controls.

Uses `fig-media` with the kind fixed to video. Set `poster` for a still frame. Add `controls` to show playback controls. Use `aria-label` or `aria-labelledby` for an accessible name.

- **Attributes**  `src`, `type`, `alt`, `upload`, `multiple`, `loading-indicator`, `label`, `aspect-ratio`, `fit`, `checkerboard`, `caption`, `controls`, `autoplay`, `loop`, `muted`, `poster`, `aria-label`, `aria-labelledby`, `title`, `size`, `full`
- **Properties**  `src`, `currentTime`
- **Read-only properties**  `mediaKind`, `file`, `mediaEl`, `playbackEl`, `animated`, `duration`, `paused`
- **Methods**  `getBase64()`, `play()`, `pause()`, `toggle()`
- **Events**  Listen for `loadstart`, `loadedmetadata`, `loadeddata`, `loaded`, `canplay`, `canplaythrough`, `waiting`, `error`, `play`, `pause`, `ended` and upload `change`.

```html
<fig-video src="tour.mp4" aria-label="Studio tour" controls muted></fig-video>
```

[Source](src/core/components/fig-video.js) · [Styles](src/core/components/fig-media.css) · [Index](#index)

### `fig-media-controls`

Provides a play button, scrubber and elapsed time display.

Supply `time` and `duration` in seconds. Set `playing` to reflect playback. `setPresentationTime` updates the displayed time.

- **Attributes**  `playing`, `duration`, `time`, `disabled`
- **Properties**  `playing`, `duration`, `time`, `disabled`
- **Methods**  `setPresentationTime(value)`, `play()`, `pause()`, `toggle()`
- **Events**  `play` and `pause` carry `{ playing }`. `seek` carries `{ time }`. Connect those events to the player.

```html
<fig-media-controls duration="120" time="30"></fig-media-controls>
```

[Source](src/core/components/fig-media-controls.js) · [Styles](src/core/components/fig-media-controls.css) · [Index](#index)

### `fig-carousel`

Steps through a sequence of images and videos.

`index` starts at 0. Playback starts automatically unless `autoplay="false"`. Each still lasts `duration` seconds (default 5). Set `carousel-duration` on a slide to override it. `loop` wraps at the ends. Use `navigation="dots"` instead of buttons and `progress="false"` to stop dot animation.

- **Attributes**  `index`, `playing`, `autoplay`, `duration`, `loop`, `navigation`, `progress`
- **Properties**  `index`, `playing`, `autoplay`, `duration`, `loop`, `navigation`, `progress`
- **Read-only properties**  `items`, `currentItem`, `canGoPrevious`, `canGoNext`
- **Methods**  `previous()`, `next()`, `goTo(index)`, `first()`, `last()`, `restart()`, `play()`, `pause()`, `toggle()`
- **Content**  Use direct `fig-image`, `fig-video` or `fig-media` children.
- **Events**  `change` carries `{ value, index, previousIndex, item }`.

```html
<fig-carousel navigation="dots" autoplay="false">
  <fig-image src="cover.jpg" alt="Cover"></fig-image>
  <fig-image src="detail.jpg" alt="Detail"></fig-image>
</fig-carousel>
```

[Source](src/core/components/fig-carousel.js) · [Styles](src/core/components/fig-carousel.css) · [Index](#index)

### `fig-audio`

Plays audio with a waveform and optional controls.

`variant` selects `bars` (default) or `ribbon`. `controls` adds playback controls. Use `audioEl` for the underlying audio element.

- **Attributes**  `src`, `variant`, `autoplay`, `controls`, `muted`, `loop`
- **Properties**  `src`, `variant`
- **Read-only properties**  `audioEl`
- **Methods**  `play()`, `pause()`, `toggle()`
- **Content**  Provide a `fig-audio-waveform` or `fig-media-controls` child to customize the player.
- **Events**  Listen on `audioEl` for native audio events such as `timeupdate` and `ended`.

```html
<fig-audio src="intro.mp3" controls variant="ribbon"></fig-audio>
```

[Source](src/core/components/fig-audio.js) · [Styles](src/core/components/fig-audio.css) · [Index](#index)

### `fig-audio-waveform`

Draws the amplitude of an audio file.

`url` must allow the browser to fetch and decode the file. `variant` selects `bars` (default) or `ribbon`. `polarization` adjusts contrast (default 1.5). `progress` is a fraction from 0 to 1. `full` fills the container.

- **Attributes**  `url`, `variant`, `polarization`, `progress`, `full`
- **Properties**  `variant`

```html
<fig-audio-waveform url="intro.mp3" progress="0.25" full></fig-audio-waveform>
```

[Source](src/core/components/fig-audio-waveform.js) · [Styles](src/core/components/fig-audio-waveform.css) · [Index](#index)
