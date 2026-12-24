import { addUserInteractionListener } from "expo-widgets";

import { startActivityRuntime } from "./activity";
import { stop } from "./stop";
import { STOP_TARGET } from "./targets";

let started = false;

/** The Live Activity, and its stop button. `generation` goes on with the job. */
export function startRecovery() {
  if (started) {
    return;
  }
  started = true;

  startActivityRuntime();
  addUserInteractionListener((event) => {
    if (event.target === STOP_TARGET) {
      void stop();
    }
  });
}
