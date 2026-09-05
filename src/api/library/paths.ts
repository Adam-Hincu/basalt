import type { LibraryOrigin, LibraryShelf } from "./types";

/**
 * Document-directory layout the library will use on device.
 *
 * {document}/
 *   notes/index.json
 *   notes/{id}/meta.json
 *   notes/{id}/content.md
 *   notes/{id}/{audio}
 *   drafts/index.json
 *   drafts/{id}/meta.json
 *   drafts/{id}/{audio}
 *   trash/index.json
 *   trash/notes/{id}/…
 *   trash/drafts/{id}/…
 */
export const FILE = {
  index: "index.json",
  meta: "meta.json",
  content: "content.md",
} as const;

export function indexPath(shelf: LibraryShelf): string {
  return `${shelf}/${FILE.index}`;
}

export function recordPath(
  shelf: Exclude<LibraryShelf, "trash">,
  id: string,
): string;
export function recordPath(
  shelf: "trash",
  id: string,
  origin: LibraryOrigin,
): string;
export function recordPath(
  shelf: LibraryShelf,
  id: string,
  origin?: LibraryOrigin,
): string {
  if (shelf === "trash") {
    return `trash/${origin}/${id}`;
  }

  return `${shelf}/${id}`;
}

export function metaPath(directory: string): string {
  return `${directory}/${FILE.meta}`;
}

export function contentPath(directory: string): string {
  return `${directory}/${FILE.content}`;
}

export function audioPath(directory: string, filename: string): string {
  return `${directory}/${filename}`;
}
