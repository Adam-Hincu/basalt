import type { ModifierConfig } from "@expo/ui/swift-ui/modifiers";

import type {
  NativeSelectableTextProps,
  SelectableTextAlignment,
  SelectableTextDesign,
  SelectableTextStyle,
  SelectableTextWeight,
} from "./SelectableText.types";

const emphasizedStyles = new Set<SelectableTextStyle>([
  "largeTitle",
  "title",
  "title2",
]);

export function typographyFromModifiers(
  modifiers?: ModifierConfig[],
): Pick<
  NativeSelectableTextProps,
  "textStyle" | "weight" | "design" | "hierarchical" | "color" | "alignment"
> {
  let textStyle: SelectableTextStyle = "body";
  let weight: SelectableTextWeight | undefined;
  let design: SelectableTextDesign | undefined;
  let hierarchical: NativeSelectableTextProps["hierarchical"];
  let color: NativeSelectableTextProps["color"];
  let alignment: SelectableTextAlignment = "leading";
  let emphasized = false;

  for (const modifier of modifiers ?? []) {
    switch (modifier.$type) {
      case "font":
        if (isTextStyle(modifier.textStyle)) textStyle = modifier.textStyle;
        if (isWeight(modifier.weight)) weight = modifier.weight;
        if (isDesign(modifier.design)) design = modifier.design;
        break;
      case "bold":
        emphasized = true;
        break;
      case "foregroundStyle": {
        const style = modifier.style as
          | { type?: string; hierarchical?: string; color?: NativeSelectableTextProps["color"] }
          | undefined;
        if (style?.type === "hierarchical" && isHierarchical(style.hierarchical)) {
          hierarchical = style.hierarchical;
        }
        if (style?.type === "color" && style.color != null) {
          color = style.color;
        }
        break;
      }
      case "multilineTextAlignment":
        if (isAlignment(modifier.alignment)) alignment = modifier.alignment;
        break;
      default:
        break;
    }
  }

  if (emphasized && weight == null) {
    weight = emphasizedStyles.has(textStyle) ? "bold" : "semibold";
  }

  return { textStyle, weight, design, hierarchical, color, alignment };
}

function isTextStyle(value: unknown): value is SelectableTextStyle {
  return (
    value === "largeTitle" ||
    value === "title" ||
    value === "title2" ||
    value === "title3" ||
    value === "headline" ||
    value === "subheadline" ||
    value === "body" ||
    value === "callout" ||
    value === "footnote" ||
    value === "caption" ||
    value === "caption2"
  );
}

function isWeight(value: unknown): value is SelectableTextWeight {
  return (
    value === "ultraLight" ||
    value === "thin" ||
    value === "light" ||
    value === "regular" ||
    value === "medium" ||
    value === "semibold" ||
    value === "bold" ||
    value === "heavy" ||
    value === "black"
  );
}

function isDesign(value: unknown): value is SelectableTextDesign {
  return (
    value === "default" ||
    value === "rounded" ||
    value === "serif" ||
    value === "monospaced"
  );
}

function isHierarchical(
  value: unknown,
): value is NonNullable<NativeSelectableTextProps["hierarchical"]> {
  return (
    value === "primary" ||
    value === "secondary" ||
    value === "tertiary" ||
    value === "quaternary" ||
    value === "quinary"
  );
}

function isAlignment(value: unknown): value is SelectableTextAlignment {
  return value === "leading" || value === "center" || value === "trailing";
}
