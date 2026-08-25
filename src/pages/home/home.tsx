import { useRecording } from "@/api/audio";
import { RecordSheet } from "@/components/record/sheet";
import { hostStyle, stackTitle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, ZStack } from "@expo/ui/swift-ui";
import { Stack, useNavigation } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { NotesCatalog } from "./components/notes-list";
import { HomeToolbar } from "./components/toolbar";
import { TrashSheet } from "./components/trash-sheet";

const POP_FALLBACK_MS = 350;

export function Home() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { notes, notesReady, moveToTrash, refreshRecordings, toggleNotePinned } =
    useRecording();
  const [trashOpen, setTrashOpen] = useState(false);
  const [listActive, setListActive] = useState(true);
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
            <NotesCatalog
              notes={notes}
              ready={notesReady && listActive}
              onRefresh={refreshRecordings}
              onPin={(id) => {
                void toggleNotePinned(id);
              }}
              onDelete={(id) => {
                void moveToTrash(id);
              }}
              emptyTitle={t("home.emptyTitle")}
              emptyDescription={t("home.emptyDescription")}
              emptySystemImage="waveform"
              loadingLabel={t("home.loading")}
            />
            <RecordSheet />
            <TrashSheet
              isPresented={trashOpen}
              onIsPresentedChange={setTrashOpen}
            />
          </ZStack>
        </Host>
      </View>
      <Stack.Title large style={stackTitle.style} largeStyle={stackTitle.largeStyle}>
        {t("home.title")}
      </Stack.Title>
      <HomeToolbar onTrashPress={() => setTrashOpen(true)} />
    </>
  );
}
