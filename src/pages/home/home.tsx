import { useRecording } from "@/api";
import { RecordButton } from "@/components/record-button";
import { hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Alert, Button, Host, List, Overlay, Section } from "@expo/ui/swift-ui";
import { listStyle } from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useState } from "react";
import { HomeListItem } from "./components/list-item";
import { HomeToolbar } from "./components/toolbar";

export function Home() {
  const { t } = useTranslation();
  const { start } = useRecording();
  const [showNote, setShowNote] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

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
                {showNote ? (
                  <Section>
                    <HomeListItem
                      onDeletePress={() => setConfirmDelete(true)}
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
