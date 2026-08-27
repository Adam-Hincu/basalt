import { subscribeNoteCatalog } from "@/api/audio/note-catalog-events";
import { MediaGenerationError } from "@/api/gemini/errors";
import {
    consumeGenerationFailure,
    saveGenerationFailure,
} from "@/api/gemini/generation-failures";
import { enqueueNoteGeneration } from "@/api/gemini/note-generation";
import { isNoteGenerationPending } from "@/api/gemini/runtime-state";
import { File } from "expo-file-system";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { noteAudioUri } from "../notes";
import type { Note } from "../types";

function audioMetaForNote(note: Note): { uri: string; sizeBytes: number } | null {
  const uri = noteAudioUri(note);
  if (!uri) {
    return null;
  }

  const file = new File(uri);
  if (!file.exists || file.size <= 0) {
    return null;
  }

  return { uri, sizeBytes: file.size };
}

export function useNoteSummarize(note: Note) {
  const [isPending, setIsPending] = useState(() =>
    isNoteGenerationPending(note.id),
  );

  const refresh = useCallback(() => {
    setIsPending(isNoteGenerationPending(note.id));
  }, [note.id]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    return subscribeNoteCatalog(refresh);
  }, [refresh]);

  useEffect(() => {
    if (!isPending) {
      return;
    }

    refresh();
    const intervalId = setInterval(refresh, 2_000);
    return () => {
      clearInterval(intervalId);
    };
  }, [isPending, refresh]);

  const summarize = useCallback(() => {
    if (isPending || note.hasMarkdown || note.markdown?.trim()) {
      return;
    }

    const meta = audioMetaForNote(note);
    if (!meta) {
      saveGenerationFailure(
        note.id,
        new MediaGenerationError(
          "upload_failed",
          "The recording file is missing",
          { retryable: false },
        ),
      );
      refresh();
      return;
    }

    consumeGenerationFailure(note.id);
    enqueueNoteGeneration({
      noteId: note.id,
      audioUri: meta.uri,
      sizeBytes: meta.sizeBytes,
      displayName: note["recording-file-name"],
    });
    refresh();
  }, [isPending, note, refresh]);

  return {
    summarize,
    isPending,
    canSummarize:
      audioMetaForNote(note) != null &&
      !note.hasMarkdown &&
      !note.markdown?.trim(),
  };
}
