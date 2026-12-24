import { DEVELOPMENT_MODE } from "@/constants/development";
import { useEffect } from "react";
import { Settings } from "react-native";

import { isPreviewName, showPreview, signInForPreview } from "./previews";

/** The router has to be there first. */
const DELAY_MS = 500;

/**
 * Starts in a state, for screenshots and tests: with the launch arguments
 * `-previewState <name>`, from `states.json`, and `-previewSignedIn yes`.
 */
export function useLaunchPreview() {
  useEffect(() => {
    if (!DEVELOPMENT_MODE) return;
    if (Settings.get("previewSignedIn") === "yes") signInForPreview();

    const name: unknown = Settings.get("previewState");
    if (!isPreviewName(name)) return;
    const timeout = setTimeout(() => showPreview(name), DELAY_MS);
    return () => clearTimeout(timeout);
  }, []);
}
