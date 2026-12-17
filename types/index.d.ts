export type FigPrimitiveValue = string | number | boolean | null;
declare const figDetailType: unique symbol;

export interface FigValueDetail<T = unknown> {
  value: T;
  name?: string;
}

export interface FigCheckedDetail extends FigValueDetail<boolean> {
  checked: boolean;
}

export interface FigColorDetail extends FigValueDetail<string> {
  color: string;
  alpha: number;
  opacity: number;
  hex?: string;
  rgba?: { r: number; g: number; b: number; a: number };
}

export interface FigSliderDetail<T = string> extends FigValueDetail<T> {
  control?: string;
  handleIndex?: number;
  values?: number[];
}

export interface FigRemoveDetail {
  item?: Element;
  value?: unknown;
}

export interface FigPlaybackDetail {
  playing?: boolean;
  progress: number;
}

export interface FigCarouselDetail extends FigValueDetail<number> {
  index: number;
  previousIndex: number;
  item: FigMediaElement | null;
}

export interface FigEventDetailMap {
  input:
    | FigPrimitiveValue
    | FigValueDetail
    | FigCheckedDetail
    | FigColorDetail
    | FigSliderDetail
    | FigCarouselDetail;
  change:
    | FigPrimitiveValue
    | FigValueDetail
    | FigCheckedDetail
    | FigColorDetail
    | FigSliderDetail;
  loaded: { src?: string; media?: HTMLMediaElement; originalEvent?: Event };
  optionhover: { value?: string; option?: Element };
  optionschange: { value?: string; options?: Element[] };
  remove: FigRemoveDetail;
  modeready: { mode?: string };
  webcamstream: { stream: MediaStream };
  openchange: { open: boolean };
  visibilitychange: { visible: boolean };
  lockchange: { locked: boolean };
  reorder: {
    layer: FigLayerElement;
    previousParent: FigHTMLElement;
    previousIndex: number;
    parent: FigHTMLElement;
    index: number;
  };
  activate: { value: string };
  play: FigPlaybackDetail;
  pause: FigPlaybackDetail;
  complete: FigPlaybackDetail;
}

export type FigCustomEvent<
  K extends keyof FigEventDetailMap,
> = CustomEvent<FigEventDetailMap[K]>;

export interface FigHTMLElement extends HTMLElement {
  addEventListener<K extends keyof FigEventDetailMap>(
    type: K,
    listener: (this: this, event: FigCustomEvent<K>) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: HTMLElement, event: HTMLElementEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof FigEventDetailMap>(
    type: K,
    listener: (this: this, event: FigCustomEvent<K>) => unknown,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: HTMLElement, event: HTMLElementEventMap[K]) => unknown,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void;
}

export interface FigValueElement<
  TValue = string,
  TDetail = FigValueDetail<TValue>,
> extends FigHTMLElement {
  readonly [figDetailType]?: TDetail;
  value: TValue;
  default?: TValue;
  defaultValue?: TValue;
  readonly isDefault?: boolean;
  disabled?: boolean;
  resetToDefault?(): void;
}

export interface FigCheckedElement extends FigValueElement<
  boolean,
  FigCheckedDetail
> {
  checked: boolean;
  defaultChecked?: boolean;
}

export type FigOption =
  | string
  | {
      value: string;
      label: string;
    };

export interface FigOptionsElement extends FigValueElement<string> {
  options: FigOption[];
}

export interface FigSegmentedControlElement extends FigValueElement<string, string> {
  mixed: boolean;
  selectedSegment: FigTagNameMap["fig-segment"] | null;
}

export interface FigTextInputElement extends FigValueElement<
  string,
  string
> {
  input: HTMLInputElement;
  placeholder?: string;
  focus(options?: FocusOptions): void;
}

export interface FigNumberInputEvent extends CustomEvent<number | string> {
  readonly units: string;
  readonly binding?: string | null;
  readonly previousBinding?: string | null;
}

export interface FigNumberInputElement extends FigValueElement<
  number | string,
  string
> {
  input: HTMLInputElement;
  min?: number;
  max?: number;
  step?: number;
  precision?: number | null;
  units?: string;
  binding: string | null;
  setBinding(binding: string | null, options?: { emit?: boolean }): void;
  addEventListener: ((
    type: "input" | "change",
    listener: (this: FigNumberInputElement, event: FigNumberInputEvent) => unknown,
    options?: boolean | AddEventListenerOptions,
  ) => void) & FigHTMLElement["addEventListener"];
  removeEventListener: ((
    type: "input" | "change",
    listener: (this: FigNumberInputElement, event: FigNumberInputEvent) => unknown,
    options?: boolean | EventListenerOptions,
  ) => void) & FigHTMLElement["removeEventListener"];
  focus(options?: FocusOptions): void;
}

export interface FigSliderElement extends FigValueElement<
  string,
  FigSliderDetail<string>
> {
  input: HTMLInputElement;
  min: number;
  max: number;
  step: number;
  type: string;
  variant: string;
  focus(options?: FocusOptions): void;
}

export interface FigMenuElement extends FigValueElement<
  string,
  FigValueDetail<string>
> {
  open: boolean;
  showAt(x: number, y: number): void;
}

export interface FigLayerChangeDetail {
  value: string;
  selected: boolean;
  label?: string;
  previousLabel?: string;
}

export interface FigLayerElement extends FigHTMLElement {
  acceptChildren: boolean;
  label: string;
  renamable: boolean;
  value: string;
  variant: "default" | "component";
  selected: boolean;
  autoSelect: boolean;
  locked: boolean;
  actions: boolean;
  addEventListener: ((
    type: "change",
    listener: (this: FigLayerElement, event: CustomEvent<FigLayerChangeDetail>) => unknown,
    options?: boolean | AddEventListenerOptions,
  ) => void) & FigHTMLElement["addEventListener"];
  removeEventListener: ((
    type: "change",
    listener: (this: FigLayerElement, event: CustomEvent<FigLayerChangeDetail>) => unknown,
    options?: boolean | EventListenerOptions,
  ) => void) & FigHTMLElement["removeEventListener"];
  open: boolean;
  visible: boolean;
  disabled: boolean;
}

export interface FigTooltipElement extends FigHTMLElement {
  text: string;
  anchor?: Element | string | null;
  showPopup(): void;
  hidePopup(): void;
}

export interface FigAudioWaveformElement extends FigHTMLElement {
  url: string;
  progress: number;
  variant: "bars" | "ribbon";
}

export interface FigButtonPlayElement extends FigHTMLElement {
  playing: boolean;
  duration: number;
  progress: number;
  disabled: boolean;
  play(): void;
  pause(): void;
  toggle(): void;
  reset(): void;
}

export interface FigCarouselElement extends FigHTMLElement {
  index: number;
  playing: boolean;
  autoplay: boolean;
  duration: number;
  loop: boolean;
  navigation: "buttons" | "dots";
  progress: boolean;
  readonly items: FigMediaElement[];
  readonly currentItem: FigMediaElement | null;
  readonly canGoNext: boolean;
  readonly canGoPrevious: boolean;
  previous(): void;
  next(): void;
  goTo(index: number): void;
  first(): void;
  last(): void;
  restart(): void;
  play(): void;
  pause(): void;
  toggle(): void;
}

export interface FigMediaElement extends FigHTMLElement {
  src: string;
  currentTime: number;
  readonly duration: number;
  readonly paused: boolean;
  readonly animated: boolean;
  muted: boolean;
  loop: boolean;
  readonly mediaEl: HTMLImageElement | HTMLVideoElement | null;
  readonly playbackEl:
    | (EventTarget & {
        currentTime: number;
        readonly duration: number;
        readonly paused: boolean;
        readonly ended: boolean;
        loop: boolean;
        play(): Promise<void> | void;
        pause(): void;
      })
    | null;
  play(): Promise<void> | void;
  pause(): void;
  toggle(): void;
}

export interface FigDialogElement extends HTMLDialogElement {
  anchor?: Element | string | { getBoundingClientRect(): DOMRect } | null;
  position?: string;
  offset?: string;
  open: boolean;
  showPopup(): void;
  hidePopup(): void;
}

export interface FigToastElement extends FigDialogElement {
  duration?: number;
  showToast(): void;
}

export interface FigChipElement extends FigHTMLElement {
  size: "small" | "medium";
  label: string;
  selected: boolean;
  trailing: "" | "select" | "remove";
}

export interface FigTagNameMap {
  "fig-3d-rotate": FigValueElement;
  "fig-angle": FigValueElement;
  "fig-audio": FigMediaElement;
  "fig-audio-waveform": FigAudioWaveformElement;
  "fig-avatar": FigHTMLElement;
  "fig-badge": FigHTMLElement;
  "fig-button": FigHTMLElement;
  "fig-chip": FigChipElement;
  "fig-button-play": FigButtonPlayElement;
  "fig-button-combo": FigHTMLElement;
  "fig-card": FigHTMLElement;
  "fig-carousel": FigCarouselElement;
  "fig-checkbox": FigCheckedElement;
  "fig-chit": FigHTMLElement;
  "fig-choice": FigValueElement;
  "fig-chooser": FigValueElement;
  "fig-color-tip": FigValueElement<unknown, FigColorDetail>;
  "fig-combo-input": FigValueElement;
  "fig-content": FigHTMLElement;
  "fig-dropdown": FigValueElement;
  "fig-easing-curve": FigValueElement;
  "fig-field": FigHTMLElement;
  "fig-footer": FigHTMLElement;
  "fig-group": FigHTMLElement;
  "fig-handle": FigValueElement;
  "fig-header": FigHTMLElement;
  "fig-icon": FigHTMLElement;
  "fig-image": FigMediaElement;
  "fig-input-color": FigValueElement<string, FigColorDetail>;
  "fig-input-combo": FigHTMLElement;
  "fig-input-file": FigValueElement;
  "fig-input-fill": FigValueElement;
  "fig-input-gradient": FigValueElement;
  "fig-input-number": FigNumberInputElement;
  "fig-input-palette": FigValueElement;
  "fig-input-text": FigTextInputElement;
  "fig-joystick": FigValueElement;
  "fig-layer": FigLayerElement;
  "fig-layer-tree": FigHTMLElement;
  "fig-media": FigMediaElement;
  "fig-media-controls": FigHTMLElement;
  "fig-menu": FigMenuElement;
  "fig-menu-item": FigValueElement;
  "fig-menu-separator": FigHTMLElement;
  "fig-options": FigOptionsElement;
  "fig-origin-grid": FigValueElement;
  "fig-preview": FigHTMLElement;
  "fig-property": FigHTMLElement;
  "fig-radio": FigCheckedElement;
  "fig-segment": FigValueElement;
  "fig-segmented-control": FigSegmentedControlElement;
  "fig-separator": FigHTMLElement;
  "fig-shimmer": FigHTMLElement;
  "fig-skeleton": FigHTMLElement;
  "fig-slider": FigSliderElement;
  "fig-split-input": FigValueElement;
  "fig-spinner": FigHTMLElement;
  "fig-stack": FigHTMLElement;
  "fig-swatch": FigValueElement;
  "fig-switch": FigCheckedElement;
  "fig-tab": FigValueElement;
  "fig-tab-content": FigHTMLElement;
  "fig-tabs": FigValueElement;
  "fig-toolbelt": FigValueElement;
  "fig-toolbelt-group": FigHTMLElement;
  "fig-toolbelt-item": FigValueElement;
  "fig-tooltip": FigTooltipElement;
  "fig-truncate": FigHTMLElement;
  "fig-video": FigMediaElement;
}

declare global {
  interface HTMLElementTagNameMap extends FigTagNameMap {}
}
