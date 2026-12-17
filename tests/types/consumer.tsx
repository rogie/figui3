import type * as React from "react";
import type {
  FigCarouselElement,
  FigSegmentedControlElement,
  FigSliderDetail,
  FigSliderElement,
} from "@rogieking/figui3";
import { figHexToRGB } from "@rogieking/figui3/fig-color.js";
import { register } from "@rogieking/figui3/register.js";
import {
  figCreateProps,
  figCreatePropsRoot,
} from "@rogieking/figui3/propskit.js";
import "@rogieking/figui3/react";

const layer = document.createElement("fig-layer");
layer.label = "Cover";
layer.renamable = true;
layer.acceptChildren = false;
layer.value = "cover";
layer.variant = "component";
layer.autoSelect = false;
layer.addEventListener("activate", (event) => { layer.selected = event.detail.value === "cover"; });
layer.addEventListener("change", (event) => { const selected: boolean = event.detail.selected; void selected; });
const layerRow = <fig-layer label="Cover" accept-children={false} renamable={false} variant="component" auto-select="false" locked visible={false} />;
const layerTree = <fig-layer-tree aria-label="Artwork">{layerRow}</fig-layer-tree>;
void layerTree;

const slider = document.querySelector("fig-slider");
if (slider) {
  slider.value = "50";
  slider.min = 0;
  slider.max = 100;
}

document.querySelector("fig-input-number")?.addEventListener("change", (event) => {
  const units: string = event.units;
  const value: number | string = event.detail;
  void units;
  void value;
});

const carousel = document.createElement("fig-carousel");
carousel.goTo(2);
carousel.first();
carousel.last();
carousel.restart();
const currentCarouselItem = carousel.currentItem;
const canAdvanceCarousel: boolean = carousel.canGoNext;
void currentCarouselItem;
void canAdvanceCarousel;

const red: number = figHexToRGB("#ff0000").r;
void red;
void register();

const props = figCreateProps(
  "Typed",
  {
    opacity: 50,
    columns: { type: "number", control: "number", stepper: true, default: 3 },
    width: { type: "number", control: "number", default: 320 },
    gallery: {
      type: "image",
      options: [
        "one.webp",
        { value: "two.webp", label: "Two" },
      ],
    },
    joystick: { type: "joystick", unitScale: 1 },
    save: { type: "action", onClick: ({ values }) => void values.opacity },
  },
  {
    onOptionHover: (path, value, interaction) => {
      void path;
      void value;
      void interaction.sourceEvent;
    },
  },
);
const opacity: number = props.values.opacity;
const columns: number = props.values.columns;
const gallery: string = props.values.gallery;
const joystickX: number = props.values.joystick.x;
props.setValues({ width: 640 });
const unnamedProps = figCreateProps(null, { title: "Untitled" });
const propsRoot = figCreatePropsRoot({ panelIds: [props.id, unnamedProps.id] });
void opacity;
void columns;
void gallery;
void joystickX;
void propsRoot;

const sliderRef = null as React.Ref<FigSliderElement>;
const carouselRef = null as React.Ref<FigCarouselElement>;
const segmentedControl = document.createElement("fig-segmented-control");
segmentedControl.mixed = true;
const activeSegment: HTMLElement | null = segmentedControl.selectedSegment;
const segmentedRef = null as React.Ref<FigSegmentedControlElement>;
void activeSegment;
const onSliderInput = (
  event: React.SyntheticEvent<
    FigSliderElement,
    CustomEvent<FigSliderDetail<string>>
  >,
) => {
  const detail = event.nativeEvent.detail;
  return detail.value;
};

const jsx = (
  <>
    <fig-slider
      ref={sliderRef}
      value="50"
      min={0}
      max={100}
      onInput={onSliderInput}
    />
    <fig-stack direction="vertical" />
    <fig-segmented-control
      ref={segmentedRef}
      mixed
      onChange={(event) => {
        const value: string = event.nativeEvent.detail;
        void value;
      }}
    >
      <fig-segment value="left">Left</fig-segment>
    </fig-segmented-control>
    <fig-audio-waveform variant="ribbon" progress={0.5} />
    <fig-carousel ref={carouselRef} duration={4} loop>
      <fig-image src="cover.jpg" />
      <fig-video src="demo.mp4" muted />
    </fig-carousel>
    <dialog is="fig-popup" position="bottom" />
    {/* @ts-expect-error fig-toast is a customized dialog, not an autonomous tag */}
    <fig-toast />
  </>
);
void jsx;
