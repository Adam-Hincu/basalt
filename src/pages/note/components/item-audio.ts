import type { LibraryItem } from "@/library";
import { outcomes } from "@/placeholder/outcomes";
import { usesSampleData } from "@/placeholder/sample-data";
import { useStore } from "@/store";
import type { AudioSource } from "expo-audio";
import { File } from "expo-file-system";
import { useMemo } from "react";

const sample = require("@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/audio.wav");

export type ItemAudio = {
  /** Null once the file is gone from this iPhone. */
  source: AudioSource | null;
  /** Only for the development tools: shows this whatever the player does. */
  pretend?: "loading" | "failed";
};

function sourceOf(uri: string | undefined): AudioSource | null {
  // The samples share one. Others were recorded on another iPhone.
  if (!uri) return usesSampleData ? sample : null;
  try {
    return new File(uri).exists ? { uri } : null;
  } catch {
    return null;
  }
}

/** A recording's own audio. */
export function useItemAudio({ audioUri }: LibraryItem): ItemAudio {
  const outcome = useStore(outcomes, ({ audio }) => audio);
  const source = useMemo(() => sourceOf(audioUri), [audioUri]);

  switch (outcome) {
    case "missing":
      return { source: null };
    case "waits":
      return { source, pretend: "loading" };
    case "fails":
      return { source, pretend: "failed" };
    default:
      return { source };
  }
}
