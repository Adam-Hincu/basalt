import { color, fg, flexLeading, fontStyle, space } from "@/constants/tokens";
import { Button, HStack, Image, Label, Text, VStack } from "@expo/ui/swift-ui";
import {
  buttonStyle,
  fixedSize,
  layoutPriority,
  monospacedDigit,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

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

export function MdTask({
  label,
  isOn,
  onIsOnChange,
}: {
  label: string;
  isOn: boolean;
  onIsOnChange?: (isOn: boolean) => void;
}) {
  return (
    <Button
      onPress={() => onIsOnChange?.(!isOn)}
      modifiers={[buttonStyle("plain")]}
    >
      <Label
        title={label}
        systemImage={isOn ? "checkmark.circle.fill" : "circle"}
        modifiers={[isOn ? fg.tint : fg.secondary, flexLeading]}
      />
    </Button>
  );
}
