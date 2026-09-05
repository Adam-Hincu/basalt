import type { FallbackNode, MarkdownFallbackKind } from "@/api/markdown";
import {
  color,
  fg,
  fill,
  flexLeading,
  fontStyle,
  pad,
  space,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { HStack, Image, Text, VStack } from "@expo/ui/swift-ui";

type MarkdownFallbackProps = {
  node: FallbackNode;
};

export function MarkdownFallback({ node }: MarkdownFallbackProps) {
  const { t } = useTranslation();
  const title = fallbackTitle(node.kind, node.language, t);

  return (
    <VStack
      alignment="leading"
      spacing={space.xs}
      modifiers={[
        flexLeading,
        fill(color.secondaryGroupedBackground, "control"),
        pad.all("sm"),
      ]}
    >
      <HStack spacing={space.xs} modifiers={[flexLeading]}>
        <MarkdownFallbackIcon kind={node.kind} />
        <Text modifiers={[fontStyle("caption"), fg.secondary]}>{title}</Text>
      </HStack>
      {node.content.trim().length > 0 ? (
        <Text
          modifiers={[
            fontStyle("callout", { design: "monospaced" }),
            fg.primary,
            ...wrapText,
          ]}
        >
          {node.content}
        </Text>
      ) : null}
    </VStack>
  );
}

export function MarkdownFallbackInline({ node }: MarkdownFallbackProps) {
  return (
    <Text modifiers={[fontStyle("caption", { design: "monospaced" }), fg.secondary]}>
      {node.content}
    </Text>
  );
}

export function MarkdownFallbackIcon({ kind }: { kind: MarkdownFallbackKind }) {
  const name =
    kind === "math"
      ? "x.squareroot"
      : kind === "diagram"
        ? "point.3.connected.trianglepath.dotted"
        : kind === "html"
          ? "chevron.left.forwardslash.chevron.right"
          : "exclamationmark.triangle";
  return <Image systemName={name} color={color.secondaryLabel} />;
}

function fallbackTitle(
  kind: MarkdownFallbackKind,
  language: string | undefined,
  t: ReturnType<typeof useTranslation>["t"],
): string {
  switch (kind) {
    case "html":
      return t("markdown.fallback.html");
    case "frontmatter":
      return t("markdown.fallback.frontmatter");
    case "math":
      return t("markdown.fallback.math");
    case "diagram":
      return t("markdown.fallback.diagram", {
        language: language ?? t("markdown.fallback.diagramGeneric"),
      });
    default:
      return t("markdown.fallback.unknown");
  }
}
