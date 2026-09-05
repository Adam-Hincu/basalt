import { listTrash } from "@/api/library";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { NavigationStack } from "@/components/ui/navigation-stack";
import { fg } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
    noteListItemsFromIndex,
    NotesListView,
} from "@/pages/shared/notes-list";
import { Button } from "@expo/ui/swift-ui";
import {
    buttonStyle,
    labelStyle,
    presentationDetents,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

const trash = noteListItemsFromIndex(listTrash());

/** Shared trash list — used inside the trash sheet. */
export function TrashPage() {
  const { t } = useTranslation();

  return (
    <NotesListView
      items={trash}
      trashed
      empty={{
        title: t("trash.empty.title"),
        description: t("trash.empty.description"),
        systemImage: "trash",
      }}
    />
  );
}

type TrashSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
  anchor?: ReactNode;
};

/** Full-height sheet presentation of `TrashPage`. */
export function TrashSheet({
  isPresented,
  onIsPresentedChange,
  anchor,
}: TrashSheetProps) {
  const { t } = useTranslation();

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={onIsPresentedChange}
      anchor={anchor}
    >
      <NavigationStack
        modifiers={[presentationDetents(["large"], { selection: "large" })]}
      >
        <NavigationStack.Header title={t("trash.title")}>
          <NavigationStack.Toolbar placement="topBarLeading">
            <Button
              label={t("trash.deleteAll")}
              systemImage="minus.circle"
              role="destructive"
              onPress={() => {}}
              modifiers={[
                labelStyle("iconOnly"),
                buttonStyle("plain"),
                fg.destructive,
              ]}
            />
          </NavigationStack.Toolbar>
          <NavigationStack.Toolbar placement="topBarTrailing">
            <NavigationStack.CloseButton
              onPress={() => onIsPresentedChange(false)}
            />
          </NavigationStack.Toolbar>
        </NavigationStack.Header>
        <TrashPage />
      </NavigationStack>
    </BottomSheet>
  );
}
