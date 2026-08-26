import { color, fg, symbols } from "@/constants/tokens";
import { Image, Spacer, Text } from "@expo/ui/swift-ui";
import type { ComponentProps } from "react";

import { ListRowButton } from "@/components/ui/list-row-button";

export type SettingsRowProps = {
  title: string;
  systemImage: NonNullable<ComponentProps<typeof Image>["systemName"]>;
  value?: string;
  /** Brand indigo on the row icon. Default is a secondary settings icon. */
  branded?: boolean;
  /** Trailing chevron — navigation-style settings row. */
  disclosure?: boolean;
  onPress: () => void;
};

/** Native inset-grouped settings row. */
export function SettingsRow({
  title,
  systemImage,
  value,
  branded = false,
  disclosure = false,
  onPress,
}: SettingsRowProps) {
  const iconColor = branded ? color.tint : color.secondaryLabel;

  return (
    <ListRowButton onPress={onPress}>
      <Image
        systemName={systemImage}
        size={symbols.sizeRow}
        color={iconColor}
      />
      <Text modifiers={[branded ? fg.tint : fg.primary]}>{title}</Text>
      <Spacer />
      {value ? <Text modifiers={[fg.secondary]}>{value}</Text> : null}
      {disclosure ? (
        <Image
          systemName="chevron.right"
          size={symbols.sizeDisclosure}
          color={color.tertiaryLabel}
        />
      ) : null}
    </ListRowButton>
  );
}
