import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  color,
  hostStyle,
  recordControl,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Host, HStack, Image, Spacer, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  frame,
  glassEffect,
  interactiveDismissDisabled,
  labelStyle,
  presentationDetents,
} from "@expo/ui/swift-ui/modifiers";
import { createContext, use, useEffect, useState } from "react";

/** Opens the record sheet, which the drawer layout presents. */
export const RecordSheetContext = createContext<() => void>(() => {});

export function useOpenRecordSheet() {
  return use(RecordSheetContext);
}

type RecordSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
};

const recordGlass = [
  buttonStyle("plain"),
  labelStyle("iconOnly"),
  frame({ width: recordControl.size, height: recordControl.size }),
  glassEffect({
    glass: { variant: "regular", interactive: true },
    shape: "circle",
  }),
] as const;

/** Medium, non-dismissible sheet opened by a record button. */
export function RecordSheet({
  isPresented,
  onIsPresentedChange,
}: RecordSheetProps) {
  const { t } = useTranslation();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!isPresented) {
      setPaused(false);
    }
  }, [isPresented]);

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
          <HStack spacing={space.xxl} alignment="center">
            <Button
              onPress={() => setPaused((value) => !value)}
              modifiers={[
                ...recordGlass,
                accessibilityLabel(
                  paused ? t("compose.play") : t("compose.pause"),
                ),
              ]}
            >
              <Image
                systemName={paused ? "play.fill" : "pause.fill"}
                size={recordControl.icon}
              />
            </Button>
            <Button
              onPress={() => onIsPresentedChange(false)}
              modifiers={[
                ...recordGlass,
                accessibilityLabel(t("compose.stop")),
              ]}
            >
              <Image systemName="stop.fill" size={recordControl.icon} />
            </Button>
          </HStack>
          <Spacer />
        </VStack>
      </BottomSheet>
    </Host>
  );
}
