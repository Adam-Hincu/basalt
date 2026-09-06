import type { ModifierConfig } from "@expo/ui/swift-ui/modifiers";

import {
  SELECTABLE_TEXT_ALIGNMENTS,
  SELECTABLE_TEXT_DESIGNS,
  SELECTABLE_TEXT_HIERARCHICAL,
  SELECTABLE_TEXT_STYLES,
  SELECTABLE_TEXT_WEIGHTS,
  type SelectableTextAlignment,
  type SelectableTextDesign,
  type SelectableTextHierarchical,
  type SelectableTextStyle,
  type SelectableTextTypography,
  type SelectableTextWeight,
} from "./SelectableText.types";

const emphasizedStyles = new Set<SelectableTextStyle>([
  "largeTitle",
  "title",
  "title2",
]);

function isCatalogValue<T extends string>(
  value: unknown,
  catalog: readonly T[],
): value is T {
  return typeof value === "string" && (catalog as readonly string[]).includes(value);
}

export function isTextStyle(value: unknown): value is SelectableTextStyle {
  return isCatalogValue(value, SELECTABLE_TEXT_STYLES);
}

export function isWeight(value: unknown): value is SelectableTextWeight {
  return isCatalogValue(value, SELECTABLE_TEXT_WEIGHTS);
}

export function isDesign(value: unknown): value is SelectableTextDesign {
  return isCatalogValue(value, SELECTABLE_TEXT_DESIGNS);
}

export function isHierarchical(
  value: unknown,
): value is SelectableTextHierarchical {
  return isCatalogValue(value, SELECTABLE_TEXT_HIERARCHICAL);
}

export function isAlignment(value: unknown): value is SelectableTextAlignment {
  return isCatalogValue(value, SELECTABLE_TEXT_ALIGNMENTS);
}

/** Explicit fields win over inferred modifier values. */
export function mergeTypography(
  base: SelectableTextTypography,
  override: SelectableTextTypography,
): SelectableTextTypography {
  return {
    textStyle: override.textStyle ?? base.textStyle,
    weight: override.weight ?? base.weight,
    design: override.design ?? base.design,
    hierarchical: override.hierarchical ?? base.hierarchical,
    color: override.color ?? base.color,
    alignment: override.alignment ?? base.alignment,
  };
}

/**
 * Reads Expo UI `font` / `bold` / `foregroundStyle` / `multilineTextAlignment`
 * so `<SelectableText>` can share modifiers with `<Text>`.
 */
export function typographyFromModifiers(
  modifiers?: ModifierConfig[],
): SelectableTextTypography {
  let textStyle: SelectableTextStyle = "body";
  let weight: SelectableTextWeight | undefined;
  let design: SelectableTextDesign | undefined;
  let hierarchical: SelectableTextHierarchical | undefined;
  let color: SelectableTextTypography["color"];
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
          | {
              type?: string;
              hierarchical?: string;
              style?: string;
              color?: SelectableTextTypography["color"];
            }
          | undefined;
        const hierarchicalValue = style?.hierarchical ?? style?.style;
        if (style?.type === "hierarchical" && isHierarchical(hierarchicalValue)) {
          hierarchical = hierarchicalValue;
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
