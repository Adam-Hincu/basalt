import { StatusCard, type StatusCardProps } from "@/components/ui/status-card";
import { color, solidGlass, statusCard } from "@/constants/tokens";
import type { Generation } from "@/generation";
import { useTranslation } from "@/i18n";
import { findItem } from "@/library";
import { Button, Image } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";

const problemIcons = {
  general: "exclamationmark.triangle",
  offline: "wifi.slash",
  busy: "clock",
  limit: "clock",
  noSpeech: "waveform",
  file: "exclamationmark.triangle",
} as const;

function useCard(generation: Generation): StatusCardProps {
  const { t } = useTranslation();

  switch (generation.step) {
    case "uploading": {
      const percent = Math.round(generation.progress * 100);
      return {
        title: t("generation.uploading.title"),
        description: t("generation.uploading.description", { percent }),
        progress: generation.progress,
      };
    }
    case "offline": {
      const percent = Math.round(generation.progress * 100);
      return {
        icon: "wifi.slash",
        title: t("generation.offline.title"),
        description: t("generation.offline.description", { percent }),
        progress: generation.progress,
      };
    }
    case "inLine": {
      const title = findItem(generation.behindId)?.title;
      return {
        icon: "clock",
        title: t("generation.inLine.title"),
        description: title
          ? t("generation.inLine.description", { title })
          : t("generation.inLine.descriptionUnnamed"),
      };
    }
    case "failed":
      return {
        icon: problemIcons[generation.problem],
        title: t(`generation.problem.${generation.problem}.title`),
        description: t(`generation.problem.${generation.problem}.description`),
      };
    default:
      return {
        icon: "spinner",
        title: t(`generation.${generation.step}.title`),
        description: t(`generation.${generation.step}.description`),
      };
  }
}

/** Where a recording is on its way to being a note, or why it is not one. */
export function GenerationCard({
  generation,
  onStop,
}: {
  generation: Generation;
  onStop: () => void;
}) {
  const { t } = useTranslation();
  const card = useCard(generation);

  return (
    <StatusCard {...card}>
      {generation.step === "failed" ? null : (
        <Button
          onPress={onStop}
          modifiers={[
            buttonStyle("plain"),
            accessibilityLabel(t("generation.stop")),
          ]}
        >
          <Image
            systemName="stop.fill"
            size={statusCard.controlIcon}
            color={color.label}
            modifiers={[
              frame({ width: statusCard.control, height: statusCard.control }),
              solidGlass("circle", color.tertiaryFill),
              contentShape(shapes.circle()),
            ]}
          />
        </Button>
      )}
    </StatusCard>
  );
}
