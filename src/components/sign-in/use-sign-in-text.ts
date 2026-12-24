import { useAccount } from "@/account";
import { useTranslation } from "@/i18n";

import type { SignInSheetProps } from "./sign-in-sheet";

export type SignInMoment = "generate" | "chat" | "settings";

const icons = {
  generate: "brain",
  chat: "bubble.left",
  settings: undefined,
} as const;

/** What the sheet says, by what it is for. Different after being signed out. */
export function useSignInText(
  moment: SignInMoment,
): Pick<SignInSheetProps, "title" | "description" | "icon"> {
  const { t } = useTranslation();
  const account = useAccount();

  if (account.status === "expired") {
    return {
      title: t("signIn.expired.title"),
      description:
        moment === "generate"
          ? t("signIn.expired.descriptionRecording")
          : t("signIn.expired.description"),
      icon: "key",
    };
  }
  return {
    title: t(`signIn.${moment}.title`),
    description: t(`signIn.${moment}.description`),
    icon: icons[moment],
  };
}
