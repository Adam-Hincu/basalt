import { notes } from "@/api/notes";
import { Asset } from "expo-asset";
import { File, Paths } from "expo-file-system";

import { INTERVIEW } from "./samples/interview";
import { LAUNCH_SYNC } from "./samples/launch-sync";

const SAMPLE_AUDIO = require("@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/audio.wav");

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** A private copy of the sample audio: drafts take ownership of the file. */
async function audioCopy(): Promise<string> {
  const asset = Asset.fromModule(SAMPLE_AUDIO);
  await asset.downloadAsync();
  const source = new File(asset.localUri ?? asset.uri);
  const copy = new File(Paths.cache, `sample-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`);
  source.copySync(copy);
  return copy.uri;
}

async function draft(title: string, at: number, durationMs: number) {
  return notes.createDraft({
    sourceUri: await audioCopy(),
    durationMs,
    mimeType: "audio/wav",
    fileName: "recording.wav",
    title,
    createdAt: new Date(at),
  });
}

/** Fills every list with realistic content, for screenshots and testing. */
export async function addSampleNotes() {
  const now = Date.now();

  const a = await draft("Launch sync", now - 2 * HOUR, 26 * 60 * 1000 + 12_000);
  notes.applyResult(a.id, { text: LAUNCH_SYNC, model: "sample" });
  notes.setPinned(a.id, true);

  const b = await draft("Customer interview", now - DAY - 3 * HOUR, 18 * 60 * 1000 + 40_000);
  notes.applyResult(b.id, { text: INTERVIEW, model: "sample" });

  await draft("Morning Recording", now - 25 * 60 * 1000, 4 * 60 * 1000 + 5_000);
  await draft("Evening Recording", now - 3 * DAY, 47_000);

  const old = await draft("Old grocery list", now - 9 * DAY, 32_000);
  notes.trash(old.id);
}

export function removeAllNotes() {
  for (const note of notes.getSnapshot()) notes.deleteForever(note.id);
}
