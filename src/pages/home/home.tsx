import { useRecording } from "@/api/audio";
import { EmptyState } from "@/components/empty-state";
import { RecordSheet } from "@/components/record/sheet";
import { hostStyle, stackTitle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
    Alert,
    Button,
    Host,
    List,
    ScrollView,
    Section,
    Text,
    ZStack,
} from "@expo/ui/swift-ui";
import { listStyle, refreshable } from "@expo/ui/swift-ui/modifiers";
import { Stack, useNavigation, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { HomeListItem } from "./components/list-item";
import { HomeToolbar } from "./components/toolbar";

export function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const { notes, deleteRecording, refreshRecordings } = useRecording();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const confirmedDeleteIdRef = useRef<string | null>(null);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      void refreshRecordings();
    });
    return unsubscribe;
  }, [navigation, refreshRecordings]);

  const listModifiers = [
    listStyle("insetGrouped"),
    refreshable(refreshRecordings),
  ] as const;

  return (
    <>
      {/*
        Keep the scroll view on the first-child path from the screen root so
        UIKit large-title and pull-to-refresh stay linked (Expo Router / HIG).
      */}
      <View collapsable={false} style={hostStyle.screen}>
        <Host style={hostStyle.screen} useViewportSizeMeasurement>
          <ZStack alignment="bottom">
            {notes.length === 0 ? (
              <ScrollView modifiers={[refreshable(refreshRecordings)]}>
                <EmptyState
                  embedded
                  title={t("home.emptyTitle")}
                  description={t("home.emptyDescription")}
                  systemImage="waveform"
                />
              </ScrollView>
            ) : (
              <List modifiers={[...listModifiers]}>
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
              </List>
            )}
            <RecordSheet />
          </ZStack>
        </Host>
      </View>
      <Host matchContents>
        <Alert
          title={t("home.deleteConfirm")}
          isPresented={pendingId != null}
          onIsPresentedChange={(presented) => {
            if (presented) {
              return;
            }

            setPendingId(null);
            const id = confirmedDeleteIdRef.current;
            confirmedDeleteIdRef.current = null;
            if (id) {
              void deleteRecording(id);
            }
          }}
        >
          <Alert.Trigger>
            <Host matchContents />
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
      </Host>
      <Stack.Title large style={stackTitle.style} largeStyle={stackTitle.largeStyle}>
        {t("home.title")}
      </Stack.Title>
      <HomeToolbar />
    </>
  );
}
