import { mdCodeSpan } from "../../shared";
import { Text } from "@expo/ui/swift-ui";

export function MdCodeSpan({ children }: { children: string }) {
  return <Text modifiers={[...mdCodeSpan]}>{children}</Text>;
}
