import {
  getPermission,
  pause,
  requestPermission,
  resume,
  start,
  stop,
  useActiveRecorder,
} from "@/api/record";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  color,
  fontStyle,
  hostStyle,
  recordControl,
  space,
  waveform,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  Host,
  HStack,
  Image,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  contentTransition,
  monospacedDigit,
  buttonStyle,
  frame,
  ignoreSafeArea,
  glassEffect,
  interactiveDismissDisabled,
  labelStyle,
  presentationDetents,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useState } from "react";

import { Waveform } from "../../../modules/waveform";
import { formatElapsed, useElapsed } from "./use-elapsed";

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

/** Medium, non-dismissible sheet opened from the record button. */
export function RecordSheet({
  isPresented,
  onIsPresentedChange,
}: RecordSheetProps) {
  const { t } = useTranslation();
  const [paused, setPaused] = useState(false);
  const recorder = useActiveRecorder();
  const elapsed = useElapsed(recorder, paused, isPresented);

  // Capture for as long as the sheet is up. The record queue runs start and
  // stop in order, so closing mid-start still ends with the mic released.
  useEffect(() => {
    if (!isPresented) {
      setPaused(false);
      return;
    }

    let cancelled = false;
    void (async () => {
      const permission = await getPermission();
      if (permission.ok && permission.data.status === "undetermined") {
        await requestPermission();
      }
      if (!cancelled) {
        await start();
      }
    })();

    return () => {
      cancelled = true;
      void stop();
    };
  }, [isPresented]);

  const togglePaused = async () => {
    const result = paused ? await resume() : await pause();
    if (result.ok) {
      setPaused(!paused);
    }
  };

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
          spacing={0}
          modifiers={[
            frame({ maxWidth: Infinity, maxHeight: Infinity }),
            // Measure the bottom gap from the sheet's edge, like the top one.
            ignoreSafeArea({ edges: "bottom" }),
            presentationDetents(["medium", "large"], { selection: "medium" }),
            interactiveDismissDisabled(),
          ]}
        >
          <Spacer minLength={waveform.minGap} />
          <Text
            modifiers={[
              fontStyle("largeTitle", { weight: "light" }),
              monospacedDigit(),
              contentTransition("numericText"),
              animation(Animation.default, elapsed),
            ]}
          >
            {formatElapsed(elapsed)}
          </Text>
          <Spacer minLength={waveform.minGap} />
          <Waveform
            recorder={recorder}
            paused={paused}
            bar={waveform.bar}
            gap={waveform.gap}
            height={waveform.height}
            tint={waveform.tint}
            track={waveform.track}
          />
          <Spacer minLength={waveform.minGap} />
          <HStack spacing={space.xxl} alignment="center">
            <Button
              onPress={togglePaused}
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
          <Spacer minLength={waveform.minGap} />
        </VStack>
      </BottomSheet>
    </Host>
  );
}
