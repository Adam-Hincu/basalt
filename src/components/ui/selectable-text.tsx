import { color } from "@/constants/tokens";
import {
  NativeSelectableText,
  SelectableText as ModuleSelectableText,
} from "../../../modules/selectable-text";
import type { SelectableTextProps } from "../../../modules/selectable-text";

function SelectableTextWithTint({
  tint = color.tint,
  ...props
}: SelectableTextProps) {
  return <ModuleSelectableText tint={tint} {...props} />;
}

export const SelectableText = Object.assign(SelectableTextWithTint, {
  Native: NativeSelectableText,
});

export {
  NativeSelectableText,
  SELECTABLE_TEXT_ALIGNMENTS,
  SELECTABLE_TEXT_DESIGNS,
  SELECTABLE_TEXT_HIERARCHICAL,
  SELECTABLE_TEXT_STYLES,
  SELECTABLE_TEXT_WEIGHTS,
  isAlignment,
  isDesign,
  isHierarchical,
  isTextStyle,
  isWeight,
  mergeTypography,
  resolveNativeSelectableTextProps,
  typographyFromModifiers,
} from "../../../modules/selectable-text";
export type {
  NativeSelectableTextEvents,
  NativeSelectableTextProps,
  SelectableTextAlignment,
  SelectableTextChrome,
  SelectableTextContent,
  SelectableTextDesign,
  SelectableTextEvents,
  SelectableTextHierarchical,
  SelectableTextLinkPressEvent,
  SelectableTextProps,
  SelectableTextStyle,
  SelectableTextTypography,
  SelectableTextWeight,
} from "../../../modules/selectable-text";
