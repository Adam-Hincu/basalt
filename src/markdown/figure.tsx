import { color, fontStyle, insetGroupedSurface, pad, space } from "@/constants/tokens";
import { MdCaption } from "@/markdown/text";
import { Image, VStack } from "@expo/ui/swift-ui";
import { accessibilityLabel, frame } from "@expo/ui/swift-ui/modifiers";

export function MdFigure({
  systemName = "photo",
  uiImage,
  alt,
  caption,
}: {
  systemName?: "photo" | "photo.fill" | "photo.on.rectangle";
  uiImage?: string;
  alt: string;
  caption?: string;
}) {
  return (
    <VStack
      alignment="center"
      spacing={space.sm}
      modifiers={[frame({ maxWidth: Infinity })]}
    >
      <VStack
        modifiers={[
          ...insetGroupedSurface(),
          frame({ maxWidth: Infinity }),
          accessibilityLabel(alt),
        ]}
      >
        <VStack
          modifiers={[
            pad.y("xxxl"),
            pad.x("lg"),
            frame({ maxWidth: Infinity }),
          ]}
        >
          {uiImage ? (
            <Image uiImage={uiImage} modifiers={[fontStyle("largeTitle")]} />
          ) : (
            <Image
              systemName={systemName}
              color={color.secondaryLabel}
              modifiers={[fontStyle("largeTitle")]}
            />
          )}
        </VStack>
      </VStack>
      {caption ? <MdCaption>{caption}</MdCaption> : null}
    </VStack>
  );
}
