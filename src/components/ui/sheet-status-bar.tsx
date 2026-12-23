import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";

/** Before iOS 26 the screen behind a full-height sheet shrinks away on black. */
const onBlack =
  Platform.OS === "ios" && Number.parseInt(String(Platform.Version), 10) < 26;

/** Keeps the status bar readable while a full-height sheet is open. */
export function SheetStatusBar() {
  return onBlack ? <StatusBar style="light" animated /> : null;
}
