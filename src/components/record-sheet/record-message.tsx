import {
  QuietButton,
  SheetMessage,
} from "@/components/ui/message-sheet";
import { ProminentButton } from "@/components/ui/prominent-button";
import { messageSheet, waveform } from "@/constants/tokens";
import { Spacer, VStack } from "@expo/ui/swift-ui";
import { frame, padding } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";

type Action = { label: string; onPress: () => void };

/** The record sheet with something to say instead of a recording. */
export function RecordMessage({
  action,
  dismiss,
  ...message
}: ComponentProps<typeof SheetMessage> & {
  action: Action;
  dismiss?: Action;
}) {
  return (
    <VStack
      spacing={0}
      modifiers={[
        frame({ maxWidth: messageSheet.maxWidth, maxHeight: Infinity }),
        padding({ horizontal: messageSheet.paddingX }),
      ]}
    >
      <Spacer minLength={waveform.minGap} />
      <SheetMessage {...message} />
      <Spacer minLength={waveform.minGap} />
      <VStack spacing={messageSheet.textGap}>
        <ProminentButton label={action.label} onPress={action.onPress} />
        {dismiss ? (
          <QuietButton label={dismiss.label} onPress={dismiss.onPress} />
        ) : null}
      </VStack>
      <Spacer minLength={waveform.minGap} />
    </VStack>
  );
}
