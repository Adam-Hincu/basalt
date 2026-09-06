import type { CodeBlockNode } from "@/api/markdown";
import { color, fg, flexLeading, fontStyle, selectable, space, symbols } from "@/constants/tokens";
import { SelectableText } from "@/components/ui/selectable-text";
import { useTranslation } from "@/i18n";
import { MarkdownSurface } from "../../surface";
import {
  Button,
  Divider,
  HStack,
  Image,
  ScrollView,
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
  layoutPriority,
  multilineTextAlignment,
  opacity,
  padding,
  scrollIndicators,
  symbolEffect,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { scheduleOnUI } from "react-native-worklets";

const COPY_FEEDBACK_MS = 1500;
const COPY_RESET_FADE_SECONDS = 0.15;
const copyIconFrame = frame({
  width: symbols.sizeAccessory,
  height: symbols.sizeAccessory,
});

type MarkdownCodeBlockProps = {
  node: CodeBlockNode;
};

export function MarkdownCodeBlock({ node }: MarkdownCodeBlockProps) {
  const { t } = useTranslation();
  const language = node.language;

  return (
    <MarkdownSurface
      spacing="lg"
      inset={{ x: "lg", top: "lg", bottom: "xs" }}
    >
      <HStack
        alignment="center"
        spacing={space.sm}
        modifiers={[
          flexLeading,
          frame({ maxWidth: Infinity, alignment: "leading" }),
        ]}
      >
        <SelectableText
          modifiers={[
            fontStyle(
              "subheadline",
              language ? { weight: "medium" } : undefined,
            ),
            language ? fg.primary : fg.secondary,
            flexLeading,
            layoutPriority(1),
            selectable,
          ]}
        >
          {language ?? t("markdown.codeNoLanguage")}
        </SelectableText>
        <CodeCopyButton />
      </HStack>
      <Divider />
      <ScrollView
        axes="horizontal"
        showsIndicators
        modifiers={[
          frame({ maxWidth: Infinity }),
          fixedSize({ horizontal: false, vertical: true }),
          scrollIndicators("visible", "horizontal"),
        ]}
      >
        <SelectableText
          wrap={false}
          modifiers={[
            fontStyle("subheadline", { design: "monospaced" }),
            multilineTextAlignment("leading"),
            fixedSize({ horizontal: true, vertical: true }),
            padding({ bottom: space.md }),
            selectable,
          ]}
        >
          {node.content.replace(/\n$/, "")}
        </SelectableText>
      </ScrollView>
    </MarkdownSurface>
  );
}

function CodeCopyButton() {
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
