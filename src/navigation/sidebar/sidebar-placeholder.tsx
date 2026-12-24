import { placeholderBar, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Capsule, HStack, Spacer, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityLabel,
  foregroundStyle,
  frame,
  padding,
} from "@expo/ui/swift-ui/modifiers";

/** Bars in place of the rows, the first time the library loads. */
export function SidebarPlaceholder({
  widths,
}: {
  widths: readonly number[];
}) {
  const { t } = useTranslation();

  return (
    <VStack
      alignment="leading"
      spacing={0}
      modifiers={[
        accessibilityElement("ignore"),
        accessibilityLabel(t("sidebar.loading")),
      ]}
    >
      {widths.map((width) => (
        <HStack
          key={width}
          modifiers={[
            padding({ horizontal: sidebar.rowInset }),
            frame({ minHeight: sidebar.row }),
          ]}
        >
          <Capsule
            modifiers={[
              foregroundStyle(placeholderBar.fill),
              frame({ width, height: placeholderBar.height }),
            ]}
          />
          <Spacer />
        </HStack>
      ))}
    </VStack>
  );
}
