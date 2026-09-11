import {
  TextReveal,
  textRevealPlayDuration,
} from "@/components/text-reveal";
import { flexLeading, fg, fontStyle, space, wrapText } from "@/constants/tokens";
import { Text, VStack } from "@expo/ui/swift-ui";
import { multilineTextAlignment } from "@expo/ui/swift-ui/modifiers";

const titleStyle = [
  fontStyle("largeTitle", { weight: "bold" }),
  fg.primary,
] as const;

const descriptionStyle = [fontStyle("body"), fg.secondary] as const;

const titleLayout = [
  ...titleStyle,
  multilineTextAlignment("leading"),
  ...wrapText,
] as const;

const descriptionLayout = [
  ...descriptionStyle,
  multilineTextAlignment("leading"),
  ...wrapText,
] as const;

export type NoteHeadingProps = {
  title: string;
  description: string;
  /** Internally split from generated markdown — never list metadata. */
  revealed?: {
    title: string | null;
    description: string | null;
  } | null;
};

export function NoteHeading({
  title,
  description,
  revealed = null,
}: NoteHeadingProps) {
  const revealedTitle = revealed?.title?.trim() || "";
  const revealedDescription = revealed?.description?.trim() || "";
  const descriptionDelay = revealedTitle
    ? textRevealPlayDuration(revealedTitle)
    : 0;
  const visibleDescription = revealed
    ? revealedDescription
    : description.trim();

  return (
    <VStack alignment="leading" spacing={space.xs} modifiers={[flexLeading]}>
      {revealedTitle ? (
        <TextReveal
          text={revealedTitle}
          haptics={false}
          modifiers={[...titleStyle]}
        />
      ) : (
        <Text modifiers={[...titleLayout]}>{title}</Text>
      )}
      {revealedDescription ? (
        <TextReveal
          text={revealedDescription}
          delay={descriptionDelay}
          haptics={false}
          modifiers={[...descriptionStyle]}
        />
      ) : visibleDescription ? (
        <Text modifiers={[...descriptionLayout]}>{visibleDescription}</Text>
      ) : null}
    </VStack>
  );
}

export function noteBodyRevealDelay(revealed?: {
  title: string | null;
  description: string | null;
} | null): number {
  if (!revealed) return 0;
  return (
    textRevealPlayDuration(revealed.title ?? "") +
    textRevealPlayDuration(revealed.description ?? "")
  );
}
