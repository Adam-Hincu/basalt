import { AppState } from "react-native";

import { notifyNoteCatalogChanged } from "./note-catalog-events";
import { enforceNoteRetention } from "./recordings";

async function runNoteRetention(): Promise<void> {
  try {
    const result = await enforceNoteRetention();
    if (result.trashedIds.length > 0 || result.deletedIds.length > 0) {
      notifyNoteCatalogChanged();
    }
  } catch (error) {
    console.warn("[notes] Failed to enforce retention", error);
  }
}

/**
 * Re-runs trash/delete retention when the app comes to the foreground.
 * The first pass happens as part of the catalog read on launch.
 */
export function bootstrapNoteRetention(): () => void {
  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      void runNoteRetention();
    }
  });

  return () => {
    subscription.remove();
  };
}
