import { useRecording } from "@/api/audio";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useErrorDialog } from "@/components/ui/error-dialog";
import { color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { NotesCatalog } from "@/pages/shared";
import { Alert, Button, Group, Text } from "@expo/ui/swift-ui";
import {
    frame,
    presentationDetents,
    presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useState } from "react";

export type TrashSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (presented: boolean) => void;
};

type Confirm = { kind: "item"; id: string } | { kind: "all" } | null;

/**
 * Full-height Recently Deleted sheet. Large detent only, no drag indicator.
 * Pinning is off. Leading swipe recovers; delete and delete-all confirm.
 */
export function TrashSheet({
  isPresented,
  onIsPresentedChange,
}: TrashSheetProps) {
  const { t } = useTranslation();
  const {
    trashNotes,
    trashNotesReady,
    refreshTrash,
    deleteRecording,
    clearTrash,
    restoreFromTrash,
  } = useRecording();
  const { present } = useErrorDialog();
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
      modifiers={[
        presentationDetents(["large"]),
        presentationDragIndicator("hidden"),
      ]}
    >
      <BottomSheet.Toolbar placement="left">
        <BottomSheet.Toolbar.Button
          icon="trash"
          hidden={!canClear}
          tintColor={color.destructive}
          onPress={() => setConfirm({ kind: "all" })}
        >
          {t("trash.deleteAll")}
        </BottomSheet.Toolbar.Button>
      </BottomSheet.Toolbar>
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
              ready={trashNotesReady && isPresented}
              onDelete={(id) => setConfirm({ kind: "item", id })}
              onRestore={(id) => {
                void restoreFromTrash(id).catch(() => {
                  present({
                    title: "notes.restoreFailedTitle",
                    message: "notes.restoreFailed",
                  });
                });
              }}
              onRefresh={refreshTrash}
              groupPinned={false}
              allowsFullSwipeDelete={false}
              emptyTitle={t("trash.emptyTitle")}
              emptyDescription={t("trash.emptyDescription")}
              emptySystemImage="trash"
              loadingLabel={t("trash.loading")}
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
                void clearTrash().catch(() => {
                  present({
                    title: "notes.clearTrashFailedTitle",
                    message: "notes.clearTrashFailed",
                  });
                });
              } else if (confirm?.kind === "item") {
                void deleteRecording(confirm.id).catch(() => {
                  present({
                    title: "notes.deleteFailedTitle",
                    message: "notes.deleteFailed",
                  });
                });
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
