import { scrollEdgeEffectHidden } from "@/components/ui/navigation-stack";
import {
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  space,
  wrapText,
} from "@/constants/tokens";
import type { LibraryItem } from "@/library";
import { Host, ScrollView, Text, VStack } from "@expo/ui/swift-ui";
import { padding } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

import { NoteAudioPlayer } from "./audio-player";

const audio = require("@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/audio.wav");

type ItemPageProps = {
  item: LibraryItem;
  /** Room at the end, for something that floats over it. */
  bottomInset?: number;
  /** What comes after the player. */
  children: ReactNode;
};

/** Title, description, and player: the top of every note and recording. */
export function ItemPage({ item, bottomInset = 0, children }: ItemPageProps) {
  const description = item.description.trim();

  return (
    <Host style={hostStyle.screen} seedColor={color.tint}>
      <ScrollView modifiers={[scrollEdgeEffectHidden()]}>
        <VStack
          alignment="leading"
          spacing={space.lg}
          modifiers={[
            flexLeading,
            padding({
              top: space.md,
              horizontal: space.xl,
              bottom: space.xxxl + bottomInset,
            }),
          ]}
        >
          <VStack
            alignment="leading"
            spacing={space.xs}
            modifiers={[flexLeading]}
          >
            <Text
              modifiers={[
                fontStyle("largeTitle", { weight: "bold" }),
                fg.primary,
                ...wrapText,
              ]}
            >
              {item.title}
            </Text>
            {description ? (
              <Text modifiers={[fontStyle("body"), fg.secondary, ...wrapText]}>
                {description}
              </Text>
            ) : null}
          </VStack>
          <NoteAudioPlayer source={audio} durationMs={item.audioDurationMs} />
          {children}
        </VStack>
      </ScrollView>
    </Host>
  );
}
