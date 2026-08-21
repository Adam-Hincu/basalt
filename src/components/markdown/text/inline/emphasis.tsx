import { Text } from "@expo/ui/swift-ui";
import { italic } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdEmphasis({ children }: { children: ReactNode }) {
  return <Text modifiers={[italic()]}>{children}</Text>;
}
