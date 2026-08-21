import { Text } from "@expo/ui/swift-ui";
import { strikethrough } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdDelete({ children }: { children: ReactNode }) {
  return (
    <Text modifiers={[strikethrough({ isActive: true, pattern: "solid" })]}>
      {children}
    </Text>
  );
}
