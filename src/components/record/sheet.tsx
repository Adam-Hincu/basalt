import { color, pad } from "@/constants/tokens";
import { BottomSheet, Group, VStack } from "@expo/ui/swift-ui";
import {
  presentationBackground,
  presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";
import { RecordButton } from "./record-button";
import { StopButton } from "./stop-button";

/**
 * Recording sheet. Fitted to content — a single detent, so it cannot
 * expand or collapse. Drag indicator is hidden. Solid background opts
 * the sheet out of Liquid Glass.
 */
export function RecordSheet() {
  const [isPresented, setIsPresented] = useState(false);

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={setIsPresented}
      fitToContents
      anchor={<RecordButton onPress={() => setIsPresented(true)} />}
    >
      <Group
        modifiers={[
          presentationDragIndicator("hidden"),
          presentationBackground(color.background as string),
        ]}
      >
        <VStack alignment="center" modifiers={[pad.y("lg")]}>
          <StopButton onPress={() => setIsPresented(false)} />
        </VStack>
      </Group>
    </BottomSheet>
  );
}
