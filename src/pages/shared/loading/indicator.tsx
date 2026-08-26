import { useTranslation } from "@/i18n";
import { ProgressView, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  frame,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";

type Modifiers = NonNullable<ComponentProps<typeof ProgressView>["modifiers"]>;

export type ContentLoadingProps = {
  /** VoiceOver label. Defaults to `list.loading`. */
  label?: string;
  /**
   * Fill the proposed size and center the spinner. Use in screens and sheets.
   * Set false for inline chrome (pagination rows, compact controls).
   */
  fill?: boolean;
  modifiers?: Modifiers;
};

/**
 * Indeterminate activity indicator — Apple’s circular `ProgressView`.
 *
 * Fill mode wraps the spinner in a flexible frame so it stays visible inside
 * a Host, sheet, or `ZStack`. Expo’s circular style has a fixed intrinsic
 * size and otherwise collapses when the parent does not propose a height.
 */
export function ContentLoading({
  label,
  fill = true,
  modifiers,
}: ContentLoadingProps) {
  const { t } = useTranslation();
  const accessibility = accessibilityLabel(label ?? t("list.loading"));

  if (!fill) {
    return (
      <ProgressView
        modifiers={[
          progressViewStyle("circular"),
          accessibility,
          ...(modifiers ?? []),
        ]}
      />
    );
  }

  return (
    <VStack
      alignment="center"
      modifiers={[
        frame({
          maxWidth: Infinity,
          maxHeight: Infinity,
          alignment: "center",
        }),
        ...(modifiers ?? []),
      ]}
    >
      <ProgressView
        modifiers={[progressViewStyle("circular"), accessibility]}
      />
    </VStack>
  );
}
