import { capsule, color, fontStyle, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, HStack, Image, ProgressView, Text, ZStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  disabled,
  foregroundStyle,
  frame,
  glassEffect,
  opacity,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";
import { Color } from "expo-router";

export type SummarizeButtonProps = {
  onPress: () => void;
  pending?: boolean;
};

export function SummarizeButton({
  onPress,
  pending = false,
}: SummarizeButtonProps) {
  const { t } = useTranslation();

  return (
    <Button
      onPress={() => {
        if (pending) {
          return;
        }
        onPress();
      }}
      modifiers={[
        buttonStyle("plain"),
        frame({ maxWidth: Infinity }),
        contentShape(capsule),
        disabled(pending),
        accessibilityLabel(
          pending ? t("note.generatingNotes") : t("note.generateNotes"),
        ),
      ]}
    >
      <HStack
        spacing={space.sm}
        alignment="center"
        modifiers={[
          frame({ maxWidth: Infinity, alignment: "center" }),
          pad.x("lg"),
          pad.y("md"),
          glassEffect({
            glass: {
              variant: "regular",
              interactive: !pending,
              tint: color.tint,
            },
            shape: "capsule",
          }),
        ]}
      >
        <ZStack modifiers={[frame({ width: space.lg, height: space.lg })]}>
          <Image
            systemName="sparkles"
            color={Color.ios.white}
            modifiers={[fontStyle("headline"), opacity(pending ? 0 : 1)]}
          />
          <ProgressView
            modifiers={[
              progressViewStyle("circular"),
              frame({ width: space.lg, height: space.lg }),
              opacity(pending ? 1 : 0),
            ]}
          />
        </ZStack>
        <Text
          modifiers={[
            fontStyle("headline"),
            foregroundStyle({ type: "color", color: Color.ios.white }),
          ]}
        >
          {pending ? t("note.generatingNotes") : t("note.generateNotes")}
        </Text>
      </HStack>
    </Button>
  );
}
