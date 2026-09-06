import { createViewModifierEventListener } from "@expo/ui/swift-ui/modifiers";
import { requireNativeView } from "expo";

import type {
  NativeSelectableTextProps,
  SelectableTextProps,
} from "./SelectableText.types";
import { typographyFromModifiers } from "./typography";

const NativeSelectableText = requireNativeView<NativeSelectableTextProps>(
  "SelectableText",
  "SelectableTextView",
);

export function SelectableText({
  children,
  text,
  markdownEnabled = false,
  wrap = true,
  modifiers,
  onLinkPress,
}: SelectableTextProps) {
  const content = text ?? children ?? "";
  if (content.length === 0) return null;

  const typography = typographyFromModifiers(modifiers);

  return (
    <NativeSelectableText
      text={content}
      markdownEnabled={markdownEnabled}
      wrap={wrap}
      modifiers={modifiers}
      {...typography}
      {...(modifiers ? createViewModifierEventListener(modifiers) : undefined)}
      onLinkPress={
        onLinkPress
          ? (event) => {
              onLinkPress(event.nativeEvent.url);
            }
          : undefined
      }
    />
  );
}
