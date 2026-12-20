import { BottomSheet } from "@/components/ui/bottom-sheet";
import { NavigationStack } from "@/components/ui/navigation-stack";
import { fg } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { notes } from "@/api/notes";
import { notifyWarning } from "@/haptics";
import { NotesListView, noteActions, useNoteItems } from "@/pages/shared/notes-list";
import { Button, ConfirmationDialog, Text } from "@expo/ui/swift-ui";
import {
  buttonStyle,
  disabled,
  labelStyle,
  presentationDetents,
} from "@expo/ui/swift-ui/modifiers";
import { useState, type ReactNode } from "react";

const actions = noteActions("trash");

/** Shared trash list — used inside the trash sheet. */
export function TrashPage() {
  const { t } = useTranslation();
  const items = useNoteItems("trash");

  return (
    <NotesListView
      items={items}
      {...actions}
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
  const items = useNoteItems("trash");
  const [confirming, setConfirming] = useState(false);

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
            <ConfirmationDialog
              title={t("trash.deleteAllTitle")}
              isPresented={confirming}
              onIsPresentedChange={setConfirming}
              titleVisibility="visible"
            >
              <ConfirmationDialog.Trigger>
                <Button
                  label={t("trash.deleteAll")}
                  systemImage="minus.circle"
                  role="destructive"
                  onPress={() => {
                    if (items.length > 0) {
                      notifyWarning();
                      setConfirming(true);
                    }
                  }}
                  modifiers={[
                    labelStyle("iconOnly"),
                    buttonStyle("plain"),
                    fg.destructive,
                    disabled(items.length === 0),
                  ]}
                />
              </ConfirmationDialog.Trigger>
              <ConfirmationDialog.Actions>
                <Button
                  role="destructive"
                  label={t("trash.deleteAllConfirm")}
                  onPress={() => {
                    setConfirming(false);
                    notes.emptyTrash();
                  }}
                />
                <Button role="cancel" label={t("actions.cancel")} onPress={() => setConfirming(false)} />
              </ConfirmationDialog.Actions>
              <ConfirmationDialog.Message>
                <Text>{t("trash.deleteAllMessage")}</Text>
              </ConfirmationDialog.Message>
            </ConfirmationDialog>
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
