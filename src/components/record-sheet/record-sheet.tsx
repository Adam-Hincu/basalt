import { finishAndSave } from "@/api/capture";
import {
  getPermission,
  requestPermission,
  start,
  timerAnchor,
  togglePause,
  useLevels,
  useRecording,
  type MicrophonePermissionStatus,
} from "@/api/record";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  brandTint,
  buttonBorder,
  color,
  fg,
  fontStyle,
  hostStyle,
  recordControl,
  space,
} from "@/constants/tokens";
import { notifyError, notifySuccess, tapLight, tapMedium } from "@/haptics";
import { useTranslation } from "@/i18n";
import {
  Button,
  Capsule,
  ContentUnavailableView,
  Host,
  HStack,
  Image,
  ProgressView,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  buttonStyle,
  contentTransition,
  controlSize,
  disabled,
  foregroundStyle,
  frame,
  glassEffect,
  interactiveDismissDisabled,
  labelStyle,
  monospacedDigit,
  opacity,
  padding,
  presentationDetents,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking } from "react-native";

type RecordSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
};

type Gate =
  | { kind: "checking" }
  | { kind: "ask" }
  | { kind: "denied" }
  | { kind: "failed" }
  | { kind: "saveFailed" }
  | { kind: "ready" };

const recordGlass = [
  buttonStyle("plain"),
  labelStyle("iconOnly"),
  frame({ width: recordControl.size, height: recordControl.size }),
  glassEffect({
    glass: { variant: "regular", interactive: true },
    shape: "circle",
  }),
] as const;


/** Bars are a fixed share of the control size so the sheet scales as one piece. */
const bar = {
  width: space.xs,
  gap: space.xs - space.xxs / 2,
  min: space.xs,
  max: recordControl.size - space.lg,
} as const;

/** Medium, non-dismissible sheet opened from the compose tab. */
export function RecordSheet({
  isPresented,
  onIsPresentedChange,
}: RecordSheetProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const recording = useRecording();
  const [gate, setGate] = useState<Gate>({ kind: "checking" });
  const [notice, setNotice] = useState<string | null>(null);
  const opening = useRef(false);

  const live = recording.phase === "recording" || recording.phase === "paused";
  const paused = recording.phase === "paused";
  const saving = recording.phase === "stopping";

  const begin = useCallback(async () => {
    setNotice(null);
    const started = await start();
    if (started.ok) {
      setGate({ kind: "ready" });
      tapMedium();
      return;
    }
    if (started.error.code === "permission") {
      setGate({ kind: started.error.status === "denied" ? "denied" : "ask" });
      return;
    }
    setGate({ kind: "failed" });
    notifyError();
  }, []);

  const open = useCallback(async () => {
    if (opening.current) return;
    opening.current = true;
    try {
      if (live) {
        setGate({ kind: "ready" });
        return;
      }
      setGate({ kind: "checking" });
      const permission = await getPermission();
      const status: MicrophonePermissionStatus = permission.ok ? permission.data.status : "undetermined";
      if (status === "granted") {
        await begin();
      } else {
        setGate({ kind: status === "denied" ? "denied" : "ask" });
      }
    } finally {
      opening.current = false;
    }
  }, [begin, live]);

  /** Closes the sheet and leaves it ready for the next time. */
  const dismiss = useCallback(() => {
    setNotice(null);
    setGate({ kind: "checking" });
    onIsPresentedChange(false);
  }, [onIsPresentedChange]);

  useEffect(() => {
    if (isPresented) void open();
    // Only react to the sheet opening, not to the recorder changing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresented]);

  // Returning from Settings with access granted.
  useEffect(() => {
    if (!isPresented || gate.kind !== "denied") return;
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") void open();
    });
    return () => sub.remove();
  }, [gate.kind, isPresented, open]);

  // Stopped from the Live Activity while the sheet was open.
  useEffect(() => {
    if (isPresented && gate.kind === "ready" && recording.phase === "idle" && !opening.current) {
      dismiss();
    }
  }, [dismiss, gate.kind, isPresented, recording.phase]);

  const allow = async () => {
    const result = await requestPermission();
    if (result.ok && result.data.granted) {
      await begin();
    } else {
      setGate({ kind: "denied" });
    }
  };

  const done = async () => {
    const saved = await finishAndSave();
    if (saved.ok) {
      notifySuccess();
      dismiss();
      router.push({ pathname: "/note/[id]", params: { id: saved.note.id } });
      return;
    }
    if (saved.reason === "short" || saved.reason === "empty") {
      dismiss();
      return;
    }
    // Stay open and say so; closing silently would look like the note vanished.
    setNotice("error" in saved ? saved.error.message : null);
    setGate({ kind: "saveFailed" });
    notifyError();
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
            padding({ horizontal: space.xl, top: space.xl, bottom: space.lg }),
            presentationDetents(["medium"], { selection: "medium" }),
            // While recording, Stop is the way out; otherwise swipe down to close.
            interactiveDismissDisabled(live || saving),
          ]}
        >
          <Text modifiers={[fontStyle("headline"), fg.primary]}>{t("compose.title")}</Text>

          <Spacer />
          {gate.kind === "ready" || live ? (
            <Recording paused={paused} saving={saving} anchor={timerAnchor(recording)} />
          ) : gate.kind === "checking" ? (
            <VStack spacing={space.md} alignment="center">
              <ProgressView />
              <Text modifiers={[fontStyle("subheadline"), fg.secondary]}>{t("compose.starting")}</Text>
            </VStack>
          ) : gate.kind === "ask" ? (
            <ContentUnavailableView
              title={t("compose.permissionTitle")}
              systemImage="mic.fill"
              description={t("compose.permissionMessage")}
            />
          ) : gate.kind === "denied" ? (
            <ContentUnavailableView
              title={t("compose.permissionTitle")}
              systemImage="mic.slash.fill"
              description={t("compose.permissionDeniedMessage")}
            />
          ) : (
            <ContentUnavailableView
              title={gate.kind === "saveFailed" ? t("compose.saveFailed") : t("compose.startFailed")}
              systemImage="exclamationmark.triangle.fill"
              description={notice ?? undefined}
            />
          )}
          <Spacer />

          {gate.kind === "ready" || live ? (
            <HStack spacing={space.xxl} alignment="center">
              <Button
                onPress={() => {
                  tapLight();
                  void togglePause();
                }}
                modifiers={[
                  ...recordGlass,
                  disabled(saving),
                  accessibilityLabel(paused ? t("compose.resume") : t("compose.pause")),
                ]}
              >
                <Image
                  systemName={paused ? "play.fill" : "pause.fill"}
                  size={recordControl.icon}
                  modifiers={[contentTransition("interpolate"), animation(Animation.spring({ duration: 0.3 }), paused)]}
                />
              </Button>
              <Button
                onPress={() => void done()}
                modifiers={[...recordGlass, disabled(saving), accessibilityLabel(t("compose.stop"))]}
              >
                {saving ? (
                  <ProgressView />
                ) : (
                  <Image systemName="stop.fill" size={recordControl.icon} color={color.destructive} />
                )}
              </Button>
            </HStack>
          ) : gate.kind === "ask" ? (
            <PrimaryAction title={t("compose.permissionAllow")} systemImage="mic.fill" onPress={() => void allow()} />
          ) : gate.kind === "denied" ? (
            <PrimaryAction title={t("compose.openSettings")} systemImage="gear" onPress={() => void Linking.openSettings()} />
          ) : gate.kind === "saveFailed" ? (
            <PrimaryAction title={t("compose.done")} systemImage="checkmark" onPress={dismiss} />
          ) : gate.kind === "failed" ? (
            <PrimaryAction title={t("compose.tryAgain")} systemImage="arrow.clockwise" onPress={() => void begin()} />
          ) : (
            <Spacer />
          )}
        </VStack>
      </BottomSheet>
    </Host>
  );
}


function PrimaryAction({
  title,
  systemImage,
  onPress,
}: {
  title: string;
  systemImage: "mic.fill" | "gear" | "arrow.clockwise" | "checkmark";
  onPress: () => void;
}) {
  return (
    <Button
      onPress={onPress}
      modifiers={[buttonStyle("borderedProminent"), controlSize("large"), brandTint, buttonBorder.capsule]}
    >
      <HStack spacing={space.sm} alignment="center" modifiers={[padding({ horizontal: space.sm })]}>
        <Image systemName={systemImage} />
        <Text>{title}</Text>
      </HStack>
    </Button>
  );
}

function Recording({
  paused,
  saving,
  anchor,
}: {
  paused: boolean;
  saving: boolean;
  anchor: { lower: number; pausedAt: number | null };
}) {
  const dimmed = paused || saving;
  const lower = new Date(anchor.lower);
  const upper = new Date(anchor.lower + 24 * 60 * 60 * 1000);

  return (
    <VStack spacing={space.xxl} alignment="center">
      <Text
        timerInterval={{ lower, upper }}
        countsDown={false}
        pauseTime={anchor.pausedAt != null ? new Date(anchor.pausedAt) : undefined}
        modifiers={[
          fontStyle("largeTitle", { weight: "semibold", design: "rounded" }),
          monospacedDigit(),
          dimmed ? fg.secondary : fg.primary,
          animation(Animation.easeInOut({ duration: 0.25 }), dimmed),
        ]}
      />
      <Waveform paused={dimmed} />
    </VStack>
  );
}

function Waveform({ paused }: { paused: boolean }) {
  const levels = useLevels();
  return (
    <HStack
      spacing={bar.gap}
      alignment="center"
      modifiers={[frame({ height: bar.max }), opacity(paused ? 0.45 : 1), animation(Animation.easeInOut({ duration: 0.25 }), paused)]}
    >
      {levels.map((level, index) => {
        const height = bar.min + (bar.max - bar.min) * level;
        return (
          <Capsule
            key={index}
            modifiers={[
              frame({ width: bar.width, height }),
              foregroundStyle({ type: "color", color: color.tint }),
              animation(Animation.spring({ duration: 0.18 }), height),
            ]}
          />
        );
      })}
    </HStack>
  );
}
