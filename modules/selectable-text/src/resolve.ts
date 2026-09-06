import { createViewModifierEventListener } from "@expo/ui/swift-ui/modifiers";

import type {
  NativeSelectableTextProps,
  SelectableTextProps,
  SelectableTextTypography,
} from "./SelectableText.types";
import { mergeTypography, typographyFromModifiers } from "./typography";

function pickTypography({
  textStyle,
  weight,
  design,
  hierarchical,
  color,
  alignment,
}: SelectableTextTypography): SelectableTextTypography {
  return { textStyle, weight, design, hierarchical, color, alignment };
}

/**
 * Maps the public TypeScript props onto the native view contract.
 * Returns `null` when there is no text to render.
 */
export function resolveNativeSelectableTextProps(
  props: SelectableTextProps,
): NativeSelectableTextProps | null {
  const {
    children,
    text,
    markdownEnabled = false,
    wrap = true,
    modifiers,
    onLinkPress,
    tint,
    ...rest
  } = props;

  const content = text ?? children ?? "";
  if (content.length === 0) return null;

  return {
    ...rest,
    text: content,
    markdownEnabled,
    wrap,
    modifiers,
    tint,
    ...mergeTypography(typographyFromModifiers(modifiers), pickTypography(props)),
    ...(modifiers ? createViewModifierEventListener(modifiers) : undefined),
    onLinkPress: onLinkPress
      ? (event) => {
          onLinkPress(event.nativeEvent.url);
        }
      : undefined,
  };
}
