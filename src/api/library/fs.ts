import { copy, create, exists, read, update } from "@/api/files";
import type { FileResult, FileTarget } from "@/api/files";
import draftMeta from "@/pages/shared/placeholder-data/drafts/01K4H8K6P1Q8R4S7T2V5W9X3/meta.json";
import draftsIndex from "@/pages/shared/placeholder-data/drafts/index.json";
import noteEmptyMeta from "@/pages/shared/placeholder-data/notes/01K4H8K4N9P6Q2R5S8T1V3W7/meta.json";
import noteReviewMeta from "@/pages/shared/placeholder-data/notes/01K4H8K2M7N3P5Q8R1S4T6V9/meta.json";
import notesIndex from "@/pages/shared/placeholder-data/notes/index.json";
import trashDraftMeta from "@/pages/shared/placeholder-data/trash/drafts/01K4H7J5K1M4N8P2Q6R0S3T7/meta.json";
import trashNoteMeta from "@/pages/shared/placeholder-data/trash/notes/01K4H7J3K8M2N6P0Q4R8S1T5/meta.json";
import trashIndex from "@/pages/shared/placeholder-data/trash/index.json";
import { Asset } from "expo-asset";

import {
  audioPath,
  contentPath,
  indexPath,
  metaPath,
  recordPath,
} from "./paths";
import type {
  LibraryIndex,
  LibraryIndexItem,
  LibraryItem,
  LibraryOrigin,
  RecordMeta,
} from "./types";

const ROOT = "document" as const;

const SEED_JSON: readonly { path: string; data: unknown }[] = [
  { path: indexPath("notes"), data: notesIndex },
  { path: indexPath("drafts"), data: draftsIndex },
  { path: indexPath("trash"), data: trashIndex },
  {
    path: metaPath(recordPath("notes", "01K4H8K2M7N3P5Q8R1S4T6V9")),
    data: noteReviewMeta,
  },
  {
    path: metaPath(recordPath("notes", "01K4H8K4N9P6Q2R5S8T1V3W7")),
    data: noteEmptyMeta,
  },
  {
    path: metaPath(recordPath("drafts", "01K4H8K6P1Q8R4S7T2V5W9X3")),
    data: draftMeta,
  },
  {
    path: metaPath(recordPath("trash", "01K4H7J3K8M2N6P0Q4R8S1T5", "notes")),
    data: trashNoteMeta,
  },
  {
    path: metaPath(recordPath("trash", "01K4H7J5K1M4N8P2Q6R0S3T7", "drafts")),
    data: trashDraftMeta,
  },
];

const SEED_ASSETS: readonly { path: string; asset: number }[] = [
  {
    path: contentPath(recordPath("notes", "01K4H8K2M7N3P5Q8R1S4T6V9")),
    asset: require("@/pages/shared/placeholder-data/notes/01K4H8K2M7N3P5Q8R1S4T6V9/content.md"),
  },
  {
    path: contentPath(recordPath("notes", "01K4H8K4N9P6Q2R5S8T1V3W7")),
    asset: require("@/pages/shared/placeholder-data/notes/01K4H8K4N9P6Q2R5S8T1V3W7/content.md"),
  },
  {
    path: contentPath(recordPath("trash", "01K4H7J3K8M2N6P0Q4R8S1T5", "notes")),
    asset: require("@/pages/shared/placeholder-data/trash/notes/01K4H7J3K8M2N6P0Q4R8S1T5/content.md"),
  },
  {
    path: audioPath(recordPath("notes", "01K4H8K2M7N3P5Q8R1S4T6V9"), "audio.wav"),
    asset: require("@/pages/shared/placeholder-data/notes/01K4H8K2M7N3P5Q8R1S4T6V9/audio.wav"),
  },
  {
    path: audioPath(recordPath("notes", "01K4H8K4N9P6Q2R5S8T1V3W7"), "audio.wav"),
    asset: require("@/pages/shared/placeholder-data/notes/01K4H8K4N9P6Q2R5S8T1V3W7/audio.wav"),
  },
  {
    path: audioPath(recordPath("drafts", "01K4H8K6P1Q8R4S7T2V5W9X3"), "audio.wav"),
    asset: require("@/pages/shared/placeholder-data/drafts/01K4H8K6P1Q8R4S7T2V5W9X3/audio.wav"),
  },
  {
    path: audioPath(
      recordPath("trash", "01K4H7J3K8M2N6P0Q4R8S1T5", "notes"),
      "audio.wav",
    ),
    asset: require("@/pages/shared/placeholder-data/trash/notes/01K4H7J3K8M2N6P0Q4R8S1T5/audio.wav"),
  },
  {
    path: audioPath(
      recordPath("trash", "01K4H7J5K1M4N8P2Q6R0S3T7", "drafts"),
      "audio.wav",
    ),
    asset: require("@/pages/shared/placeholder-data/trash/drafts/01K4H7J5K1M4N8P2Q6R0S3T7/audio.wav"),
  },
];

let seeded: Promise<void> | null = null;

function target(path: string): FileTarget {
  return { root: ROOT, path };
}

function parentPath(path: string): string {
  const parts = path.split("/");
  parts.pop();
  return parts.join("/");
}

async function writeText(
  path: string,
  contents: string,
): Promise<FileResult<unknown>> {
  const file = target(path);
  const found = await exists(file);
  if (found.ok && found.data.exists && found.data.kind === "file") {
    return update({ target: file, contents });
  }
  return create({
    target: file,
    kind: "file",
    contents,
    intermediates: true,
  });
}

async function writeAsset(
  path: string,
  moduleId: number,
): Promise<FileResult<unknown>> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  if (!asset.localUri) {
    return {
      ok: false,
      error: {
        code: "not-found",
        message: `Bundled asset for '${path}' has no local URI`,
        path,
      },
    };
  }

  const folder = parentPath(path);
  if (folder) {
    const dir = target(folder);
    const found = await exists(dir);
    if (!found.ok || !found.data.exists) {
      await create({
        target: dir,
        kind: "directory",
        intermediates: true,
      });
    }
  }

  return copy({
    from: { uri: asset.localUri },
    to: target(path),
    overwrite: true,
  });
}

async function seed(): Promise<void> {
  if (!seeded) {
    seeded = (async () => {
      if (!__DEV__) {
        const ready = await exists(target(indexPath("notes")));
        if (ready.ok && ready.data.exists) return;
      }

      for (const file of SEED_JSON) {
        await writeText(file.path, `${JSON.stringify(file.data, null, 2)}\n`);
      }
      for (const file of SEED_ASSETS) {
        await writeAsset(file.path, file.asset);
      }
    })();
  }

  await seeded;
}

async function readText(path: string): Promise<string | null> {
  const found = await exists(target(path));
  if (!found.ok || !found.data.exists || found.data.kind !== "file") {
    return null;
  }

  const file = await read({ target: target(path), encoding: "utf8" });
  if (!file.ok || file.data.encoding !== "utf8") {
    return null;
  }

  return file.data.text;
}

async function readIndex(
  shelf: "notes" | "drafts" | "trash",
): Promise<readonly LibraryIndexItem[]> {
  await seed();
  const text = await readText(indexPath(shelf));
  if (text == null) return [];

  const parsed = JSON.parse(text) as LibraryIndex;
  return parsed.items ?? [];
}

async function readRecord(
  shelf: LibraryOrigin,
  id: string,
): Promise<LibraryItem | null> {
  const directory = recordPath(shelf, id);
  const text = await readText(metaPath(directory));
  if (text == null) return null;

  const meta = JSON.parse(text) as RecordMeta;
  const markdown =
    shelf === "drafts"
      ? null
      : ((await readText(contentPath(directory))) ?? "");
  const audio = await exists(target(audioPath(directory, meta.audio)));
  if (!audio.ok || !audio.data.exists) return null;

  return {
    id: meta.id,
    shelf,
    title: meta.title,
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    pinned: Boolean(meta.pinned),
    markdown,
    audio: { uri: audio.data.uri },
  };
}

export async function listNotes(): Promise<readonly LibraryIndexItem[]> {
  return readIndex("notes");
}

export async function listDrafts(): Promise<readonly LibraryIndexItem[]> {
  return readIndex("drafts");
}

export async function listTrash(): Promise<readonly LibraryIndexItem[]> {
  return readIndex("trash");
}

export async function getItem(id: string): Promise<LibraryItem | null> {
  await seed();
  return (await readRecord("notes", id)) ?? (await readRecord("drafts", id));
}
