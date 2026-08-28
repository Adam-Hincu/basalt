import { BottomSheet } from "@/components/ui/bottom-sheet";
import { color, fg, fontStyle, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
  frame,
  interactiveDismissDisabled,
  multilineTextAlignment,
  presentationDetents,
} from "@expo/ui/swift-ui/modifiers";

type RecordSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
};

/** Medium, non-dismissible sheet opened from the compose tab. */
export function RecordSheet({
  isPresented,
  onIsPresentedChange,
}: RecordSheetProps) {
  const { t } = useTranslation();

  return (
    <Host
      seedColor={color.tint}
      pointerEvents="none"
      style={hostStyle.presentation}
    >
      <BottomSheet
        isPresented={isPresented}
        onIsPresentedChange={onIsPresentedChange}
      >
        <VStack
          alignment="center"
          modifiers={[
            frame({ maxWidth: Infinity, maxHeight: Infinity }),
            presentationDetents(["medium"], { selection: "medium" }),
            interactiveDismissDisabled(),
          ]}
        >
          <Spacer />
          <Text
            modifiers={[
              fontStyle("body"),
              fg.primary,
              multilineTextAlignment("center"),
            ]}
          >
            {t("compose.title")}
          </Text>
          <Spacer />
        </VStack>
      </BottomSheet>
    </Host>
  );
}
