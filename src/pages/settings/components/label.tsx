import { color, fg, fontStyle } from "@/constants/tokens";
import { Image, Label } from "@expo/ui/swift-ui";
import { foregroundStyle, tint } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";

export type SettingsLabelProps = {
  title: string;
  systemImage: NonNullable<ComponentProps<typeof Image>["systemName"]>;
  /** Brand indigo on the glyph and title. Default is grayscale glyph + primary title. */
  branded?: boolean;
};

/** List-row title with an SF Symbol. */
export function SettingsLabel({
  title,
  systemImage,
  branded = false,
}: SettingsLabelProps) {
  const glyph = branded ? color.tint : color.ios.systemGray;

  return (
    <Label
      title={title}
      icon={
        <Image
          systemName={systemImage}
          color={glyph}
          modifiers={[
            foregroundStyle({ type: "color", color: glyph }),
            tint(glyph),
            fontStyle("body"),
          ]}
        />
      }
      modifiers={[branded ? fg.tint : fg.primary]}
    />
  );
}
