import { avatar, color } from "@/constants/tokens";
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
  /** Edge length. Defaults to the navigation-bar avatar size. */
  size?: number;
};

export function Avatar({ image, size = avatar.size }: AvatarProps) {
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
