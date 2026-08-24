import { pad, space } from "@/constants/tokens";
import { mdLinkTint } from "../shared";
import { ScrollView, VStack } from "@expo/ui/swift-ui";
import { frame, textSelection } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdDocument({ children }: { children: ReactNode }) {
  return (
    <ScrollView>
      <VStack
        alignment="leading"
        spacing={space.lg}
        modifiers={[
          pad.x("lg"),
          pad.y("lg"),
          frame({ maxWidth: Infinity, alignment: "leading" }),
          textSelection(true),
          mdLinkTint,
        ]}
      >
        {children}
      </VStack>
    </ScrollView>
  );
}
