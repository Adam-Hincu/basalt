import { color, fg, fontStyle, wrapText } from "@/constants/tokens";
import { MdListFrame, MdRail } from "../shared";
import {
  Button,
  Image,
  Text,
  useNativeState,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  buttonStyle,
  fixedSize,
  layoutPriority,
  symbolEffect,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, type ReactNode } from "react";
import { scheduleOnUI } from "react-native-worklets";

const checkboxFont = fontStyle("title2");
const checkboxRingFont = fontStyle("title2", { weight: "thin" });
const labelFade = Animation.easeInOut();

export function MdTaskList({ children }: { children: ReactNode }) {
  return <MdListFrame>{children}</MdListFrame>;
}

export function MdTask({
  label,
  isOn,
  onIsOnChange,
}: {
  label: string;
  isOn: boolean;
  onIsOnChange?: (isOn: boolean) => void;
}) {
  // drawOn hides the symbol while isActive is true — invert so checked = visible.
  const checkmarkHidden = useNativeState(!isOn);

  useEffect(() => {
    checkmarkHidden.set(!isOn);
  }, [checkmarkHidden, isOn]);

  return (
    <Button
      onPress={() => {
        const next = !isOn;
        scheduleOnUI(() => {
          "worklet";
          checkmarkHidden.value = !next;
        });
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onIsOnChange?.(next);
      }}
      modifiers={[buttonStyle("plain")]}
    >
      <MdRail
        rail={
          <ZStack modifiers={[fixedSize()]}>
            <Image
              systemName="circle"
              color={color.quaternaryLabel}
              modifiers={[checkboxRingFont]}
            />
            <Image
              systemName="checkmark.circle.fill"
              color={color.tint}
              modifiers={[
                checkboxFont,
                symbolEffect(
                  { effect: "drawOn", scope: "byLayer" },
                  {
                    isActive: checkmarkHidden,
                    options: { repeat: "nonRepeating" },
                  },
                ),
              ]}
            />
          </ZStack>
        }
      >
        <Text
          modifiers={[
            fontStyle("body"),
            ...(isOn ? [fg.secondary] : []),
            animation(labelFade, isOn),
            layoutPriority(1),
            ...wrapText,
          ]}
        >
          {label}
        </Text>
      </MdRail>
    </Button>
  );
}
