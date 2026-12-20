import "@/api/basalt-api";

import { finishAndSave } from "@/api/capture";
import { start as startGeneration } from "@/api/generate";
import { registerBackgroundRefresh } from "@/api/generate/background";
import { sweepAbandoned } from "@/api/record";
import { startRecordingActivity } from "@/api/record/recording-live";

/**
 * Starts everything that must run whether or not a screen is open: resuming a
 * job after a relaunch, filing results into notes, and the recording Live
 * Activity's controls.
 */
sweepAbandoned();
startGeneration();
startRecordingActivity(() => {
  void finishAndSave();
});

void registerBackgroundRefresh();
