import {
  legacyPropsKitSections,
  type Example,
  type Section,
} from "./sections";

const SECTION_TARGETS: Record<string, string> = {
  "atom-tabs": "tabs",
  group: "group",
  content: "content",
  header: "header",
  footer: "footer",
  "3d-rotate": "3d-rotate",
  angle: "angle",
  chooser: "chooser",
  button: "button",
  color: "color",
  dropdown: "dropdown",
  easing: "easing",
  fill: "fill-input",
  gradient: "gradient",
  image: "image",
  video: "video",
  media: "media",
  preview: "preview",
  joystick: "joystick",
  number: "number-input",
  "origin-grid": "origin-grid",
  palette: "palette",
  segment: "segmented-control",
  options: "options",
  skeleton: "skeleton",
  slider: "slider",
  switch: "switch",
  text: "text-input",
  file: "file-input",
  "atom-position": "field",
  "atom-grouped-inputs": "field",
  "atom-segmented-control": "segmented-control",
  "atom-dropdown": "dropdown",
  "atom-menu": "menu",
  "atom-helper-text": "field",
  "atom-more-info": "field",
  "atom-footer": "footer",
  "atom-preview": "preview",
  "atom-search": "text-input",
};

const DUPLICATE_SECTIONS = new Set([
  "chooser",
  "color",
  "gradient",
  "palette",
]);

const PRIMARY_NEW_SECTION_SOURCES = new Set([
  "group",
  "content",
  "header",
  "footer",
  "3d-rotate",
  "angle",
  "easing",
  "preview",
  "joystick",
  "origin-grid",
  "options",
  "skeleton",
]);

const NEW_SECTION_GROUPS: Record<string, string> = {
  group: "Navigation & Containers",
  content: "Navigation & Containers",
  header: "Navigation & Containers",
  footer: "Navigation & Containers",
  "3d-rotate": "Inputs",
  angle: "Inputs",
  easing: "Inputs",
  preview: "Media",
  joystick: "Inputs",
  "origin-grid": "Inputs",
  options: "Inputs",
  skeleton: "Load indicators",
};

function migratedName(
  example: Example,
  sourceSection: Section,
  targetSection: Section,
): string {
  if (!targetSection.examples.some((target) => target.name === example.name)) {
    return example.name;
  }
  if (
    example.id === "default" &&
    sourceSection.name !== targetSection.name
  ) {
    return sourceSection.name;
  }
  if (
    example.name === "Default" &&
    sourceSection.group === "Field controls"
  ) {
    return "Label + input";
  }

  const qualifier =
    sourceSection.group === "Field controls"
      ? "field"
      : sourceSection.group === "Containers & navigation"
        ? "property panel"
        : "pattern";
  return `${example.name} (${qualifier})`;
}

export function mergePropsKitSections(baseSections: Section[]): Section[] {
  const merged = baseSections.map((section) => ({
    ...section,
    examples: [...section.examples],
  }));

  for (const sourceSection of legacyPropsKitSections) {
    const sourceId = sourceSection.id;
    if (!sourceSection.examples.length || DUPLICATE_SECTIONS.has(sourceId)) {
      continue;
    }

    const isDialog = sourceId.startsWith("dialog-");
    const sectionId = isDialog ? sourceId : SECTION_TARGETS[sourceId];
    if (!sectionId) {
      throw new Error(`Missing PropsKit section migration for "${sourceId}"`);
    }
    const keepExampleIds = isDialog || PRIMARY_NEW_SECTION_SOURCES.has(sourceId);
    const suffix = sourceId === sectionId ? "propskit" : sourceId;
    let targetSection = merged.find((section) => section.id === sectionId);

    if (!targetSection) {
      targetSection = {
        ...sourceSection,
        id: sectionId,
        group: isDialog
          ? "Dialog examples"
          : NEW_SECTION_GROUPS[sourceId] ?? sourceSection.group,
        examples: [],
      };
      merged.push(targetSection);
    }

    for (const example of sourceSection.examples) {
      targetSection.examples.push({
        ...example,
        id: keepExampleIds ? example.id : `${example.id}-${suffix}`,
        name: migratedName(example, sourceSection, targetSection),
      });
    }
  }

  return merged;
}
