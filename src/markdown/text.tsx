import { fg, fontStyle, wrapText, type TextStyleName } from "@/constants/tokens";
import type { HeadingDepth } from "@/markdown/syntax";
import { Link, Text } from "@expo/ui/swift-ui";
import {
  bold,
  italic,
  strikethrough,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

const headingStyle: Record<
  HeadingDepth,
  { textStyle: TextStyleName; weight: "bold" | "semibold" | "medium" }
> = {
  1: { textStyle: "largeTitle", weight: "bold" },
  2: { textStyle: "title", weight: "bold" },
  3: { textStyle: "title2", weight: "semibold" },
  4: { textStyle: "title3", weight: "semibold" },
  5: { textStyle: "headline", weight: "semibold" },
  6: { textStyle: "subheadline", weight: "medium" },
};

type TextChildren = { children: ReactNode };

export function MdHeading({
  depth,
  children,
}: {
  depth: HeadingDepth;
  children: string;
}) {
  const { textStyle, weight } = headingStyle[depth];

  return (
    <Text
      markdownEnabled
      modifiers={[fontStyle(textStyle, { weight }), textSelection(true)]}
    >
      {children}
    </Text>
  );
}

export function MdParagraph({ children }: { children: string }) {
  return (
    <Text
      markdownEnabled
      modifiers={[fontStyle("body"), ...wrapText, textSelection(true)]}
    >
      {children}
    </Text>
  );
}

export function MdStrong({ children }: TextChildren) {
  return <Text modifiers={[bold()]}>{children}</Text>;
}

export function MdEmphasis({ children }: TextChildren) {
  return <Text modifiers={[italic()]}>{children}</Text>;
}

export function MdDelete({ children }: TextChildren) {
  return (
    <Text modifiers={[strikethrough({ isActive: true, pattern: "solid" })]}>
      {children}
    </Text>
  );
}

export function MdCodeSpan({ children }: { children: string }) {
  return (
    <Text
      modifiers={[
        fontStyle("callout", { design: "monospaced" }),
        fg.secondary,
      ]}
    >
      {children}
    </Text>
  );
}

export function MdLink({
  destination,
  label,
}: {
  destination: string;
  label: string;
}) {
  return (
    <Link
      label={label}
      destination={destination}
      modifiers={[fontStyle("body"), fg.tint]}
    />
  );
}

export function MdFootnote({
  marker,
  children,
}: {
  marker: string;
  children: string;
}) {
  return (
    <Text
      markdownEnabled
      modifiers={[
        fontStyle("footnote"),
        fg.secondary,
        ...wrapText,
        textSelection(true),
      ]}
    >
      {`${marker} ${children}`}
    </Text>
  );
}

export function MdCaption({ children }: { children: string }) {
  return (
    <Text modifiers={[fontStyle("caption"), fg.secondary]}>{children}</Text>
  );
}
