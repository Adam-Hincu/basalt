import { useRecording } from "@/api/audio";
import { buttonBorder, fontStyle, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Alert,
  BottomSheet,
  Button,
  Group,
  HStack,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  frame,
  interactiveDismissDisabled,
  labelStyle,
  padding,
  presentationDetents,
  presentationDragIndicator,
  type PresentationDetent,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";

import { NotesCatalog } from "./notes-list";

const TRASH_DETENTS: PresentationDetent[] = ["medium", "large"];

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
  } = useRecording();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [detent, setDetent] = useState<PresentationDetent>("large");
  const confirmedDeleteIdRef = useRef<string | null>(null);
  const alertOpenRef = useRef(false);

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
    >
      <Group
        modifiers={[
          presentationDetents(TRASH_DETENTS, {
            selection: detent,
            onSelectionChange: setDetent,
          }),
          presentationDragIndicator("visible"),
          interactiveDismissDisabled(pendingId != null),
          frame({ maxWidth: Infinity, maxHeight: Infinity }),
        ]}
      >
        <Alert
          title={t("home.deleteConfirm")}
          isPresented={pendingId != null}
          onIsPresentedChange={(presented) => {
            if (presented) {
              return;
            }

            alertOpenRef.current = false;
            setPendingId(null);
            const id = confirmedDeleteIdRef.current;
            confirmedDeleteIdRef.current = null;
            if (id) {
              void deleteRecording(id);
            }
          }}
        >
          <Alert.Trigger>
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
                <Text modifiers={[fontStyle("headline")]}>
                  {t("home.trash")}
                </Text>
                <Spacer />
                <Button
                  label={t("home.close")}
                  systemImage="xmark"
                  onPress={() => onIsPresentedChange(false)}
                  modifiers={[
                    buttonStyle("glass"),
                    buttonBorder.circle,
                    controlSize("large"),
                    labelStyle("iconOnly"),
                  ]}
                />
              </HStack>
              <NotesCatalog
                notes={trashNotes}
                ready={trashNotesReady}
                onRefresh={refreshTrash}
                onPin={(id) => {
                  void toggleNotePinned(id);
                }}
                onDelete={(id) => {
                  alertOpenRef.current = true;
                  setPendingId(id);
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
            </VStack>
          </Alert.Trigger>
          <Alert.Message>
            <Text>{t("home.deleteConfirmMessage")}</Text>
          </Alert.Message>
          <Alert.Actions>
            <Button
              label={t("home.delete")}
              role="destructive"
              onPress={() => {
                if (pendingId) {
                  confirmedDeleteIdRef.current = pendingId;
                  setPendingId(null);
                }
              }}
            />
            <Button label={t("home.cancel")} role="cancel" />
          </Alert.Actions>
        </Alert>
      </Group>
    </BottomSheet>
  );
}
