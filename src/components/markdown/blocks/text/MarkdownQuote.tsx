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

const bar = [
  frame({ width: space.xs, maxHeight: Infinity }),
  background(markdownQuote.bar, squircle("control")),
];
const content = [flexLeading, pad.y("xs")];

export function MarkdownQuote({ children }: MarkdownQuoteProps) {
  return (
    <HStack alignment="top" spacing={space.sm}>
      <VStack modifiers={bar}>
        <Spacer />
      </VStack>
      <VStack alignment="leading" spacing={space.sm} modifiers={content}>
        {children}
      </VStack>
    </HStack>
  );
}
