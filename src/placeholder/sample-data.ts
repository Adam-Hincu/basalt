import { DEVELOPMENT_MODE } from "@/constants/development";
import { Settings } from "react-native";

const KEY = "sampleData";

function wanted() {
  if (!DEVELOPMENT_MODE) return false;
  // Set in the development tools, or with the launch argument `-sampleData yes`.
  if (Settings.get(KEY) === "yes") return true;
  // The states are made of samples.
  return (
    typeof Settings.get("previewState") === "string" ||
    Settings.get("previewSignedIn") === "yes"
  );
}

/**
 * Whether the app shows its samples, with nothing behind them, instead of the
 * account: for tests, screenshots, and the states in the development tools.
 * Stays the same until the app starts again.
 */
export const usesSampleData = wanted();

// An app that a test opens from the Lock Screen starts without its arguments.
if (usesSampleData) Settings.set({ [KEY]: "yes" });

/** From the next start. */
export function setSampleData(next: boolean) {
  Settings.set({ [KEY]: next ? "yes" : "no" });
}
