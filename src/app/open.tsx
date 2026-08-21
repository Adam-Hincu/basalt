import { color, fg, fontStyle, hostStyle, pad, space } from "@/constants/tokens";
import { Markdown } from "@/components/markdown";
import { useTranslation } from "@/i18n";
import {
  Alert,
  Button,
  Host,
  Image,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  frame,
  labelStyle,
  multilineTextAlignment,
} from "@expo/ui/swift-ui/modifiers";
import { File } from "expo-file-system";
import { Stack } from "expo-router";
import { useCallback, useState } from "react";

const markdownExtensions = new Set([".md", ".markdown", ".txt", ".text"]);

export default function OpenFile() {
  const { t } = useTranslation();
  const [name, setName] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = useCallback(async () => {
    try {
      const picked = await File.pickFileAsync({ multipleFiles: false });

      if (picked.canceled) {
        return;
      }

      const file = picked.result;
      const extension = file.extension.toLowerCase();
      if (extension && !markdownExtensions.has(extension)) {
        setError(t("reader.unsupported"));
        return;
      }

      const text = await file.text();
      setName(file.name);
      setSource(stripBom(text));
      setError(null);
    } catch {
      setError(t("reader.errorRead"));
    }
  }, [t]);

  return (
    <>
      <Stack.Screen
        options={{
          title: name ?? t("reader.title"),
          headerRight: () => (
            <Host matchContents seedColor={color.tint}>
              <Button
                label={t("reader.open")}
                systemImage="folder"
                modifiers={[buttonStyle("plain"), labelStyle("iconOnly")]}
                onPress={() => {
                  void pick();
                }}
              />
            </Host>
          ),
        }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <Alert
          title={t("reader.errorTitle")}
          isPresented={error != null}
          onIsPresentedChange={(presented) => {
            if (!presented) {
              setError(null);
            }
          }}
        >
          <Alert.Trigger>
            {source != null ? (
              <Markdown source={source} />
            ) : (
              <EmptyState onOpen={() => void pick()} />
            )}
          </Alert.Trigger>
          <Alert.Actions>
            <Button label={t("reader.ok")} role="cancel" />
          </Alert.Actions>
          <Alert.Message>
            <Text>{error ?? ""}</Text>
          </Alert.Message>
        </Alert>
      </Host>
    </>
  );
}

function EmptyState({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();

  return (
    <VStack
      alignment="center"
      spacing={0}
      modifiers={[
        pad.x("lg"),
        frame({ maxWidth: Infinity, maxHeight: Infinity }),
      ]}
    >
      <Spacer />
      <VStack alignment="center" spacing={space.lg}>
        <Image
          systemName="doc.richtext"
          color={color.tint}
          modifiers={[fontStyle("largeTitle")]}
        />
        <Text modifiers={[fontStyle("title2", { weight: "semibold" })]}>
          {t("reader.emptyTitle")}
        </Text>
        <Text
          modifiers={[
            fontStyle("body"),
            fg.secondary,
            multilineTextAlignment("center"),
          ]}
        >
          {t("reader.emptyBody")}
        </Text>
        <Button
          label={t("reader.open")}
          systemImage="folder"
          modifiers={[buttonStyle("borderedProminent"), controlSize("large")]}
          onPress={onOpen}
        />
      </VStack>
      <Spacer />
    </VStack>
  );
}

function stripBom(value: string): string {
  return value.charCodeAt(0) === 0xfeff ? value.slice(1) : value;
}
