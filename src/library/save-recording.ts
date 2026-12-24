import i18n from "@/i18n";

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

/** Keeps a finished recording in the library. Returns its id. */
export function saveRecording({
  uri,
  seconds,
}: {
  uri: string;
  seconds: number;
}) {
  return addRecording({
    title: newTitle(),
    audioUri: uri,
    audioDurationMs: Math.round(seconds * 1000),
  });
}
