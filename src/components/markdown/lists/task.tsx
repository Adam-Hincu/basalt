import { color, fg, fontStyle, wrapText } from "@/constants/tokens";
import {
  mdTaskRailFont,
  mdTaskRailSymbolOffset,
  MdListFrame,
  MdRail,
} from "../shared";
import { Button, Image, Overlay, Text, useNativeState, ZStack } from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  buttonStyle,
  contentTransition,
  fixedSize,
  layoutPriority,
  opacity,
  symbolEffect,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, useState, type ReactNode } from "react";
import { scheduleOnUI } from "react-native-worklets";

const taskFadeIn = Animation.easeOut({ duration: 0.12 });
const taskFadeOut = Animation.easeIn({ duration: 0.22 });

function taskFade(checked: boolean) {
  return checked ? taskFadeIn : taskFadeOut;
}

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
  const [pending, setPending] = useState<boolean | null>(null);
  const checked = pending ?? isOn;
  // drawOn hides the symbol while isActive is true — invert so checked = visible.
  const checkmarkHidden = useNativeState(!checked);

  useEffect(() => {
    checkmarkHidden.set(!isOn);
    setPending(null);
  }, [checkmarkHidden, isOn]);

  return (
    <Button
      onPress={() => {
        const next = !checked;
        setPending(next);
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
        alignment="firstTextBaseline"
        rail={
          <Overlay
            alignment="center"
            modifiers={[fixedSize(), mdTaskRailSymbolOffset]}
          >
            <Image
              systemName="circle"
              color={color.quaternaryLabel}
              modifiers={[mdTaskRailFont]}
            />
            <Overlay.Content>
              <Image
                systemName="checkmark.circle.fill"
                color={color.tint}
                modifiers={[
                  mdTaskRailFont,
                  symbolEffect(
                    { effect: "drawOn", scope: "byLayer" },
                    {
                      isActive: checkmarkHidden,
                      options: { repeat: "nonRepeating", speed: 1.35 },
                    },
                  ),
                ]}
              />
            </Overlay.Content>
          </Overlay>
        }
      >
        <ZStack
          alignment="leading"
          modifiers={[
            layoutPriority(1),
            fixedSize({ horizontal: false, vertical: true }),
          ]}
        >
          <Text
            modifiers={[
              fontStyle("body"),
              fg.primary,
              opacity(checked ? 0 : 1),
              contentTransition("opacity"),
              animation(taskFade(checked), checked),
              ...wrapText,
            ]}
          >
            {label}
          </Text>
          <Text
            modifiers={[
              fontStyle("body"),
              fg.secondary,
              opacity(checked ? 1 : 0),
              contentTransition("opacity"),
              animation(taskFade(checked), checked),
              ...wrapText,
            ]}
          >
            {label}
          </Text>
        </ZStack>
      </MdRail>
    </Button>
  );
}
