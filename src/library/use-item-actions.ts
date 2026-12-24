import { useTranslation } from "@/i18n";
import { useMemo } from "react";
import { Alert } from "react-native";

import {
  deleteItem,
  emptyTrash,
  recoverItem,
  renameItem,
  setPinned,
  trashItem,
} from "./library";
import type { LibraryItem } from "./types";

/** Changes to an item that say so if they did not get through. */
export function useItemActions() {
  const { t } = useTranslation();

  return useMemo(() => {
    const report = async (
      change: Promise<boolean>,
      title: string,
      message = t("library.changeFailed.message"),
    ) => {
      if (!(await change)) Alert.alert(title, message, [{ text: t("actions.ok") }]);
    };

    return {
      rename: ({ id, kind }: LibraryItem, title: string) =>
        void report(
          renameItem(id, title),
          t(`library.changeFailed.rename.${kind}`),
          t("library.changeFailed.renameMessage"),
        ),
      setPinned: ({ id, kind }: LibraryItem, pinned: boolean) =>
        void report(
          setPinned(id, pinned),
          t(`library.changeFailed.${pinned ? "pin" : "unpin"}.${kind}`),
        ),
      trash: ({ id, kind }: LibraryItem) =>
        void report(trashItem(id), t(`library.changeFailed.delete.${kind}`)),
      recover: ({ id, kind }: LibraryItem) =>
        void report(recoverItem(id), t(`library.changeFailed.recover.${kind}`)),
      delete: ({ id, kind }: LibraryItem) =>
        void report(deleteItem(id), t(`library.changeFailed.delete.${kind}`)),
      emptyTrash: () =>
        void report(emptyTrash(), t("library.changeFailed.emptyTrash")),
    };
  }, [t]);
}
