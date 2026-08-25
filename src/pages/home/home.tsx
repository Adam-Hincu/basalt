import { useRecording } from "@/api/audio";
import { EmptyState } from "@/components/empty-state";
import { RecordSheet } from "@/components/record/sheet";
import { hostStyle, stackTitle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
    Alert,
    Button,
    Host,
    ProgressView,
    ScrollView,
    Text,
    ZStack,
} from "@expo/ui/swift-ui";
import {
    accessibilityLabel,
    frame,
    progressViewStyle,
    refreshable,
} from "@expo/ui/swift-ui/modifiers";
import { Stack, useNavigation } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { HomeNotesList } from "./components/notes-list";
import { HomeToolbar } from "./components/toolbar";

const POP_FALLBACK_MS = 350;

export function Home() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { notes, notesReady, deleteRecording, refreshRecordings, toggleNotePinned } =
    useRecording();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [listActive, setListActive] = useState(true);
  const confirmedDeleteIdRef = useRef<string | null>(null);
  const hasLeftHomeRef = useRef(false);
  const listVisibleRef = useRef(true);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let showTimer: ReturnType<typeof setTimeout> | undefined;

    const clearTimers = () => {
      if (hideTimer != null) {
        clearTimeout(hideTimer);
        hideTimer = undefined;
      }
      if (showTimer != null) {
        clearTimeout(showTimer);
        showTimer = undefined;
      }
    };

    const hideList = () => {
      hasLeftHomeRef.current = true;
      if (!listVisibleRef.current) {
        return;
      }
      listVisibleRef.current = false;
      setListActive(false);
    };

    const showList = () => {
      if (listVisibleRef.current) {
        return;
      }
      listVisibleRef.current = true;
      setListActive(true);
      if (hasLeftHomeRef.current) {
        void refreshRecordings();
      }
    };

    const unsubBlur = navigation.addListener("blur", () => {
      clearTimers();
      hasLeftHomeRef.current = true;
      hideTimer = setTimeout(hideList, POP_FALLBACK_MS);
    });

    const unsubFocus = navigation.addListener("focus", () => {
      clearTimers();
      if (!hasLeftHomeRef.current) {
        listVisibleRef.current = true;
        setListActive(true);
        return;
      }
      showTimer = setTimeout(showList, POP_FALLBACK_MS);
    });

    const unsubEnd = navigation.addListener("transitionEnd", (event) => {
      if ((event as { data?: { closing?: boolean } }).data?.closing) {
        clearTimers();
        hideList();
        return;
      }
      if (!hasLeftHomeRef.current) {
        return;
      }
      clearTimers();
      showList();
    });

    return () => {
      unsubBlur();
      unsubFocus();
      unsubEnd();
      clearTimers();
    };
  }, [navigation, refreshRecordings]);

  return (
    <>
      {/*
        Keep the scroll view on the first-child path from the screen root so
        UIKit large-title and pull-to-refresh stay linked (Expo Router / HIG).
      */}
      <View collapsable={false} style={hostStyle.screen}>
        <Host style={hostStyle.screen} useViewportSizeMeasurement>
          <ZStack alignment="bottom">
            {!notesReady || !listActive ? (
              <ProgressView
                modifiers={[
                  progressViewStyle("circular"),
                  frame({
                    maxWidth: Infinity,
                    maxHeight: Infinity,
                    alignment: "center",
                  }),
                  accessibilityLabel(t("home.loading")),
                ]}
              />
            ) : notes.length === 0 ? (
              <ScrollView modifiers={[refreshable(refreshRecordings)]}>
                <EmptyState
                  embedded
                  title={t("home.emptyTitle")}
                  description={t("home.emptyDescription")}
                  systemImage="waveform"
                />
              </ScrollView>
            ) : (
              <HomeNotesList
                notes={notes}
                onRefresh={refreshRecordings}
                onPin={(id) => {
                  void toggleNotePinned(id);
                }}
                onDelete={setPendingId}
              />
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
