import type { CodeBlockNode } from "@/api/markdown";
import { fg, flexLeading, fontStyle, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { MarkdownSurface } from "../../surface";
import { Divider, HStack, ScrollView, Text, VStack } from "@expo/ui/swift-ui";
import {
  fixedSize,
  frame,
  layoutPriority,
  multilineTextAlignment,
  padding,
  scrollIndicators,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";

type MarkdownCodeBlockProps = {
  node: CodeBlockNode;
};

export function MarkdownCodeBlock({ node }: MarkdownCodeBlockProps) {
  const { t } = useTranslation();
  const language = node.language;

  return (
    <MarkdownSurface spacing="lg">
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[frame({ maxWidth: Infinity, alignment: "leading" })]}
      >
        <HStack
          alignment="center"
          spacing={space.sm}
          modifiers={[
            flexLeading,
            frame({ maxWidth: Infinity, alignment: "leading" }),
          ]}
        >
          <Text
            modifiers={[
              fontStyle(
                "subheadline",
                language ? { weight: "medium" } : undefined,
              ),
              language ? fg.primary : fg.secondary,
              flexLeading,
              layoutPriority(1),
            ]}
          >
            {language ?? t("markdown.codeNoLanguage")}
          </Text>
        </HStack>
        <Divider />
      </VStack>
      <ScrollView
        axes="horizontal"
        showsIndicators
        modifiers={[
          frame({ maxWidth: Infinity }),
          fixedSize({ horizontal: false, vertical: true }),
          scrollIndicators("visible", "horizontal"),
        ]}
      >
        <VStack
          alignment="leading"
          spacing={0}
          modifiers={[padding({ bottom: space.md })]}
        >
          <Text
            modifiers={[
              fontStyle("subheadline", { design: "monospaced" }),
              multilineTextAlignment("leading"),
              fixedSize({ horizontal: true, vertical: true }),
              textSelection(true),
            ]}
          >
            {node.content.replace(/\n$/, "")}
          </Text>
        </VStack>
      </ScrollView>
    </MarkdownSurface>
  );
}
