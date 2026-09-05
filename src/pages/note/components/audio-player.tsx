import {
  color,
  fill,
  flexLeading,
  pad,
  playbackControl,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { ProgressBar } from "@/pages/note/components/progress-bar";
import { Button, HStack, Image, Spacer, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  frame,
  glassEffect,
  labelStyle,
} from "@expo/ui/swift-ui/modifiers";
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioPlayerOptions,
  type AudioSource,
} from "expo-audio";
import { useCallback, useState } from "react";

const SKIP_SECONDS = 10;

const glassControl = [
  buttonStyle("plain"),
  labelStyle("iconOnly"),
  frame({
    width: playbackControl.size,
    height: playbackControl.size,
  }),
  glassEffect({
    glass: { variant: "regular", interactive: true },
    shape: "circle",
  }),
] as const;

export type NoteAudioPlayerProps = {
  source: AudioSource;
  showTimes?: boolean;
  options?: AudioPlayerOptions;
};

export function NoteAudioPlayer({
  source,
  showTimes = true,
  options,
}: NoteAudioPlayerProps) {
  const { t } = useTranslation();
  const player = useAudioPlayer(source, { updateInterval: 100, ...options });
  const status = useAudioPlayerStatus(player);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubValue, setScrubValue] = useState(0);

  const currentTime = isScrubbing ? scrubValue : status.currentTime;

  const togglePlayback = useCallback(() => {
    if (status.playing) {
      player.pause();
      return;
    }

    player.play();
  }, [player, status.playing]);

  const skipBy = useCallback(
    (delta: number) => {
      const next = Math.min(
        Math.max(status.currentTime + delta, 0),
        status.duration || status.currentTime + delta,
      );
      void player.seekTo(next);
    },
    [player, status.currentTime, status.duration],
  );

  const handleValueChange = useCallback((value: number) => {
    setScrubValue(value);
  }, []);

  const handleEditingChanged = useCallback(
    (isEditing: boolean) => {
      setIsScrubbing(isEditing);

      if (!isEditing) {
        void player.seekTo(scrubValue);
      }
    },
    [player, scrubValue],
  );

  return (
    <VStack
      alignment="leading"
      modifiers={[
        flexLeading,
        frame({ minWidth: 0, maxWidth: Infinity }),
        fill(color.secondaryGroupedBackground, "section"),
      ]}
    >
      <VStack
        spacing={space.lg}
        alignment="leading"
        modifiers={[
          flexLeading,
          frame({ minWidth: 0, maxWidth: Infinity }),
          pad.all("lg"),
        ]}
      >
        <ProgressBar
          value={currentTime}
          duration={status.duration}
          showTimes={showTimes}
          onValueChange={handleValueChange}
          onEditingChanged={handleEditingChanged}
        />
        <HStack
          spacing={space.lg}
          alignment="center"
          modifiers={[frame({ minWidth: 0, maxWidth: Infinity })]}
        >
          <Spacer />
          <Button
            onPress={() => skipBy(-SKIP_SECONDS)}
            modifiers={[
              ...glassControl,
              accessibilityLabel(t("note.audioPlayer.skipBack")),
            ]}
          >
            <Image systemName="gobackward.10" size={playbackControl.icon} />
          </Button>
          <Button
            onPress={togglePlayback}
            modifiers={[
              ...glassControl,
              accessibilityLabel(
                status.playing ? t("compose.pause") : t("compose.play"),
              ),
            ]}
          >
            <Image
              systemName={status.playing ? "pause.fill" : "play.fill"}
              size={playbackControl.icon}
            />
          </Button>
          <Button
            onPress={() => skipBy(SKIP_SECONDS)}
            modifiers={[
              ...glassControl,
              accessibilityLabel(t("note.audioPlayer.skipForward")),
            ]}
          >
            <Image systemName="goforward.10" size={playbackControl.icon} />
          </Button>
          <Spacer />
        </HStack>
      </VStack>
    </VStack>
  );
}
