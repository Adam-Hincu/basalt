import { useRecording } from "@/api/audio";
import { BottomSheet } from "@/components/bottom-sheet";
import { buttonBorder, color, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Alert,
  Button,
  ConfirmationDialog,
  HStack,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  disabled,
  frame,
  interactiveDismissDisabled,
  labelStyle,
  padding,
  presentationDetents,
  presentationDragIndicator,
  tint,
  type PresentationDetent,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";

import { NotesCatalog } from "./notes-list";

const TRASH_DETENTS: PresentationDetent[] = ["medium", "large"];
const TRASH_TOOLBAR_BUTTON = [
  buttonStyle("glass"),
  controlSize("large"),
] as const;

export type TrashSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (presented: boolean) => void;
};

export function TrashSheet({
  isPresented,
  onIsPresentedChange,
}: TrashSheetProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const {
    trashNotes,
    trashNotesReady,
    refreshTrash,
    toggleNotePinned,
    deleteRecording,
    clearTrash,
  } = useRecording();
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [detent, setDetent] = useState<PresentationDetent>("large");
  const confirmedDeleteIdRef = useRef<string | null>(null);
  const confirmedClearAllRef = useRef(false);
  const alertOpenRef = useRef(false);
  const hasTrashItems = trashNotes.length > 0;
  const dialogOpen = pendingDeleteId != null || clearAllOpen;

  useEffect(() => {
    if (!isPresented) {
      return;
    }

    setDetent("large");
    void refreshTrash();
  }, [isPresented, refreshTrash]);

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={(presented) => {
        if (!presented && alertOpenRef.current) {
          return;
        }

        onIsPresentedChange(presented);
      }}
      modifiers={[
        presentationDetents(TRASH_DETENTS, {
          selection: detent,
          onSelectionChange: setDetent,
        }),
        presentationDragIndicator("visible"),
        interactiveDismissDisabled(dialogOpen),
        frame({ maxWidth: Infinity, maxHeight: Infinity }),
      ]}
    >
      <VStack
        spacing={0}
        modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity })]}
      >
          <HStack
            alignment="center"
            modifiers={[
              padding({
                top: space.xl,
                bottom: space.sm,
                leading: space.lg,
                trailing: space.lg,
              }),
              frame({ maxWidth: Infinity }),
            ]}
          >
            <Button
              label={t("home.clearAll")}
              systemImage="trash"
              onPress={() => {
                alertOpenRef.current = true;
                setClearAllOpen(true);
              }}
              modifiers={[
                ...TRASH_TOOLBAR_BUTTON,
                buttonBorder.capsule,
                tint(color.destructive),
                disabled(!hasTrashItems),
              ]}
            />
            <Spacer />
            <Button
              label={t("home.close")}
              systemImage="xmark"
              onPress={() => onIsPresentedChange(false)}
              modifiers={[
                ...TRASH_TOOLBAR_BUTTON,
                buttonBorder.circle,
                labelStyle("iconOnly"),
              ]}
            />
          </HStack>
          <ConfirmationDialog
            title={t("home.clearAllConfirm")}
            isPresented={clearAllOpen}
            onIsPresentedChange={(presented) => {
              if (presented) {
                return;
              }

              alertOpenRef.current = false;
              setClearAllOpen(false);
              if (confirmedClearAllRef.current) {
                confirmedClearAllRef.current = false;
                void clearTrash();
              }
            }}
          >
            <ConfirmationDialog.Trigger>
              <Spacer
                modifiers={[frame({ height: 0, maxWidth: Infinity })]}
              />
            </ConfirmationDialog.Trigger>
            <ConfirmationDialog.Message>
              <Text>{t("home.clearAllConfirmMessage")}</Text>
            </ConfirmationDialog.Message>
            <ConfirmationDialog.Actions>
              <Button
                label={t("home.clearAll")}
                role="destructive"
                onPress={() => {
                  confirmedClearAllRef.current = true;
                  setClearAllOpen(false);
                }}
              />
              <Button label={t("home.cancel")} role="cancel" />
            </ConfirmationDialog.Actions>
          </ConfirmationDialog>
          <Alert
            title={t("home.deleteConfirm")}
            isPresented={pendingDeleteId != null}
            onIsPresentedChange={(presented) => {
              if (presented) {
                return;
              }

              alertOpenRef.current = false;
              setPendingDeleteId(null);
              const id = confirmedDeleteIdRef.current;
              confirmedDeleteIdRef.current = null;
              if (id) {
                void deleteRecording(id);
              }
            }}
          >
            <Alert.Trigger>
              <NotesCatalog
                notes={trashNotes}
                ready={trashNotesReady}
                onRefresh={refreshTrash}
                onPin={(id) => {
                  void toggleNotePinned(id);
                }}
                onDelete={(id) => {
                  alertOpenRef.current = true;
                  setPendingDeleteId(id);
                }}
                emptyTitle={t("home.emptyTrashTitle")}
                emptyDescription={t("home.emptyTrashDescription")}
                emptySystemImage="trash"
                loadingLabel={t("home.loading")}
                showRecordClearance={false}
                fillContainer
                onOpenNote={(id, emoji) => {
                  onIsPresentedChange(false);
                  router.push({
                    pathname: "/note/[id]",
                    params: { id, emoji },
                  });
                }}
              />
            </Alert.Trigger>
            <Alert.Message>
              <Text>{t("home.deleteConfirmMessage")}</Text>
            </Alert.Message>
            <Alert.Actions>
              <Button
                label={t("home.delete")}
                role="destructive"
                onPress={() => {
                  if (pendingDeleteId) {
                    confirmedDeleteIdRef.current = pendingDeleteId;
                    setPendingDeleteId(null);
                  }
                }}
              />
              <Button label={t("home.cancel")} role="cancel" />
            </Alert.Actions>
          </Alert>
      </VStack>
    </BottomSheet>
  );
}
