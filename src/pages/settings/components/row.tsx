import { color, fg, fontStyle } from "@/constants/tokens";
import { Button, HStack, Image, Spacer } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { SettingsLabel } from "./label";

export type SettingsRowProps = {
  title: string;
  systemImage: NonNullable<ComponentProps<typeof SettingsLabel>["systemImage"]>;
  /** Brand indigo. Default is an uncolored settings row. */
  branded?: boolean;
  /** Trailing chevron — navigation-style settings row. */
  disclosure?: boolean;
  onPress: () => void;
};

/** Native inset-grouped settings row. */
export function SettingsRow({
  title,
  systemImage,
  branded = false,
  disclosure = false,
  onPress,
}: SettingsRowProps) {
  return (
    <Button
      modifiers={[branded ? fg.tint : fg.primary]}
      onPress={onPress}
    >
      <HStack
        alignment="center"
        modifiers={[frame({ maxWidth: Infinity, alignment: "leading" })]}
      >
        <SettingsLabel
          title={title}
          systemImage={systemImage}
          branded={branded}
        />
        {disclosure ? (
          <>
            <Spacer />
            <Image
              systemName="chevron.right"
              color={color.tertiaryLabel}
              modifiers={[fontStyle("footnote", { weight: "semibold" })]}
            />
          </>
        ) : null}
      </HStack>
    </Button>
  );
}
