import type { CodeBlockNode } from "@/api/markdown";
import { color, fg, flexLeading, fontStyle, space, symbols } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { MarkdownSurface } from "../../surface";
import {
  Button,
  Divider,
  HStack,
  Image,
  ScrollView,
  Text,
  useNativeState,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  buttonStyle,
  fixedSize,
  frame,
  labelStyle,
  opacity,
  padding,
  scrollIndicators,
  symbolEffect,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { scheduleOnUI } from "react-native-worklets";

const COPY_FEEDBACK_MS = 1500;
const COPY_RESET_FADE_SECONDS = 0.15;
const copyIconFrame = frame({
  width: symbols.sizeAccessory,
  height: symbols.sizeAccessory,
});

const languageLabel = [
  fontStyle("subheadline", { weight: "medium" }),
  flexLeading,
];
const noLanguageLabel = [fontStyle("subheadline"), fg.secondary, flexLeading];
const codeScroll = [
  fixedSize({ horizontal: false, vertical: true }),
  scrollIndicators("visible", "horizontal"),
];
const codeText = [
  fontStyle("subheadline", { design: "monospaced" }),
  fixedSize({ horizontal: true, vertical: true }),
  padding({ bottom: space.md }),
  textSelection(true),
];

type MarkdownCodeBlockProps = {
  node: CodeBlockNode;
};

export function MarkdownCodeBlock({ node }: MarkdownCodeBlockProps) {
  const { t } = useTranslation();
  const language = node.language;
  const code = node.content.replace(/\n$/, "");

  return (
    <MarkdownSurface
      spacing="lg"
      inset={{ x: "lg", top: "lg", bottom: "xs" }}
    >
      <HStack spacing={space.sm}>
        <Text modifiers={language ? languageLabel : noLanguageLabel}>
          {language ?? t("markdown.codeNoLanguage")}
        </Text>
        <CodeCopyButton code={code} />
      </HStack>
      <Divider />
      <ScrollView
        axes="horizontal"
        showsIndicators
        modifiers={codeScroll}
      >
        <Text modifiers={codeText}>{code}</Text>
      </ScrollView>
    </MarkdownSurface>
  );
}

function CodeCopyButton({ code }: { code: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [copyOpacity, setCopyOpacity] = useState(1);
  const drawOn = useNativeState(true);
  const resetTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimeout.current) clearTimeout(resetTimeout.current);
    };
  }, []);

  return (
    <Button
      modifiers={[
        buttonStyle("plain"),
        labelStyle("iconOnly"),
        accessibilityLabel(copied ? t("markdown.copied") : t("markdown.copy")),
        copyIconFrame,
      ]}
      onPress={() => {
        void Clipboard.setStringAsync(code);
        setCopied(true);
        scheduleOnUI(() => {
          "worklet";
          drawOn.value = false;
        });
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        if (resetTimeout.current) clearTimeout(resetTimeout.current);
        resetTimeout.current = setTimeout(() => {
          setCopied(false);
          scheduleOnUI(() => {
            "worklet";
            drawOn.value = true;
          });
          setCopyOpacity(0);
          requestAnimationFrame(() => setCopyOpacity(1));
          resetTimeout.current = null;
        }, COPY_FEEDBACK_MS);
      }}
    >
      <ZStack modifiers={[copyIconFrame, fixedSize()]}>
        <Image
          systemName="doc.on.doc"
          size={symbols.sizeAccessory}
          color={color.secondaryLabel}
          modifiers={[
            opacity(copied ? 0 : copyOpacity),
            animation(
              Animation.easeInOut({ duration: COPY_RESET_FADE_SECONDS }),
              copyOpacity,
            ),
          ]}
        />
        <Image
          systemName="checkmark"
          size={symbols.sizeAccessory}
          color={color.success}
          modifiers={[
            opacity(copied ? 1 : 0),
            symbolEffect({ effect: "drawOn" }, { isActive: drawOn }),
          ]}
        />
      </ZStack>
    </Button>
  );
}
