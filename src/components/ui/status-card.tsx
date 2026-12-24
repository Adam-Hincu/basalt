import {
  color,
  fg,
  flexLeading,
  fontStyle,
  insetGroupedSurface,
  space,
  statusCard,
  wrapText,
} from "@/constants/tokens";
import {
  HStack,
  Image,
  ProgressView,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  animation,
  Animation,
  contentTransition,
  frame,
  monospacedDigit,
  padding,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps, ReactNode } from "react";

import { Spinner } from "./spinner";

export type StatusCardProps = {
  /** An SF Symbol, or a spinner while something goes on. */
  icon?: ComponentProps<typeof Image>["systemName"] | "spinner";
  title: string;
  description?: string;
  /** Plain text for the title, where the card is a short remark. */
  quiet?: boolean;
  /** 0 to 1. Draws a bar under the text. */
  progress?: number;
  /** One control at the end. */
  children?: ReactNode;
};

const iconFrame = frame({ width: statusCard.iconWidth });

/** What goes on right now, or what went wrong, in place of a button or player. */
export function StatusCard({
  icon,
  title,
  description,
  quiet = false,
  progress,
  children,
}: StatusCardProps) {
  return (
    <VStack
      alignment="leading"
      spacing={statusCard.progressGap}
      modifiers={[
        flexLeading,
        padding({
          vertical: children ? statusCard.tightPadding : statusCard.padding,
          leading: statusCard.padding,
          trailing: children ? statusCard.tightPadding : statusCard.padding,
        }),
        ...insetGroupedSurface(),
      ]}
    >
      <HStack spacing={statusCard.gap} modifiers={[flexLeading]}>
        {icon === "spinner" ? (
          <Spinner label={title} modifiers={[iconFrame]} />
        ) : icon ? (
          <Image
            systemName={icon}
            size={statusCard.icon}
            color={color.secondaryLabel}
            modifiers={[iconFrame]}
          />
        ) : null}
        <VStack
          alignment="leading"
          spacing={space.xxs}
          modifiers={[flexLeading, accessibilityElement("combine")]}
        >
          <Text modifiers={[fontStyle(quiet ? "body" : "headline"), fg.primary, ...wrapText]}>
            {title}
          </Text>
          {description ? (
            <Text
              modifiers={[
                fontStyle("subheadline"),
                fg.secondary,
                monospacedDigit(),
                contentTransition("numericText"),
                animation(Animation.default, progress ?? 0),
                ...wrapText,
              ]}
            >
              {description}
            </Text>
          ) : null}
        </VStack>
        {children}
      </HStack>
      {progress === undefined ? null : (
        <ProgressView
          value={progress}
          modifiers={[
            progressViewStyle("linear"),
            animation(Animation.default, progress),
            padding({
              trailing: children
                ? statusCard.padding - statusCard.tightPadding
                : 0,
              bottom: children
                ? statusCard.padding - statusCard.tightPadding
                : 0,
            }),
          ]}
        />
      )}
    </VStack>
  );
}
