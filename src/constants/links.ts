import * as StoreReview from "expo-store-review";
import * as WebBrowser from "expo-web-browser";
import { Share } from "react-native";

/**
 * Public pages the app links to. A missing URL hides its row, so nothing in
 * Settings leads nowhere.
 */
export const links = {
  website: "https://github.com/Adam-Hincu/basalt",
  help: "https://github.com/Adam-Hincu/basalt/issues",
  privacy: "https://github.com/Adam-Hincu/basalt/blob/master/docs/privacy.md",
  terms: undefined as string | undefined,
} as const;

export function openLink(url: string) {
  return WebBrowser.openBrowserAsync(url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
    dismissButtonStyle: "done",
  }).catch(() => undefined);
}

export function inviteFriend(message: string) {
  return Share.share({ message: `${message} ${links.website}`, url: links.website }).catch(() => undefined);
}

/** True when iOS can show the rating prompt (an App Store or TestFlight build). */
export async function canRate() {
  try {
    return (await StoreReview.isAvailableAsync()) && (await StoreReview.hasAction());
  } catch {
    return false;
  }
}

export function rate() {
  return StoreReview.requestReview().catch(() => undefined);
}
