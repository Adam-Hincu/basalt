import { color, fg, flexLeading, fontStyle, space, wrapText } from "@/constants/tokens";
import {
    Button,
    HStack,
    Image,
    Text,
    useNativeState,
    VStack,
    ZStack,
} from "@expo/ui/swift-ui";
import {
    animation,
    Animation,
    buttonStyle,
    fixedSize,
    layoutPriority,
    monospacedDigit,
    symbolEffect,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, type ReactNode } from "react";
import { scheduleOnUI } from "react-native-worklets";

export function MdList({ children }: { children: ReactNode }) {
  return (
    <VStack alignment="leading" spacing={space.sm} modifiers={[flexLeading]}>
      {children}
    </VStack>
  );
}

export function MdListItem({
  ordered,
  index,
  children,
}: {
  ordered?: boolean;
  index?: number;
  children: ReactNode;
}) {
  return (
    <HStack
      alignment="firstTextBaseline"
      spacing={space.sm}
      modifiers={[
        flexLeading,
        fixedSize({ horizontal: false, vertical: true }),
      ]}
    >
      {ordered ? (
        <Text modifiers={[fontStyle("body"), fg.secondary, monospacedDigit()]}>
          {`${index ?? 1}.`}
        </Text>
      ) : (
        <Image
          systemName="circle.fill"
          color={color.secondaryLabel}
          modifiers={[fontStyle("caption2")]}
        />
      )}
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[
          flexLeading,
          layoutPriority(1),
          fixedSize({ horizontal: false, vertical: true }),
        ]}
      >
        {children}
      </VStack>
    </HStack>
  );
}

const checkboxFont = fontStyle("title2");
const checkboxRingFont = fontStyle("title2", { weight: "thin" });
const labelFade = Animation.easeInOut();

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
      <HStack
        alignment="firstTextBaseline"
        spacing={space.sm}
        modifiers={[
          flexLeading,
          fixedSize({ horizontal: false, vertical: true }),
        ]}
      >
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
      </HStack>
    </Button>
  );
}
