import * as Haptics from "expo-haptics";

/** Spacing in ms — wide enough that Taptic Engine will not coalesce the taps. */
const CHATTER_AT_MS = [28, 70, 130, 210, 310] as const;

let lastPlayedAt = 0;

/** Heavy grab at t=0, then a light fade. */
export async function playBrakeRattle() {
  const now = Date.now();
  if (now - lastPlayedAt < 700) return;
  lastPlayedAt = now;

  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
  for (const [index, at] of CHATTER_AT_MS.entries()) {
    setTimeout(() => {
      if (index === 0) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        return;
      }
      if (index === 1) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        return;
      }
      void Haptics.selectionAsync();
    }, at);
  }
}
