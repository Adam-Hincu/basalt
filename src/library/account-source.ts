import { currentOwner } from "@/account";
import { getAccess, supabase } from "@/api/supabase";

import { audioFile, audioName, libraryFile, noteFile, removeFiles } from "./files";
import {
  applyChange,
  mergeItems,
  newestFirst,
  queueChange,
  type Pending,
  type PendingChange,
  type SyncedField,
  type SyncedItem,
} from "./sync";
import type { LibraryItem, LibrarySource } from "./types";

/** Recordings made while nobody is signed in. */
const NOBODY = "local";
const PAGE = 1000;
const TITLE_MAX = 500;
const DESCRIPTION_MAX = 2000;
/** Something changed while the list was on its way: how often to ask again. */
const LOAD_TRIES = 3;

type Local = { items: readonly LibraryItem[]; pending: Pending };

type Row = {
  id: string;
  kind: LibraryItem["kind"];
  title: string;
  description: string;
  generated_at: string | null;
  recorded_at: string;
  audio_duration_ms: number;
  pinned: boolean;
  trashed: boolean;
};

const COLUMNS =
  "id, kind, title, description, generated_at, recorded_at, audio_duration_ms, pinned, trashed";

type StoredItem = Omit<LibraryItem, "audioUri"> & { audio?: string };

function readLocal(name: string): Local | null {
  const stored = libraryFile.read(name) as {
    items: StoredItem[];
    pending: Pending;
  } | null;
  if (!Array.isArray(stored?.items)) return null;
  return {
    items: stored.items.map(({ audio, ...item }) => ({
      ...item,
      audioUri: audio ? audioFile.uri(audio) : undefined,
    })),
    pending: stored.pending ?? {},
  };
}

function writeLocal(name: string, { items, pending }: Local) {
  libraryFile.write(name, {
    items: items.map(({ audioUri, ...item }): StoredItem => ({
      ...item,
      audio: audioUri ? audioName(audioUri) : undefined,
    })),
    pending,
  });
}

let owner = currentOwner();
const fileName = () => owner ?? NOBODY;
const nothing: Local = { items: [], pending: {} };
let local: Local = nothing;
/** Whether this iPhone ever had this account's list. */
let known = false;

function open() {
  const stored = readLocal(fileName());
  known = stored !== null;
  local = stored ?? nothing;
}

open();
/** Counts what could make a list from the server out of date. */
let revision = 0;

function keep(next: Local) {
  local = next;
  revision += 1;
  writeLocal(fileName(), next);
}

/** Someone signed in or out. What was recorded before signing in comes along. */
export function switchLibrary(next: string | null, deleted?: string) {
  if (next === owner) return;
  const before = { owner, local };
  owner = next;
  revision += 1;
  open();

  if (before.owner === null && before.local.items.length > 0) {
    const pending: Record<string, PendingChange> = { ...local.pending };
    for (const { id } of before.local.items) pending[id] = { type: "add" };
    keep({
      items: [...before.local.items, ...local.items].sort(newestFirst),
      pending,
    });
    libraryFile.remove(NOBODY);
  }
  if (deleted && deleted === before.owner) {
    before.local.items.forEach(removeFiles);
    libraryFile.remove(deleted);
  }
}

const clip = (text: string, max: number) => {
  // PostgreSQL has no NUL, and counts characters like this does.
  const characters = Array.from(text.replaceAll("\u0000", ""));
  return characters.slice(0, max).join("");
};

function valuesOf(item: LibraryItem, fields: readonly SyncedField[]) {
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    if (field === "title") values.title = clip(item.title, TITLE_MAX) || "–";
    else if (field === "description") {
      values.description = clip(item.description, DESCRIPTION_MAX);
    } else if (field === "content") {
      const content = noteFile.read(item);
      if (content === null) continue;
      values.content = content.replaceAll("\u0000", "");
      values.generated_at = item.generatedAt;
    } else values[field] = item[field];
  }
  return values;
}

/** Whether the server has it now. */
async function send(id: string, change: PendingChange): Promise<boolean> {
  const notes = supabase.from("notes");
  const item = local.items.find((other) => other.id === id);

  if (change.type === "delete" || !item) {
    const { error } = await notes.delete().eq("id", id);
    if (error) console.error("A note could not be deleted", error);
    return !error;
  }
  const { error } =
    change.type === "add"
      ? await notes.upsert({
          id,
          recorded_at: item.date,
          audio_duration_ms: Math.max(0, Math.round(item.audioDurationMs)),
          ...valuesOf(item, [
            "title",
            "description",
            "kind",
            "pinned",
            "trashed",
            "content",
          ]),
        })
      : await notes.update(valuesOf(item, change.fields)).eq("id", id);
  if (error) console.error("A note could not be saved", error);
  return !error;
}

let pushing: Promise<void> | null = null;

/** Sends what the server does not know yet. What fails stays for next time. */
export function push(): Promise<void> {
  pushing ??= pushAll().finally(() => {
    pushing = null;
  });
  return pushing;
}

async function pushAll() {
  const sender = owner;
  const failed = new Set<PendingChange>();
  for (;;) {
    const next = Object.entries(local.pending).find(
      ([, change]) => !failed.has(change),
    );
    if (!next || !sender) return;
    const access = await getAccess();
    if (!access.ok || access.userId !== sender || owner !== sender) return;

    const [id, change] = next;
    const sent = await send(id, change).catch(() => false);
    if (owner !== sender) return;
    if (!sent) {
      failed.add(change);
      continue;
    }
    // It may have changed again meanwhile, and then goes out again.
    if (local.pending[id] === change) {
      const { [id]: _sent, ...pending } = local.pending;
      keep({ ...local, pending });
    } else revision += 1;
  }
}

async function fetchItems(): Promise<SyncedItem[] | null> {
  const items: SyncedItem[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("notes")
      .select(COLUMNS)
      .order("recorded_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1)
      .overrideTypes<Row[], { merge: false }>();
    if (error) {
      console.error("The notes could not be loaded", error);
      return null;
    }
    for (const row of data) {
      items.push({
        id: row.id,
        kind: row.kind,
        title: row.title,
        description: row.description,
        date: new Date(row.recorded_at).toISOString(),
        audioDurationMs: row.audio_duration_ms,
        generatedAt: row.generated_at
          ? new Date(row.generated_at).toISOString()
          : undefined,
        pinned: row.pinned,
        trashed: row.trashed,
      });
    }
    if (data.length < PAGE) return items;
  }
}

/**
 * The account's notes. Every change is kept on this iPhone at once, and sent
 * when there is a connection.
 */
export const accountLibrarySource: LibrarySource = {
  // Nobody signed in means that there is nothing more to wait for.
  saved: () =>
    known || owner === null || local.items.length > 0 ? local.items : null,

  async load() {
    const reader = owner;
    if (!reader) return local.items;

    for (let attempt = 1; attempt <= LOAD_TRIES; attempt += 1) {
      await push();
      const access = await getAccess();
      if (owner !== reader) return local.items;
      if (!access.ok || access.userId !== reader) return null;

      const before = revision;
      const server = await fetchItems().catch(() => null);
      if (owner !== reader) return local.items;
      if (!server) return null;
      if (revision !== before) continue;

      const { items, removed } = mergeItems(local.items, server, local.pending);
      const ids = new Set(items.map(({ id }) => id));
      keep({
        items,
        pending: Object.fromEntries(
          Object.entries(local.pending).filter(
            ([id, change]) => change.type === "delete" || ids.has(id),
          ),
        ),
      });
      removed.forEach(removeFiles);
      return items;
    }
    return local.items;
  },

  async change(change) {
    const before = local.items;
    const items = applyChange(before, change);
    keep({ items, pending: queueChange(local.pending, before, change) });
    if (change.type === "delete" || change.type === "emptyTrash") {
      const left = new Set(items.map(({ id }) => id));
      before.filter(({ id }) => !left.has(id)).forEach(removeFiles);
    }
    void push();
    return true;
  },
};
