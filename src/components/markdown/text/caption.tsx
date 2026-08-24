import { mdCaption } from "../shared/styles";
import { Text } from "@expo/ui/swift-ui";

export function MdCaption({ children }: { children: string }) {
  return <Text modifiers={[...mdCaption]}>{children}</Text>;
}
