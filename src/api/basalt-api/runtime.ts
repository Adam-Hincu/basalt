import { AppState } from "react-native";

export function delay(ms: number): Promise<void> {
  if (AppState.currentState !== "active") {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
