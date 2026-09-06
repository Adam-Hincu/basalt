import { fg, wrapText } from "@/constants/tokens";
import { SelectableText } from "@/components/ui/selectable-text";
import { Text } from "@expo/ui/swift-ui";
import { useMarkdownRender } from "./context";

type TextModifiers = Parameters<typeof Text>[0]["modifiers"];

export type MarkdownTextProps = {
  children: string;
  markdownEnabled?: boolean;
  /** When false, size to content so table cells can measure column width. */
  wrap?: boolean;
  modifiers?: TextModifiers;
};

/**
 * Markdown body text. Uses native range selection when `Markdown` is
 * rendered with `selectable`.
 */
export function MarkdownText({
  children,
  markdownEnabled = false,
  wrap = true,
  modifiers,
}: MarkdownTextProps) {
  const { selectable, onLinkPress } = useMarkdownRender();
  const extras: TextModifiers = [
    ...(wrap ? wrapText : []),
    ...(modifiers ?? [fg.primary]),
  ];

  if (selectable) {
    return (
      <SelectableText
        markdownEnabled={markdownEnabled}
        wrap={wrap}
        onLinkPress={onLinkPress}
        modifiers={extras}
      >
        {children}
      </SelectableText>
    );
  }

  return (
    <Text markdownEnabled={markdownEnabled} modifiers={extras}>
      {children}
    </Text>
  );
}
