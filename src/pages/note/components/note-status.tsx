import {
  brandTint,
  buttonBorder,
  color,
  fg,
  fontStyle,
  pad,
  space,
  statusIcon,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  Image,
  ProgressView,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  buttonStyle,
  controlSize,
  fixedSize,
  frame,
  multilineTextAlignment,
  progressViewStyle,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

function Status({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <VStack
      alignment="center"
      spacing={space.xxl}
      modifiers={[
        pad.x("xl"),
        pad.y("xxxl"),
        frame({ minWidth: 0, maxWidth: Infinity }),
      ]}
    >
      <VStack alignment="center" spacing={space.md}>
        <VStack modifiers={[frame({ height: statusIcon })]}>{icon}</VStack>
        <VStack alignment="center" spacing={space.xs}>
          <Text
            modifiers={[
              fontStyle("title2", { weight: "bold" }),
              fg.primary,
              multilineTextAlignment("center"),
            ]}
          >
            {title}
          </Text>
          <Text
            modifiers={[
              fontStyle("body"),
              fg.secondary,
              multilineTextAlignment("center"),
              fixedSize({ horizontal: false, vertical: true }),
            ]}
          >
            {description}
          </Text>
        </VStack>
      </VStack>
      {action}
    </VStack>
  );
}

/** A recording without notes yet. */
export function NotAnalyzed({ onGenerate }: { onGenerate: () => void }) {
  const { t } = useTranslation();

  return (
    <Status
      icon={
        <Image
          systemName="square.dashed"
          size={statusIcon}
          color={color.secondaryLabel}
          modifiers={[accessibilityHidden(true)]}
        />
      }
      title={t("note.draft.title")}
      description={t("note.draft.description")}
      action={
        <Button
          label={t("note.generateNotes")}
          onPress={onGenerate}
          modifiers={[
            buttonStyle("borderedProminent"),
            controlSize("large"),
            buttonBorder.capsule,
            brandTint,
          ]}
        />
      }
    />
  );
}

export function Generating({ onStop }: { onStop: () => void }) {
  const { t } = useTranslation();

  return (
    <Status
      icon={
        <ProgressView
          modifiers={[
            progressViewStyle("circular"),
            controlSize("large"),
            frame({ height: statusIcon }),
          ]}
        />
      }
      title={t("note.generating.title")}
      description={t("note.generating.description")}
      action={
        <Button
          label={t("note.generating.stop")}
          onPress={onStop}
          modifiers={[
            buttonStyle("bordered"),
            controlSize("large"),
            buttonBorder.capsule,
            tint(color.label),
          ]}
        />
      }
    />
  );
}
