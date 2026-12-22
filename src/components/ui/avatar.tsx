import { color } from "@/constants/tokens";
import { Image } from "@expo/ui/swift-ui";
import {
    aspectRatio,
    clipShape,
    frame,
    resizable,
} from "@expo/ui/swift-ui/modifiers";

type AvatarProps = {
  /** Local file URI of a profile photo. Falls back to a person icon when omitted. */
  image?: string;
  /** Edge length. */
  size: number;
};

export function Avatar({ image, size }: AvatarProps) {
  const bounds = frame({ width: size, height: size });

  if (image) {
    return (
      <Image
        uiImage={image}
        modifiers={[
          resizable(),
          aspectRatio({ ratio: 1, contentMode: "fill" }),
          bounds,
          clipShape("circle"),
        ]}
      />
    );
  }

  return (
    <Image
      systemName="person.crop.circle.fill"
      color={color.secondaryLabel}
      size={size}
      modifiers={[bounds]}
    />
  );
}
