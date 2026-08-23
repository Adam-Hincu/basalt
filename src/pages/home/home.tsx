import { useRecording } from "@/api";
import { RecordButton } from "@/components/record-button";
import { hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, List, Overlay, Section } from "@expo/ui/swift-ui";
import { listStyle } from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useState } from "react";
import { HomeListItem } from "./components/list-item";
import { HomeToolbar } from "./components/toolbar";

export function Home() {
  const { t } = useTranslation();
  const { start } = useRecording();
  const [showNote, setShowNote] = useState(true);

  return (
    <>
      <Host style={hostStyle.screen}>
        <Overlay alignment="bottom">
          <List modifiers={[listStyle("insetGrouped")]}>
            {showNote ? (
              <Section>
                <HomeListItem onDelete={() => setShowNote(false)} />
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
      </Host>
      <Stack.Title large>{t("home.title")}</Stack.Title>
      <HomeToolbar />
    </>
  );
}
