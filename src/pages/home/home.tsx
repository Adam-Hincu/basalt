import { useRecording } from "@/api/audio";
import { RecordSheet } from "@/components/record/sheet";
import { hostStyle, stackTitle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Alert,
  Button,
  Host,
  List,
  Overlay,
  Section,
  ZStack,
} from "@expo/ui/swift-ui";
import { listStyle, refreshable } from "@expo/ui/swift-ui/modifiers";
import { Stack, useNavigation, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { HomeEmptyState } from "./components/empty-state";
import { HomeListItem } from "./components/list-item";
import { HomeToolbar } from "./components/toolbar";

export function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const { notes, deleteRecording, refreshRecordings } = useRecording();
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      void refreshRecordings();
    });
    return unsubscribe;
  }, [navigation, refreshRecordings]);

  return (
    <>
      <Host style={hostStyle.screen}>
        <Alert
          title={t("home.deleteConfirm")}
          isPresented={pendingId != null}
          onIsPresentedChange={(presented) => {
            if (!presented) {
              setPendingId(null);
            }
          }}
        >
          <Alert.Trigger>
            <Overlay alignment="bottom">
              <ZStack alignment="center">
                <List
                  modifiers={[
                    listStyle("insetGrouped"),
                    refreshable(refreshRecordings),
                  ]}
                >
                  {notes.length > 0 ? (
                    <Section>
                      {notes.map((note) => (
                        <HomeListItem
                          key={note.id}
                          note={note}
                          onPress={() => {
                            router.push({
                              pathname: "/note/[id]",
                              params: { id: note.id },
                            });
                          }}
                          onDelete={() => setPendingId(note.id)}
                        />
                      ))}
                    </Section>
                  ) : null}
                </List>
                {notes.length === 0 ? <HomeEmptyState /> : null}
              </ZStack>
              <Overlay.Content>
                <RecordSheet />
              </Overlay.Content>
            </Overlay>
          </Alert.Trigger>
          <Alert.Actions>
            <Button
              label={t("home.delete")}
              role="destructive"
              onPress={() => {
                const id = pendingId;
                setPendingId(null);
                if (id) {
                  void deleteRecording(id);
                }
              }}
            />
            <Button label={t("home.cancel")} role="cancel" />
          </Alert.Actions>
        </Alert>
      </Host>
      <Stack.Title large style={stackTitle.style} largeStyle={stackTitle.largeStyle}>
        {t("home.title")}
      </Stack.Title>
      <HomeToolbar />
    </>
  );
}
