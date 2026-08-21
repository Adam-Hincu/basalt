import { fg, fontStyle } from "@/constants/tokens";
import { Text } from "@expo/ui/swift-ui";

export function MdCaption({ children }: { children: string }) {
  return (
    <Text modifiers={[fontStyle("caption"), fg.secondary]}>{children}</Text>
  );
}
