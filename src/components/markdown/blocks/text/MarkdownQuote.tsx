import {
  flexLeading,
  markdownQuote,
  pad,
  space,
  squircle,
} from "@/constants/tokens";
import { HStack, Spacer, VStack } from "@expo/ui/swift-ui";
import { background, frame } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

type MarkdownQuoteProps = {
  children: ReactNode;
};

export function MarkdownQuote({ children }: MarkdownQuoteProps) {
  return (
    <HStack alignment="top" spacing={space.sm} modifiers={[flexLeading]}>
      <VStack
        modifiers={[
          frame({ width: space.xs, maxHeight: Infinity }),
          background(markdownQuote.bar, squircle("control")),
        ]}
      >
        <Spacer />
      </VStack>
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[flexLeading, pad.y("xs")]}
      >
        {children}
      </VStack>
    </HStack>
  );
}
