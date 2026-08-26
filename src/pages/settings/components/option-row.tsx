import { color, fg, symbols } from "@/constants/tokens";
import { Image, Spacer, Text } from "@expo/ui/swift-ui";
import type { ComponentProps } from "react";

import { ListRowButton } from "@/components/ui/list-row-button";

export type SettingsOptionRowProps = {
  title: string;
  selected: boolean;
  onPress: () => void;
  systemImage?: NonNullable<ComponentProps<typeof Image>["systemName"]>;
};

/** Inset grouped selection row with a brand checkmark when selected. */
export function SettingsOptionRow({
  title,
  selected,
  onPress,
  systemImage,
}: SettingsOptionRowProps) {
  return (
    <ListRowButton onPress={onPress}>
      {systemImage ? (
        <Image
          systemName={systemImage}
          size={symbols.sizeRow}
          color={color.secondaryLabel}
        />
      ) : null}
      <Text modifiers={[fg.primary]}>{title}</Text>
      <Spacer />
      {selected ? (
        <Image
          systemName="checkmark"
          size={symbols.sizeDisclosure}
          color={color.tint}
        />
      ) : null}
    </ListRowButton>
  );
}
