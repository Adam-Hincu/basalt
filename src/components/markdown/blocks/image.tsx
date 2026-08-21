import { color, fontStyle } from "@/constants/tokens";
import { MdCaptioned, MdSurface } from "../shared";
import { Image } from "@expo/ui/swift-ui";

export function MdImage({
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
    <MdCaptioned alignment="center" caption={caption}>
      <MdSurface
        alignment="center"
        label={alt}
        inset={{ x: "lg", y: "xxxl" }}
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
      </MdSurface>
    </MdCaptioned>
  );
}
