import { busyNoteId, cancel, generate, useGenerationProgress } from "@/api/generate";
import type { Note } from "@/api/notes";
import { useAccount } from "@/api/account";
import {
  brandTint,
  buttonBorder,
  color,
  fg,
  flexLeading,
  fontStyle,
  insetGroupedSurface,
  pad,
  space,
  wrapText,
} from "@/constants/tokens";
import { notifyWarning, tapLight, tapMedium } from "@/haptics";
import { useTranslation } from "@/i18n";
import { Button, HStack, Image, Label, ProgressView, Text, VStack } from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  buttonStyle,
  contentTransition,
  controlSize,
  disabled,
  frame,
  multilineTextAlignment,
  progressViewStyle,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter } from "expo-router";
import { useState } from "react";

const fullWidth = frame({ minWidth: 0, maxWidth: Infinity, alignment: "center" });

/** Message key for a failure code, worded for people rather than logs. */
type FailureKey =
  | "generate.error.signedOut"
  | "generate.error.offline"
  | "generate.error.tooLarge"
  | "generate.error.badAudio"
  | "generate.error.busy"
  | "generate.error.missing"
  | "generate.error.server"
  | "generate.error.generic";

function failureKey(code: string): FailureKey {
  switch (code) {
    case "SIGNED_OUT":
    case "UNAUTHORIZED":
    case "AUTH":
      return "generate.error.signedOut";
    case "NETWORK":
    case "TIMEOUT":
      return "generate.error.offline";
    case "UPLOAD_TOO_LARGE":
    case "FILE_TOO_LARGE":
      return "generate.error.tooLarge";
    case "FILE_INVALID":
    case "FILE_FAILED":
    case "UNSUPPORTED_MEDIA":
      return "generate.error.badAudio";
    case "BUSY":
      return "generate.error.busy";
    case "NOT_FOUND":
      return "generate.error.missing";
    case "GEMINI_ERROR":
      return "generate.error.server";
    default:
      return "generate.error.generic";
  }
}

export function GeneratePanel({ note }: { note: Note }) {
  const { t } = useTranslation();
  const router = useRouter();
  const account = useAccount();
  const progress = useGenerationProgress(note.id);
  const [starting, setStarting] = useState(false);
  const generation = note.generation;
  const running = generation?.state === "running" || starting || progress != null;
  const busyElsewhere = !running && busyNoteId() != null && busyNoteId() !== note.id;

  const start = async () => {
    if (!account.connected) {
      notifyWarning();
      router.push("/settings/account");
      return;
    }
    tapMedium();
    setStarting(true);
    try {
      await generate(note.id);
    } finally {
      setStarting(false);
    }
  };

  if (running) {
    const fraction = progress?.fraction ?? 0.02;
    const phase =
      progress?.phase === "upload"
        ? t("generate.phase.upload", { percent: Math.round((progress.upload ?? 0) * 100) })
        : progress?.phase === "process"
          ? t("generate.phase.process")
          : progress?.phase === "queue"
            ? t("generate.phase.queue")
            : t("generate.phase.starting");
    return (
      <VStack
        alignment="leading"
        spacing={space.md}
        modifiers={[flexLeading, pad.all("lg"), ...insetGroupedSurface("sheet")]}
      >
        <HStack spacing={space.sm} alignment="center" modifiers={[flexLeading]}>
          <ProgressView modifiers={[progressViewStyle("circular"), controlSize("small")]} />
          <Text modifiers={[fontStyle("headline"), fg.primary, contentTransition("opacity")]}>{phase}</Text>
        </HStack>
        <ProgressView
          value={fraction}
          modifiers={[progressViewStyle("linear"), brandTint, animation(Animation.easeInOut({ duration: 0.4 }), fraction)]}
        />
        <Text modifiers={[fontStyle("footnote"), fg.secondary, multilineTextAlignment("leading"), ...wrapText]}>
          {t("generate.background")}
        </Text>
        <Button
          onPress={() => {
            tapLight();
            void cancel(note.id);
          }}
          modifiers={[buttonStyle("bordered"), controlSize("regular"), tint(color.destructive), buttonBorder.capsule]}
        >
          <Text>{t("generate.cancel")}</Text>
        </Button>
      </VStack>
    );
  }

  const failed = generation?.state === "failed" ? generation : null;

  return (
    <VStack alignment="leading" spacing={space.md} modifiers={[flexLeading, frame({ minWidth: 0, maxWidth: Infinity })]}>
      {failed ? (
        <HStack
          spacing={space.md}
          alignment="top"
          modifiers={[flexLeading, pad.all("lg"), ...insetGroupedSurface("sheet")]}
        >
          <Image systemName="exclamationmark.circle.fill" color={color.warning} modifiers={[fontStyle("title3")]} />
          <VStack alignment="leading" spacing={space.xxs} modifiers={[flexLeading]}>
            <Text modifiers={[fontStyle("headline"), fg.primary]}>{t("generate.failedTitle")}</Text>
            <Text modifiers={[fontStyle("subheadline"), fg.secondary, multilineTextAlignment("leading"), ...wrapText]}>
              {t(failureKey(failed.code))}
            </Text>
          </VStack>
        </HStack>
      ) : null}
      <Button
        onPress={() => void start()}
        modifiers={[
          buttonStyle("borderedProminent"),
          controlSize("large"),
          brandTint,
          buttonBorder.automatic,
          disabled(busyElsewhere),
        ]}
      >
        <Label
          title={
            !account.connected
              ? t("generate.signInToGenerate")
              : failed
                ? t("actions.retry")
                : t("note.generateNotes")
          }
          systemImage={!account.connected ? "person.crop.circle" : failed ? "arrow.clockwise" : "brain"}
          modifiers={[fullWidth]}
        />
      </Button>
      {busyElsewhere ? (
        <Text modifiers={[fontStyle("footnote"), fg.secondary, ...wrapText]}>{t("generate.error.busy")}</Text>
      ) : null}
    </VStack>
  );
}
