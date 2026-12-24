import i18n from "@/i18n";
import { randomUUID } from "expo-crypto";

import { audioFile } from "./files";
import { addRecording, libraryStore } from "./library";

/** "New Recording", or the first number after it that is free. */
function newTitle() {
  const taken = new Set(libraryStore.get().items.map(({ title }) => title));
  let title = i18n.t("record.newTitle");
  for (let number = 2; taken.has(title); number += 1) {
    title = i18n.t("record.newTitleNumbered", { number });
  }
  return title;
}

/** Whether it still has the name it was given, and nobody chose one. */
export function hasDefaultTitle(title: string) {
  const [before, after] = i18n
    .t("record.newTitleNumbered", { number: "\n" })
    .split("\n");
  return (
    title === i18n.t("record.newTitle") ||
    (title.startsWith(before) &&
      title.endsWith(after) &&
      /^\d+$/.test(title.slice(before.length, title.length - after.length)))
  );
}

/** Keeps a finished recording in the library. Returns its id. */
export function saveRecording({
  uri,
  seconds,
}: {
  uri: string;
  seconds: number;
}) {
  const id = randomUUID();
  addRecording({
    id,
    title: newTitle(),
    audioUri: audioFile.keep(uri, id),
    audioDurationMs: Math.round(seconds * 1000),
  });
  return id;
}
