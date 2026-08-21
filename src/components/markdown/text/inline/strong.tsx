import { Text } from "@expo/ui/swift-ui";
import { bold } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdStrong({ children }: { children: ReactNode }) {
  return <Text modifiers={[bold()]}>{children}</Text>;
}
