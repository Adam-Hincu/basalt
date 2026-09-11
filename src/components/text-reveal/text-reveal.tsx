import { parse } from "@/api/markdown";
import { Markdown } from "@/components/markdown";
import {
  flexLeading,
  fg,
  fontStyle,
  space,
  wrapText,
} from "@/constants/tokens";
import { Group, Rectangle, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  blur,
  frame,
  geometryGroup,
  multilineTextAlignment,
  offset,
  opacity,
} from "@expo/ui/swift-ui/modifiers";
import { playBrakeRattle } from "@/haptics";
import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { prepareTextReveal, TEXT_REVEAL_STAGGER } from "./prepare";

type TextModifiers = NonNullable<ComponentProps<typeof Text>["modifiers"]>;

export type TextRevealProps = {
  /** Any string — including markdown. Prepared before the first animated frame. */
  text: string;
  /**
   * When true, uses the shared Markdown renderer. Default false so plain copy
   * is never reinterpreted.
   */
  markdown?: boolean;
  /** Plays after layout is committed. Default true. */
  playing?: boolean;
  /** Rattle as soon as playback is requested. Default true. */
  haptics?: boolean;
  /** Applied to every plain-text line, after the built-in type style. */
  modifiers?: TextModifiers;
};

/** Launch at speed, then settle — no ease-in, no bounce. */
const REVEAL_MOTION = {
  duration: 0.52,
  bounce: 0,
  initialVelocity: 2.2,
} as const;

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

export function TextReveal({
  text,
  markdown = false,
  playing = true,
  haptics = true,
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
    : (prepared?.lineCount ?? 0);
  const playKey = `${markdown ? "md" : "t"}:${text}`;
  const [armedKey, setArmedKey] = useState<string | null>(null);
  const active = playing && armedKey === playKey;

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
          animation(revealAnimation(), active),
          geometryGroup(),
        ]}
        blockChrome={(index) =>
          revealChrome(active, index * TEXT_REVEAL_STAGGER)
        }
      />
    );
  }

  return (
    <VStack
      alignment="leading"
      spacing={space.sm}
      modifiers={[
        flexLeading,
        accessibilityLabel(text),
        blur(active ? 0 : space.sm),
        animation(revealAnimation(), active),
        geometryGroup(),
      ]}
    >
      {prepared?.lines.map((line, lineIndex) => {
        if (line.kind === "break") {
          return (
            <Rectangle
              key={`break-${lineIndex}`}
              modifiers={[
                frame({ height: space.md, maxWidth: Infinity }),
                opacity(0),
              ]}
            />
          );
        }

        return (
          <Group
            key={`line-${lineIndex}`}
            modifiers={revealChrome(active, line.delay)}
          >
            <Text
              modifiers={[
                ...wrapText,
                multilineTextAlignment("leading"),
                fontStyle("body"),
                fg.primary,
                ...(modifiers ?? []),
              ]}
            >
              {line.text}
            </Text>
          </Group>
        );
      })}
    </VStack>
  );
}
