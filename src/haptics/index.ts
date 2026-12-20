import * as Haptics from "expo-haptics";
import { AppState } from "react-native";

function foreground() {
  return AppState.currentState === "active";
}

export function tapLight() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

export function tapMedium() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
}

export function selection() {
  void Haptics.selectionAsync().catch(() => undefined);
}

export function notifySuccess() {
  if (!foreground()) return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}

export function notifyError() {
  if (!foreground()) return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
}

export function notifyWarning() {
  if (!foreground()) return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
}
