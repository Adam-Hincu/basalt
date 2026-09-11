import { parse } from "@/api/markdown";
import { Markdown } from "@/components/markdown";
import {
  flexLeading,
  fg,
  fontStyle,
  space,
  wrapText,
} from "@/constants/tokens";
import { Group, Text, ZStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  blur,
  geometryGroup,
  multilineTextAlignment,
  offset,
  opacity,
} from "@expo/ui/swift-ui/modifiers";
import { playBrakeRattle } from "@/haptics";
import { useEffect, useMemo, useState, type ComponentProps } from "react";
import {
  prepareTextReveal,
  TEXT_REVEAL_STAGGER,
  type TextRevealPiece,
} from "./prepare";

type TextModifiers = NonNullable<ComponentProps<typeof Text>["modifiers"]>;

export type TextRevealProps = {
  /** Any string — including markdown. Prepared before the first animated frame. */
  text: string;
  /**
   * When true, uses the shared Markdown renderer with per-block chrome.
   * Default false: plain copy is revealed word by word and never parsed.
   */
  markdown?: boolean;
  /** Plays after layout is committed. Default true. */
  playing?: boolean;
  /** Rattle as soon as playback is requested. Default true. */
  haptics?: boolean;
  /** Seconds after layout before the first word / block plays. Default 0. */
  delay?: number;
  /**
   * Type style for plain copy (font, color). Wrapping is applied by the
   * reveal — do not pass layout modifiers here.
   */
  modifiers?: TextModifiers;
};

/** Launch at speed, then settle — no ease-in, no bounce. */
const REVEAL_MOTION = {
  duration: 0.52,
  bounce: 0,
  initialVelocity: 2.2,
} as const;

const defaultCopyStyle = [fontStyle("body"), fg.primary] as const;

function revealAnimation(delay = 0) {
  const motion = Animation.interpolatingSpring(REVEAL_MOTION);
  return delay > 0 ? motion.delay(delay) : motion;
}

function afterLayout(callback: () => void) {
  let inner = 0;
  let timeout = 0;
  const outer = requestAnimationFrame(() => {
    inner = requestAnimationFrame(() => {
      timeout = setTimeout(callback, 0);
    });
  });

  return () => {
    cancelAnimationFrame(outer);
    cancelAnimationFrame(inner);
    clearTimeout(timeout);
  };
}

function revealChrome(active: boolean, delay: number) {
  return [
    flexLeading,
    opacity(active ? 1 : 0),
    offset({ y: active ? 0 : space.xs }),
    animation(revealAnimation(delay), active),
    geometryGroup(),
  ] as const;
}

function visiblePrefix(
  pieces: readonly TextRevealPiece[],
  visibleCount: number,
): string {
  let seen = 0;
  let output = "";

  for (const piece of pieces) {
    if (piece.kind === "break") {
      if (seen >= visibleCount) break;
      output += "\n";
      continue;
    }
    if (seen >= visibleCount) break;
    output += piece.text;
    seen += 1;
  }

  return output;
}

function WordReveal({
  text,
  pieces,
  wordCount,
  active,
  delay,
  style,
  label,
}: {
  text: string;
  pieces: readonly TextRevealPiece[];
  wordCount: number;
  active: boolean;
  delay: number;
  style: TextModifiers;
  label: string;
}) {
  const [visibleCount, setVisibleCount] = useState(0);
  const copyModifiers = [
    ...(style ?? []),
    multilineTextAlignment("leading"),
    ...wrapText,
  ] as const;

  useEffect(() => {
    if (!active || wordCount === 0) {
      setVisibleCount(0);
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    const startMs = delay * 1000;

    for (let index = 0; index < wordCount; index += 1) {
      timers.push(
        setTimeout(() => {
          setVisibleCount(index + 1);
        }, startMs + index * TEXT_REVEAL_STAGGER * 1000),
      );
    }

    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
  }, [active, delay, wordCount]);

  return (
    <Group
      modifiers={[
        flexLeading,
        accessibilityLabel(label),
        animation(revealAnimation(), visibleCount),
        geometryGroup(),
      ]}
    >
      <ZStack alignment="topLeading" modifiers={[flexLeading]}>
        <Text modifiers={[...copyModifiers, opacity(0)]}>{text}</Text>
        <Text modifiers={[...copyModifiers]}>
          {visiblePrefix(pieces, visibleCount)}
        </Text>
      </ZStack>
    </Group>
  );
}

export function TextReveal({
  text,
  markdown = false,
  playing = true,
  haptics = true,
  delay = 0,
  modifiers,
}: TextRevealProps) {
  const document = useMemo(
    () => (markdown ? parse(text) : null),
    [markdown, text],
  );
  const prepared = useMemo(
    () => (markdown ? null : prepareTextReveal(text)),
    [markdown, text],
  );
  const itemCount = document
    ? document.tree.children.length
    : (prepared?.wordCount ?? 0);
  const playKey = `${markdown ? "md" : "w"}:${delay}:${text}`;
  const [armedKey, setArmedKey] = useState<string | null>(null);
  const active = playing && armedKey === playKey;
  const copyStyle = modifiers ?? [...defaultCopyStyle];

  useEffect(() => {
    setArmedKey(null);
    if (!playing || itemCount === 0) return;
    return afterLayout(() => setArmedKey(playKey));
  }, [playKey, playing, itemCount]);

  useEffect(() => {
    if (!playing || !haptics || itemCount === 0) return;
    void playBrakeRattle();
  }, [playKey, playing, haptics, itemCount]);

  if (itemCount === 0) return null;

  if (document) {
    return (
      <Markdown
        document={document}
        hosted={false}
        modifiers={[
          accessibilityLabel(text),
          blur(active ? 0 : space.sm),
          animation(revealAnimation(delay), active),
          geometryGroup(),
        ]}
        blockChrome={(index) =>
          revealChrome(active, delay + index * TEXT_REVEAL_STAGGER)
        }
      />
    );
  }

  return (
    <WordReveal
      text={text}
      pieces={prepared?.pieces ?? []}
      wordCount={prepared?.wordCount ?? 0}
      active={active}
      delay={delay}
      style={copyStyle}
      label={text}
    />
  );
}
