import type { CommonViewModifierProps } from "@expo/ui/swift-ui";
import type { Color } from "@expo/ui/swift-ui/modifiers";

export type SelectableTextStyle =
  | "largeTitle"
  | "title"
  | "title2"
  | "title3"
  | "headline"
  | "subheadline"
  | "body"
  | "callout"
  | "footnote"
  | "caption"
  | "caption2";

export type SelectableTextWeight =
  | "ultraLight"
  | "thin"
  | "light"
  | "regular"
  | "medium"
  | "semibold"
  | "bold"
  | "heavy"
  | "black";

export type SelectableTextDesign = "default" | "rounded" | "serif" | "monospaced";

export type SelectableTextAlignment = "leading" | "center" | "trailing";

export type SelectableTextProps = CommonViewModifierProps & {
  children?: string;
  text?: string;
  markdownEnabled?: boolean;
  /** When false, size to content so table cells can measure column width. */
  wrap?: boolean;
  onLinkPress?: (url: string) => void;
};

export type NativeSelectableTextProps = CommonViewModifierProps & {
  text: string;
  markdownEnabled?: boolean;
  wrap?: boolean;
  textStyle?: SelectableTextStyle;
  weight?: SelectableTextWeight;
  design?: SelectableTextDesign;
  hierarchical?: "primary" | "secondary" | "tertiary" | "quaternary" | "quinary";
  color?: Color;
  alignment?: SelectableTextAlignment;
  onLinkPress?: (event: { nativeEvent: { url: string } }) => void;
};
