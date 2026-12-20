import { parseResult } from "./result";
import type { NewDraft, Note, NoteGeneration, NotesStorage } from "./types";

export const TRASH_RETENTION_DAYS = 30;
const DAY_MS = 86_400_000;

type Listener = () => void;

export type NotesStore = ReturnType<typeof createNotesStore>;

/**
 * In-memory index of every note, kept in sync with disk. All reads are
 * synchronous; every mutation writes through to storage and notifies
 * subscribers with a new immutable snapshot.
 */
export function createNotesStore(
  storage: NotesStorage,
  options: { now?: () => Date; newId?: () => string } = {},
) {
  const now = options.now ?? (() => new Date());
  const newId = options.newId ?? uuid;
  const listeners = new Set<Listener>();
  let snapshot: readonly Note[] = [];
  let loaded = false;

  function load() {
    if (loaded) return;
    loaded = true;
    const next: Note[] = [];
    for (const id of safe(() => storage.listIds(), [])) {
      const note = asNote(safe(() => storage.readMeta(id), null), id);
      if (note) next.push(note);
    }
    snapshot = sortNotes(next);
  }

  function emit() {
    for (const listener of [...listeners]) listener();
  }

  function commit(notes: Note[]) {
    snapshot = sortNotes(notes);
    emit();
  }

  function write(note: Note): Note {
    storage.writeMeta(note);
    load();
    const rest = snapshot.filter((item) => item.id !== note.id);
    commit([...rest, note]);
    return note;
  }

  function patch(id: string, change: (note: Note) => Note | null): Note | null {
    load();
    const current = snapshot.find((note) => note.id === id);
    if (!current) return null;
    const next = change(current);
    if (!next || next === current) return current;
    return write({ ...next, updatedAt: now().toISOString() });
  }

  return {
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** Stable reference until the next mutation (for `useSyncExternalStore`). */
    getSnapshot(): readonly Note[] {
      load();
      return snapshot;
    },

    get(id: string): Note | undefined {
      load();
      return snapshot.find((note) => note.id === id);
    },

    reload() {
      loaded = false;
      load();
      emit();
    },

    createDraft(input: NewDraft): Note {
      load();
      const id = newId();
      const createdAt = (input.createdAt ?? now()).toISOString();
      const byteSize = storage.adoptAudio(id, input.sourceUri, input.fileName);
      return write({
        id,
        kind: "draft",
        title: input.title ?? "",
        description: "",
        createdAt,
        updatedAt: createdAt,
        durationMs: Math.max(0, Math.round(input.durationMs)),
        audioFile: input.fileName,
        mimeType: input.mimeType,
        byteSize,
        pinned: false,
      });
    },

    rename(id: string, title: string) {
      const trimmed = title.trim();
      if (!trimmed) return null;
      return patch(id, (note) => (note.title === trimmed ? null : { ...note, title: trimmed }));
    },

    setPinned(id: string, pinned: boolean) {
      return patch(id, (note) =>
        note.pinned === pinned || note.trashedAt ? null : { ...note, pinned },
      );
    },

    trash(id: string) {
      return patch(id, (note) =>
        note.trashedAt
          ? null
          : { ...note, pinned: false, generation: undefined, trashedAt: now().toISOString() },
      );
    },

    recover(id: string) {
      return patch(id, (note) => (note.trashedAt ? { ...note, trashedAt: undefined } : null));
    },

    deleteForever(id: string) {
      load();
      if (!snapshot.some((note) => note.id === id)) return;
      safe(() => storage.remove(id), undefined);
      commit(snapshot.filter((note) => note.id !== id));
    },

    emptyTrash() {
      load();
      const trashed = snapshot.filter((note) => note.trashedAt);
      if (trashed.length === 0) return;
      for (const note of trashed) safe(() => storage.remove(note.id), undefined);
      commit(snapshot.filter((note) => !note.trashedAt));
    },

    /** Deletes trash older than the retention window. */
    purgeExpired(retentionDays = TRASH_RETENTION_DAYS) {
      load();
      const cutoff = now().getTime() - retentionDays * DAY_MS;
      const expired = snapshot.filter(
        (note) => note.trashedAt && new Date(note.trashedAt).getTime() < cutoff,
      );
      if (expired.length === 0) return;
      for (const note of expired) safe(() => storage.remove(note.id), undefined);
      const ids = new Set(expired.map((note) => note.id));
      commit(snapshot.filter((note) => !ids.has(note.id)));
    },

    setGeneration(id: string, generation: NoteGeneration | undefined) {
      return patch(id, (note) => {
        if (!generation && !note.generation) return null;
        return { ...note, generation };
      });
    },

    /** Stores the generated Markdown and turns the draft into a note. */
    applyResult(id: string, result: { text: string; model?: string }) {
      load();
      if (!snapshot.some((note) => note.id === id)) return null;
      const parsed = parseResult(result.text);
      storage.writeMarkdown(id, parsed.body);
      return patch(id, (note) => ({
        ...note,
        kind: "note",
        title: parsed.title || note.title,
        description: parsed.summary,
        generation: undefined,
        model: result.model,
      }));
    },

    readMarkdown(id: string): string | null {
      return safe(() => storage.readMarkdown(id), null);
    },

    audioUri(note: Pick<Note, "id" | "audioFile">): string {
      return storage.audioUri(note.id, note.audioFile);
    },
  };
}

/** Newest first; trash ordering is by deletion time. */
function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function asNote(value: unknown, id: string): Note | null {
  if (typeof value !== "object" || value === null) return null;
  const raw = value as Partial<Note>;
  if (raw.id !== id || (raw.kind !== "draft" && raw.kind !== "note")) return null;
  if (typeof raw.createdAt !== "string" || typeof raw.audioFile !== "string") return null;
  return {
    id,
    kind: raw.kind,
    title: typeof raw.title === "string" ? raw.title : "",
    description: typeof raw.description === "string" ? raw.description : "",
    createdAt: raw.createdAt,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : raw.createdAt,
    durationMs: typeof raw.durationMs === "number" && Number.isFinite(raw.durationMs) ? raw.durationMs : 0,
    audioFile: raw.audioFile,
    mimeType: typeof raw.mimeType === "string" ? raw.mimeType : "audio/mp4",
    byteSize: typeof raw.byteSize === "number" ? raw.byteSize : 0,
    pinned: raw.pinned === true && !raw.trashedAt,
    trashedAt: typeof raw.trashedAt === "string" ? raw.trashedAt : undefined,
    generation: asGeneration(raw.generation),
    model: typeof raw.model === "string" ? raw.model : undefined,
  };
}

function asGeneration(value: unknown): NoteGeneration | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  if (raw.state === "running" && typeof raw.startedAt === "string") {
    return { state: "running", startedAt: raw.startedAt };
  }
  if (raw.state === "failed") {
    return {
      state: "failed",
      code: typeof raw.code === "string" ? raw.code : "UNKNOWN",
      message: typeof raw.message === "string" ? raw.message : "",
      failedAt: typeof raw.failedAt === "string" ? raw.failedAt : new Date(0).toISOString(),
    };
  }
  return undefined;
}

function safe<T>(work: () => T, fallback: T): T {
  try {
    return work();
  } catch {
    return fallback;
  }
}

function uuid(): string {
  const bytes = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
