import { buttonBorder, color, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  RoundedRectangle,
  ZStack,
  type CommonViewModifierProps,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  foregroundStyle,
  frame,
  glassEffect,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { recordButtonOuter } from "./record-button";

/** Smaller than the record disc; roundness is 1/4 of the side (Live Activity too). */
const stopGlyph = space.xxxl + space.sm;
const stopGlyphRadius = stopGlyph / 4;

export type StopButtonProps = CommonViewModifierProps & {
  onPress: () => void;
};

/**
 * Recording stop shutter — same chrome as RecordButton, rounded-square glyph.
 */
export function StopButton({ onPress, modifiers }: StopButtonProps) {
  const { t } = useTranslation();

  return (
    <Button
      onPress={onPress}
      modifiers={[
        buttonStyle("plain"),
        buttonBorder.circle,
        frame({ width: recordButtonOuter, height: recordButtonOuter }),
        contentShape(shapes.circle()),
        accessibilityLabel(t("record.stop")),
        ...(modifiers ?? []),
      ]}
    >
      <ZStack
        modifiers={[
          frame({ width: recordButtonOuter, height: recordButtonOuter }),
          glassEffect({
            glass: { variant: "regular", interactive: true },
            shape: "circle",
          }),
        ]}
      >
        <RoundedRectangle
          cornerRadius={stopGlyphRadius}
          modifiers={[
            frame({ width: stopGlyph, height: stopGlyph }),
            foregroundStyle(color.destructive),
          ]}
        />
      </ZStack>
    </Button>
  );
}
