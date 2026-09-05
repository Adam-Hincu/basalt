import draftMeta from "@/pages/shared/placeholder-data/drafts/01K4H8K6P1Q8R4S7T2V5W9X3/meta.json";
import draftsIndex from "@/pages/shared/placeholder-data/drafts/index.json";
import draftAudio from "@/pages/shared/placeholder-data/drafts/01K4H8K6P1Q8R4S7T2V5W9X3/audio.wav";
import noteEmptyContent from "@/pages/shared/placeholder-data/notes/01K4H8K4N9P6Q2R5S8T1V3W7/content.md";
import noteEmptyMeta from "@/pages/shared/placeholder-data/notes/01K4H8K4N9P6Q2R5S8T1V3W7/meta.json";
import noteEmptyAudio from "@/pages/shared/placeholder-data/notes/01K4H8K4N9P6Q2R5S8T1V3W7/audio.wav";
import noteReviewContent from "@/pages/shared/placeholder-data/notes/01K4H8K2M7N3P5Q8R1S4T6V9/content.md";
import noteReviewMeta from "@/pages/shared/placeholder-data/notes/01K4H8K2M7N3P5Q8R1S4T6V9/meta.json";
import noteReviewAudio from "@/pages/shared/placeholder-data/notes/01K4H8K2M7N3P5Q8R1S4T6V9/audio.wav";
import notesIndex from "@/pages/shared/placeholder-data/notes/index.json";
import trashDraftMeta from "@/pages/shared/placeholder-data/trash/drafts/01K4H7J5K1M4N8P2Q6R0S3T7/meta.json";
import trashDraftAudio from "@/pages/shared/placeholder-data/trash/drafts/01K4H7J5K1M4N8P2Q6R0S3T7/audio.wav";
import trashNoteContent from "@/pages/shared/placeholder-data/trash/notes/01K4H7J3K8M2N6P0Q4R8S1T5/content.md";
import trashNoteMeta from "@/pages/shared/placeholder-data/trash/notes/01K4H7J3K8M2N6P0Q4R8S1T5/meta.json";
import trashNoteAudio from "@/pages/shared/placeholder-data/trash/notes/01K4H7J3K8M2N6P0Q4R8S1T5/audio.wav";
import trashIndex from "@/pages/shared/placeholder-data/trash/index.json";
import type { AudioSource } from "expo-audio";

import { audioPath, contentPath, indexPath, metaPath, recordPath } from "./paths";

type DiskEntry =
  | { kind: "json"; value: unknown }
  | { kind: "text"; value: string }
  | { kind: "audio"; value: AudioSource };

const files = new Map<string, DiskEntry>();

function putJson(path: string, value: unknown) {
  files.set(path, { kind: "json", value });
}

function putText(path: string, value: string) {
  files.set(path, { kind: "text", value });
}

function putAudio(path: string, value: AudioSource) {
  files.set(path, { kind: "audio", value });
}

function mountRecord(
  directory: string,
  meta: { audio: string },
  filesForRecord: {
    meta: unknown;
    content?: string;
    audio: AudioSource;
  },
) {
  putJson(metaPath(directory), filesForRecord.meta);
  putAudio(audioPath(directory, meta.audio), filesForRecord.audio);
  if (filesForRecord.content !== undefined) {
    putText(contentPath(directory), filesForRecord.content);
  }
}

putJson(indexPath("notes"), notesIndex);
putJson(indexPath("drafts"), draftsIndex);
putJson(indexPath("trash"), trashIndex);

mountRecord(recordPath("notes", noteReviewMeta.id), noteReviewMeta, {
  meta: noteReviewMeta,
  content: noteReviewContent,
  audio: noteReviewAudio,
});
mountRecord(recordPath("notes", noteEmptyMeta.id), noteEmptyMeta, {
  meta: noteEmptyMeta,
  content: noteEmptyContent,
  audio: noteEmptyAudio,
});
mountRecord(recordPath("drafts", draftMeta.id), draftMeta, {
  meta: draftMeta,
  audio: draftAudio,
});
mountRecord(
  recordPath("trash", trashNoteMeta.id, "notes"),
  trashNoteMeta,
  {
    meta: trashNoteMeta,
    content: trashNoteContent,
    audio: trashNoteAudio,
  },
);
mountRecord(
  recordPath("trash", trashDraftMeta.id, "drafts"),
  trashDraftMeta,
  {
    meta: trashDraftMeta,
    audio: trashDraftAudio,
  },
);

export function exists(path: string): boolean {
  return files.has(path);
}

export function readJson<T>(path: string): T | undefined {
  const file = files.get(path);
  if (file?.kind !== "json") return undefined;
  return file.value as T;
}

export function readText(path: string): string | undefined {
  const file = files.get(path);
  if (file?.kind !== "text") return undefined;
  return file.value;
}

export function readAudio(path: string): AudioSource | undefined {
  const file = files.get(path);
  if (file?.kind !== "audio") return undefined;
  return file.value;
}
