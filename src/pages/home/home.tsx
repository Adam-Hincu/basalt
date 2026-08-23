import { useRecording } from "@/api";
import { RecordButton } from "@/components/record-button";
import { hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { PLACEHOLDER_NOTE_ID, resolveNote } from "@/pages/note/notes";
import { Alert, Button, Host, List, Overlay, Section } from "@expo/ui/swift-ui";
import { listStyle } from "@expo/ui/swift-ui/modifiers";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { HomeListItem } from "./components/list-item";
import { HomeToolbar } from "./components/toolbar";

export function Home() {
  const { t } = useTranslation();
  const { start } = useRecording();
  const router = useRouter();
  const [showNote, setShowNote] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const note = resolveNote(PLACEHOLDER_NOTE_ID, t);

  return (
    <>
      <Host style={hostStyle.screen}>
        <Alert
          title={t("home.deleteConfirm")}
          isPresented={confirmDelete}
          onIsPresentedChange={setConfirmDelete}
        >
          <Alert.Trigger>
            <Overlay alignment="bottom">
              <List modifiers={[listStyle("insetGrouped")]}>
                {showNote && note ? (
                  <Section>
                    <HomeListItem
                      note={note}
                      onPress={() => {
                        router.push({
                          pathname: "/note/[id]",
                          params: { id: note.id },
                        });
                      }}
                      onDelete={() => setConfirmDelete(true)}
                    />
                  </Section>
                ) : null}
              </List>
              <Overlay.Content>
                <RecordButton
                  onPress={() => {
                    void start();
                  }}
                />
              </Overlay.Content>
            </Overlay>
          </Alert.Trigger>
          <Alert.Actions>
            <Button
              label={t("home.delete")}
              role="destructive"
              onPress={() => {
                setConfirmDelete(false);
                setShowNote(false);
              }}
            />
            <Button label={t("home.cancel")} role="cancel" />
          </Alert.Actions>
        </Alert>
      </Host>
      <Stack.Title large>{t("home.title")}</Stack.Title>
      <HomeToolbar />
    </>
  );
}
