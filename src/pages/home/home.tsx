import { useRecording } from "@/api/audio";
import { ImportSheet } from "@/components/import/sheet";
import {
  recordButtonClearance,
  recordButtonOuter,
} from "@/components/record/record-button";
import { RecordSheet } from "@/components/record/sheet";
import { useErrorDialog } from "@/components/ui/error-dialog";
import {
  ProgressiveBlur,
  progressiveBlurExtent,
} from "@/components/ui/progressive-blur";
import { hostStyle, space, stackTitle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { NotesCatalog, type NoteListItemModel } from "@/pages/shared";
import { TrashSheet } from "@/pages/trash/sheet";
import { Host, ZStack } from "@expo/ui/swift-ui";
import { Stack, useNavigation, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HomeToolbar } from "./components/toolbar";

export function Home() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [trashPresented, setTrashPresented] = useState(false);
  const [importPresented, setImportPresented] = useState(false);
  const { notes, notesReady, moveToTrash, refreshRecordings, toggleNotePinned } =
    useRecording();
  const { present } = useErrorDialog();
  const openNote = useCallback(
    (note: NoteListItemModel) => {
      router.push({
        pathname: "/note/[id]",
        params: { id: note.id, emoji: note.emoji },
      });
    },
    [router],
  );

  return (
    <>
      {/*
        Keep the scroll view on the first-child path from the screen root so
        UIKit large-title and pull-to-refresh stay linked (Expo Router / HIG).
      */}
      <View collapsable={false} style={hostStyle.screen}>
        <Host style={hostStyle.screen} useViewportSizeMeasurement>
          <ZStack>
            <NotesCatalog
              notes={notes}
              ready={notesReady}
              navigation={navigation}
              onPress={openNote}
              onRefresh={refreshRecordings}
              onPin={(id) => {
                void toggleNotePinned(id).catch(() => {
                  present({
                    title: "notes.pinFailedTitle",
                    message: "notes.pinFailed",
                  });
                });
              }}
              onDelete={(id) => {
                void moveToTrash(id).catch(() => {
                  present({
                    title: "notes.deleteFailedTitle",
                    message: "notes.deleteFailed",
                  });
                });
              }}
              footerHeight={recordButtonClearance}
            />
            <TrashSheet
              isPresented={trashPresented}
              onIsPresentedChange={setTrashPresented}
            />
            <ImportSheet
              isPresented={importPresented}
              onIsPresentedChange={setImportPresented}
            />
          </ZStack>
        </Host>
        <ProgressiveBlur
          edge="bottom"
          layers={4}
          height={progressiveBlurExtent(insets.bottom) + space.xxxl}
        />
        <View pointerEvents="box-none" style={styles.recordOverlay}>
          <View
            pointerEvents="box-none"
            style={[styles.recordAnchor, { bottom: insets.bottom }]}
          >
            <Host style={styles.recordHost}>
              <RecordSheet />
            </Host>
          </View>
        </View>
      </View>
      <Stack.Title large style={stackTitle.style} largeStyle={stackTitle.largeStyle}>
        {t("home.title")}
      </Stack.Title>
      <HomeToolbar
        onOpenTrash={() => setTrashPresented(true)}
        onOpenImport={() => setImportPresented(true)}
        onOpenSettings={() => {
          router.push("/settings");
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  recordOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  recordAnchor: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  recordHost: {
    width: recordButtonOuter,
    height: recordButtonOuter,
  },
});

