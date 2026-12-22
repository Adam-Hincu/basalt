import {
  toExpoTextMarkdown,
  type ImageNode,
  type MarkdownInline as InlineNode,
} from "@/api/markdown";
import { color, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  fixedSize,
  foregroundStyle,
  onTapGesture,
  redacted,
  type ModifierConfig,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";

import { MarkdownImage } from "./blocks/image";

/** Takes the lines it needs instead of being cut off. */
const wrapped = [fixedSize({ horizontal: false, vertical: true })];
const highlighted = [foregroundStyle({ type: "color", color: color.warning })];
const hidden = redacted("placeholder");

type Segment = { source: string; highlighted: boolean };

/** What goes on lines of its own. Text runs hold everything in one paragraph. */
type Run =
  | { kind: "text"; segments: Segment[] }
  | { kind: "spoiler"; source: string }
  | { kind: "image"; node: ImageNode };

/**
 * One text view holds a whole run, so it wraps as one paragraph. SwiftUI reads
 * the bold, italic, code, and link markers itself; only a highlight needs a
 * `Text` of its own, joined to the rest. That one has to be a direct child:
 * Expo UI drops components of ours in between.
 */
function toRuns(nodes: readonly InlineNode[]) {
  const runs: Run[] = [];
  let plain: InlineNode[] = [];

  const addText = (source: string, isHighlighted: boolean) => {
    if (!source) return;
    const segment = { source, highlighted: isHighlighted };
    const last = runs.at(-1);
    if (last?.kind === "text") last.segments.push(segment);
    else runs.push({ kind: "text", segments: [segment] });
  };
  const flush = () => {
    addText(toExpoTextMarkdown(plain), false);
    plain = [];
  };

  for (const node of nodes) {
    if (node.type === "Highlight") {
      flush();
      addText(toExpoTextMarkdown(node.children), true);
    } else if (node.type === "Spoiler") {
      flush();
      runs.push({ kind: "spoiler", source: toExpoTextMarkdown(node.children) });
    } else if (node.type === "Image") {
      flush();
      runs.push({ kind: "image", node });
    } else {
      plain.push(node);
    }
  }
  flush();
  return runs;
}

type MarkdownInlinesProps = {
  nodes: readonly InlineNode[];
  /** Replaces the wrapping paragraph's. The font and color are inherited. */
  modifiers?: ModifierConfig[];
};

export function MarkdownInlines({
  nodes,
  modifiers = wrapped,
}: MarkdownInlinesProps) {
  const runs = toRuns(nodes);
  if (runs.length === 0) return null;
  if (runs.length === 1) return <RunView run={runs[0]} modifiers={modifiers} />;

  return (
    <VStack alignment="leading" spacing={space.xs}>
      {runs.map((run, index) => (
        <RunView key={index} run={run} modifiers={modifiers} />
      ))}
    </VStack>
  );
}

function RunView({
  run,
  modifiers,
}: {
  run: Run;
  modifiers: ModifierConfig[];
}) {
  if (run.kind === "image") return <MarkdownImage node={run.node} />;
  if (run.kind === "spoiler") {
    return <MarkdownSpoiler source={run.source} modifiers={modifiers} />;
  }

  const { segments } = run;
  if (segments.length === 1 && !segments[0].highlighted) {
    return (
      <Text markdownEnabled modifiers={modifiers}>
        {segments[0].source}
      </Text>
    );
  }
  return (
    <Text modifiers={modifiers}>
      {segments.map((segment, index) => (
        <Text
          key={index}
          markdownEnabled
          modifiers={segment.highlighted ? highlighted : undefined}
        >
          {segment.source}
        </Text>
      ))}
    </Text>
  );
}

function MarkdownSpoiler({
  source,
  modifiers,
}: {
  source: string;
  modifiers: ModifierConfig[];
}) {
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);

  return (
    <Text
      markdownEnabled
      modifiers={[
        ...modifiers,
        ...(revealed
          ? []
          : [hidden, accessibilityLabel(t("markdown.spoilerShow"))]),
        onTapGesture(() => setRevealed((shown) => !shown)),
      ]}
    >
      {source}
    </Text>
  );
}
