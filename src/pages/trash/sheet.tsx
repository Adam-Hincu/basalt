import { useRecording } from "@/api/audio";
import { BottomSheet, sheetChromeClearance } from "@/components/bottom-sheet";
import { useTranslation } from "@/i18n";
import { NotesCatalog, type NoteListItemModel } from "@/pages/shared";
import { Alert, Button, Group, Text } from "@expo/ui/swift-ui";
import {
  buttonStyle,
  frame,
  presentationDetents,
  presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useState } from "react";

export type TrashSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (presented: boolean) => void;
  onOpenNote: (note: NoteListItemModel) => void;
};

type Confirm = { kind: "item"; id: string } | { kind: "all" } | null;

/**
 * Full-height Recently Deleted sheet. Large detent only, no drag indicator.
 * Pinning is off; delete and delete-all both confirm with an alert.
 */
export function TrashSheet({
  isPresented,
  onIsPresentedChange,
  onOpenNote,
}: TrashSheetProps) {
  const { t } = useTranslation();
  const {
    trashNotes,
    trashNotesReady,
    refreshTrash,
    deleteRecording,
    clearTrash,
  } = useRecording();
  const [confirm, setConfirm] = useState<Confirm>(null);
  const canClear = trashNotes.length > 0;

  useEffect(() => {
    if (isPresented) {
      void refreshTrash();
      return;
    }

    setConfirm(null);
  }, [isPresented, refreshTrash]);

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={onIsPresentedChange}
      closeButton
      toolbar={
        canClear ? (
          <Button
            label={t("trash.deleteAll")}
            role="destructive"
            modifiers={[buttonStyle("plain")]}
            onPress={() => setConfirm({ kind: "all" })}
          />
        ) : undefined
      }
      modifiers={[
        presentationDetents(["large"]),
        presentationDragIndicator("hidden"),
      ]}
    >
      <Alert
        title={
          confirm?.kind === "all"
            ? t("trash.deleteAllConfirm")
            : t("trash.deleteConfirm")
        }
        isPresented={confirm != null}
        onIsPresentedChange={(presented) => {
          if (!presented) {
            setConfirm(null);
          }
        }}
      >
        <Alert.Trigger>
          <Group
            modifiers={[
              frame({ maxWidth: Infinity, maxHeight: Infinity }),
            ]}
          >
            <NotesCatalog
              notes={trashNotes}
              ready={trashNotesReady}
              onPress={(note) => {
                onIsPresentedChange(false);
                onOpenNote(note);
              }}
              onDelete={(id) => setConfirm({ kind: "item", id })}
              onRefresh={refreshTrash}
              headerHeight={sheetChromeClearance}
              groupPinned={false}
              allowsFullSwipeDelete={false}
              emptyTitle={t("trash.emptyTitle")}
              emptyDescription={t("trash.emptyDescription")}
              emptySystemImage="trash"
            />
          </Group>
        </Alert.Trigger>
        <Alert.Actions>
          <Button
            label={
              confirm?.kind === "all" ? t("trash.deleteAll") : t("list.delete")
            }
            role="destructive"
            onPress={() => {
              if (confirm?.kind === "all") {
                void clearTrash();
              } else if (confirm?.kind === "item") {
                void deleteRecording(confirm.id);
              }
              setConfirm(null);
            }}
          />
          <Button label={t("trash.cancel")} role="cancel" />
        </Alert.Actions>
        <Alert.Message>
          <Text>
            {confirm?.kind === "all"
              ? t("trash.deleteAllConfirmMessage")
              : t("trash.deleteConfirmMessage")}
          </Text>
        </Alert.Message>
      </Alert>
    </BottomSheet>
  );
}
