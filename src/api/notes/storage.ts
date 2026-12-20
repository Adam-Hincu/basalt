import { Directory, File, Paths } from "expo-file-system";

import type { Note, NotesStorage } from "./types";

const META = "meta.json";
const MARKDOWN = "content.md";

/** `Library/Application Support/basalt/notes/{id}/` — private, backed up, never shown in Files. */
function root(): Directory {
  return new Directory(
    Paths.document.parentDirectory,
    "Library",
    "Application Support",
    "basalt",
    "notes",
  );
}

function folder(id: string): Directory {
  if (!/^[A-Za-z0-9-]+$/.test(id)) {
    throw new Error(`Invalid note id '${id}'`);
  }
  return new Directory(root(), id);
}

function ensure(directory: Directory) {
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
}

/** Write to a sibling temp file, then swap it in, so a crash never leaves half a file. */
function writeAtomically(file: File, contents: string) {
  ensure(file.parentDirectory);
  const temp = new File(file.parentDirectory, `.${file.name}.tmp`);
  if (temp.exists) temp.delete();
  temp.create({ overwrite: true });
  temp.write(contents);
  if (file.exists) file.delete();
  temp.moveSync(file);
}

export const fileStorage: NotesStorage = {
  listIds() {
    const directory = root();
    if (!directory.exists) return [];
    return directory
      .list()
      .filter((entry): entry is Directory => entry instanceof Directory)
      .map((entry) => entry.name)
      .filter((name) => /^[A-Za-z0-9-]+$/.test(name));
  },

  readMeta(id) {
    const file = new File(folder(id), META);
    if (!file.exists) return null;
    return JSON.parse(file.textSync()) as unknown;
  },

  writeMeta(note: Note) {
    writeAtomically(new File(folder(note.id), META), JSON.stringify(note));
  },

  readMarkdown(id) {
    const file = new File(folder(id), MARKDOWN);
    return file.exists ? file.textSync() : null;
  },

  writeMarkdown(id, markdown) {
    writeAtomically(new File(folder(id), MARKDOWN), markdown);
  },

  adoptAudio(id, sourceUri, fileName) {
    const directory = folder(id);
    ensure(directory);
    const source = new File(sourceUri);
    if (!source.exists) {
      throw new Error("The recording file is missing");
    }
    const dest = new File(directory, fileName);
    if (dest.exists) dest.delete();
    try {
      source.moveSync(dest);
    } catch {
      // Sources outside our sandbox (bundled assets, picker copies) cannot always move.
      source.copySync(dest);
    }
    return dest.size;
  },

  audioUri(id, fileName) {
    return new File(folder(id), fileName).uri;
  },

  remove(id) {
    const directory = folder(id);
    if (directory.exists) directory.delete();
  },
};
