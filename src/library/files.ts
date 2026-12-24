import { Directory, File, Paths } from "expo-file-system";

import type { LibraryItem } from "./types";

/** In Documents, so it stays until the app is deleted, and is in backups. */
const libraries = () => new Directory(Paths.document, "library");
const contents = () => new Directory(Paths.document, "library", "notes");
const recordings = () => new Directory(Paths.document, "recordings");

function ensure(directory: Directory) {
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}

function removeQuietly(file: File) {
  try {
    if (file.exists) file.delete();
  } catch (error) {
    console.error("A file could not be deleted", error);
  }
}

/** Writes next to it first: a crash halfway leaves the old one. */
function replace(file: File, text: string) {
  const next = new File(file.parentDirectory, `${file.name}.new`);
  if (!next.exists) next.create();
  next.writeSync(text);
  next.moveSync(file, { overwrite: true });
}

export const libraryFile = {
  read(name: string): unknown {
    try {
      const file = new File(libraries(), `${name}.json`);
      return file.exists ? (JSON.parse(file.textSync()) as unknown) : null;
    } catch (error) {
      console.error("The library could not be read", error);
      return null;
    }
  },
  write(name: string, value: unknown) {
    try {
      replace(
        new File(ensure(libraries()), `${name}.json`),
        JSON.stringify(value),
      );
    } catch (error) {
      console.error("The library could not be saved", error);
    }
  },
  remove(name: string) {
    removeQuietly(new File(libraries(), `${name}.json`));
  },
};

type Generated = Pick<LibraryItem, "id" | "generatedAt">;

/** Named by when it was generated, so newer notes never read an old file. */
const contentFile = ({ id, generatedAt }: Generated) =>
  new File(contents(), `${id}-${Date.parse(generatedAt ?? "") || 0}.md`);

export const noteFile = {
  read(item: Generated): string | null {
    try {
      const file = contentFile(item);
      return file.exists ? file.textSync() : null;
    } catch {
      return null;
    }
  },
  write(item: Generated, markdown: string) {
    ensure(contents());
    replace(contentFile(item), markdown);
  },
};

export const audioName = (uri: string) => uri.split("/").at(-1) ?? "";

export const audioFile = {
  /** Where it is now: the app moves with every update. */
  uri: (name: string) => new File(recordings(), name).uri,
  /** Keeps a recording, which iOS could otherwise delete. Returns its new URI. */
  keep(uri: string, id: string): string {
    try {
      const source = new File(uri);
      const kept = new File(ensure(recordings()), `${id}${source.extension}`);
      source.moveSync(kept);
      return kept.uri;
    } catch (error) {
      console.error("The recording could not be moved", error);
      return uri;
    }
  },
};

/** Its audio and its notes on this iPhone. */
export function removeFiles(item: LibraryItem) {
  if (item.audioUri) removeQuietly(new File(item.audioUri));
  try {
    if (!contents().exists) return;
    for (const file of contents().list()) {
      if (file instanceof File && file.name.startsWith(item.id)) {
        removeQuietly(file);
      }
    }
  } catch (error) {
    console.error("The notes could not be deleted", error);
  }
}
