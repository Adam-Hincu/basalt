import {
  AudioFileError,
  audioFileFailureMessageKey,
  importAudioFromFiles,
} from "@/api/audio";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useErrorDialog } from "@/components/ui/error-dialog";
import { ListRowButton } from "@/components/ui/list-row-button";
import { color, fg, symbols } from "@/constants/tokens";
import { useTranslation, type TxKey } from "@/i18n";
import { ContentLoading } from "@/pages/shared";
import {
  Form,
  Group,
  Image,
  Section,
  Spacer,
  Text,
} from "@expo/ui/swift-ui";
import {
  frame,
  presentationDetents,
  presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";

export type ImportSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (presented: boolean) => void;
};

function importErrorMessageKey(error: unknown): TxKey {
  if (error instanceof AudioFileError) {
    return audioFileFailureMessageKey[error.code];
  }

  return "import.failed";
}

/**
 * Import sheet. Medium detent, no drag indicator. Files opens the system
 * picker; the chosen audio is copied into the notes library like a take.
 */
export function ImportSheet({
  isPresented,
  onIsPresentedChange,
}: ImportSheetProps) {
  const { t } = useTranslation();
  const { present } = useErrorDialog();
  const [busy, setBusy] = useState(false);
  const picking = useRef(false);

  useEffect(() => {
    if (isPresented) {
      return;
    }

    setBusy(false);
    picking.current = false;
  }, [isPresented]);

  const onPickFromFiles = () => {
    if (busy || picking.current) {
      return;
    }

    picking.current = true;
    void (async () => {
      try {
        const saved = await importAudioFromFiles({
          onPicked: () => setBusy(true),
        });
        if (!saved) {
          return;
        }

        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onIsPresentedChange(false);
      } catch (error) {
        present({
          title: "import.failedTitle",
          message: importErrorMessageKey(error),
        });
      } finally {
        picking.current = false;
        setBusy(false);
      }
    })();
  };

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={onIsPresentedChange}
      closeButton
      modifiers={[
        presentationDetents(["medium"]),
        presentationDragIndicator("hidden"),
      ]}
    >
      <Group
        modifiers={[
          frame({ maxWidth: Infinity, maxHeight: Infinity }),
        ]}
      >
        {busy ? (
          <ContentLoading label={t("import.importing")} />
        ) : (
          <Form>
            <Section
              title={t("import.title")}
              footer={<Text>{t("import.formatsFooter")}</Text>}
            >
              <ListRowButton onPress={onPickFromFiles}>
                <Image
                  systemName="folder"
                  size={symbols.sizeRow}
                  color={color.secondaryLabel}
                />
                <Text modifiers={[fg.primary]}>{t("import.fromFiles")}</Text>
                <Spacer />
                <Image
                  systemName="chevron.right"
                  size={symbols.sizeDisclosure}
                  color={color.tertiaryLabel}
                />
              </ListRowButton>
            </Section>
          </Form>
        )}
      </Group>
    </BottomSheet>
  );
}
