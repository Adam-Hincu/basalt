import type { CommonViewModifierProps } from "@expo/ui/swift-ui";
import type { Color } from "@expo/ui/swift-ui/modifiers";

export const SELECTABLE_TEXT_STYLES = [
  "largeTitle",
  "title",
  "title2",
  "title3",
  "headline",
  "subheadline",
  "body",
  "callout",
  "footnote",
  "caption",
  "caption2",
] as const;

export type SelectableTextStyle = (typeof SELECTABLE_TEXT_STYLES)[number];

export const SELECTABLE_TEXT_WEIGHTS = [
  "ultraLight",
  "thin",
  "light",
  "regular",
  "medium",
  "semibold",
  "bold",
  "heavy",
  "black",
] as const;

export type SelectableTextWeight = (typeof SELECTABLE_TEXT_WEIGHTS)[number];

export const SELECTABLE_TEXT_DESIGNS = [
  "default",
  "rounded",
  "serif",
  "monospaced",
] as const;

export type SelectableTextDesign = (typeof SELECTABLE_TEXT_DESIGNS)[number];

export const SELECTABLE_TEXT_ALIGNMENTS = [
  "leading",
  "center",
  "trailing",
] as const;

export type SelectableTextAlignment = (typeof SELECTABLE_TEXT_ALIGNMENTS)[number];

export const SELECTABLE_TEXT_HIERARCHICAL = [
  "primary",
  "secondary",
  "tertiary",
  "quaternary",
  "quinary",
] as const;

export type SelectableTextHierarchical =
  (typeof SELECTABLE_TEXT_HIERARCHICAL)[number];

/** Native UITextView typography. Every field is optional and JS-driven. */
export type SelectableTextTypography = {
  textStyle?: SelectableTextStyle;
  weight?: SelectableTextWeight;
  design?: SelectableTextDesign;
  hierarchical?: SelectableTextHierarchical;
  color?: Color;
  alignment?: SelectableTextAlignment;
};

export type SelectableTextContent = {
  children?: string;
  text?: string;
  markdownEnabled?: boolean;
  /** When false, size to content so table cells can measure column width. */
  wrap?: boolean;
};

export type SelectableTextLinkPressEvent = {
  nativeEvent: { url: string };
};

export type SelectableTextEvents = {
  onLinkPress?: (url: string) => void;
};

export type NativeSelectableTextEvents = {
  onLinkPress?: (event: SelectableTextLinkPressEvent) => void;
};

export type SelectableTextChrome = SelectableTextTypography & {
  /** Selection-handle / caret tint. Falls back to SwiftUI accent. */
  tint?: Color;
};

/** Public TypeScript surface. Typography can be set here or inferred from modifiers. */
export type SelectableTextProps = CommonViewModifierProps &
  SelectableTextChrome &
  SelectableTextContent &
  SelectableTextEvents;

/** Props forwarded to the native `SelectableTextView`. */
export type NativeSelectableTextProps = CommonViewModifierProps &
  SelectableTextChrome &
  NativeSelectableTextEvents & {
    text: string;
    markdownEnabled?: boolean;
    wrap?: boolean;
  };
