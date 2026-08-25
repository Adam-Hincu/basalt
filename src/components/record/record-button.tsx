import { buttonBorder, color, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
    Button,
    Circle,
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

/** Home-screen shutter. Built from the 8-pt grid. */
export const recordButtonOuter = space.xxxl * 2 + space.lg;
/** Scroll clearance so list rows sit above the overlay shutter. */
export const recordButtonClearance = recordButtonOuter + space.lg;
const inset = space.xs + space.xxs;
const recordButtonInner = recordButtonOuter - inset * 2;

export type RecordButtonProps = CommonViewModifierProps & {
  onPress: () => void;
};

/**
 * Large camera shutter — liquid glass orb with a red disc inside.
 */
export function RecordButton({ onPress, modifiers }: RecordButtonProps) {
  const { t } = useTranslation();

  return (
    <Button
      onPress={onPress}
      modifiers={[
        buttonStyle("plain"),
        buttonBorder.circle,
        frame({ width: recordButtonOuter, height: recordButtonOuter }),
        contentShape(shapes.circle()),
        accessibilityLabel(t("home.record")),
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
        <Circle
          modifiers={[
            frame({ width: recordButtonInner, height: recordButtonInner }),
            foregroundStyle(color.destructive),
          ]}
        />
      </ZStack>
    </Button>
  );
}
