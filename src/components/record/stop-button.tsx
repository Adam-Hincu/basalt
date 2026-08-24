import { buttonBorder, color, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  ProgressView,
  RoundedRectangle,
  ZStack,
  type CommonViewModifierProps,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  buttonStyle,
  contentShape,
  disabled,
  foregroundStyle,
  frame,
  glassEffect,
  opacity,
  progressViewStyle,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { recordButtonOuter } from "./record-button";

/** Smaller than the record disc; roundness is 1/4 of the side (Live Activity too). */
const stopGlyph = space.xxxl + space.sm;
const stopGlyphRadius = stopGlyph / 4;
const glyphCrossfade = Animation.easeInOut({ duration: 0.22 });

export type StopButtonProps = CommonViewModifierProps & {
  onPress: () => void;
  /** Replaces the stop glyph with a spinner while the take is finalized. */
  saving?: boolean;
};

/**
 * Recording stop shutter — same chrome as RecordButton, rounded-square glyph.
 */
export function StopButton({
  onPress,
  saving = false,
  modifiers,
}: StopButtonProps) {
  const { t } = useTranslation();

  return (
    <Button
      onPress={() => {
        if (saving) {
          return;
        }
        onPress();
      }}
      modifiers={[
        buttonStyle("plain"),
        buttonBorder.circle,
        frame({ width: recordButtonOuter, height: recordButtonOuter }),
        contentShape(shapes.circle()),
        disabled(saving),
        accessibilityLabel(saving ? t("record.saving") : t("record.stop")),
        ...(modifiers ?? []),
      ]}
    >
      <ZStack
        modifiers={[
          frame({ width: recordButtonOuter, height: recordButtonOuter }),
          glassEffect({
            glass: { variant: "regular", interactive: !saving },
            shape: "circle",
          }),
        ]}
      >
        <RoundedRectangle
          cornerRadius={stopGlyphRadius}
          modifiers={[
            frame({ width: stopGlyph, height: stopGlyph }),
            foregroundStyle(color.destructive),
            opacity(saving ? 0 : 1),
            animation(glyphCrossfade, saving),
          ]}
        />
        <ProgressView
          modifiers={[
            progressViewStyle("circular"),
            frame({ width: stopGlyph, height: stopGlyph }),
            opacity(saving ? 1 : 0),
            animation(glyphCrossfade, saving),
          ]}
        />
      </ZStack>
    </Button>
  );
}
