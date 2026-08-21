import { flexLeading, space } from "@/constants/tokens";
import { VStack } from "@expo/ui/swift-ui";
import type { ReactNode } from "react";

export function MdListFrame({ children }: { children: ReactNode }) {
  return (
    <VStack alignment="leading" spacing={space.sm} modifiers={[flexLeading]}>
      {children}
    </VStack>
  );
}
