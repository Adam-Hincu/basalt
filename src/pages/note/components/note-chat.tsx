import {
  brandTint,
  chat,
  color,
  fg,
  flexLeading,
  fontStyle,
  glassCircle,
  glassField,
  pad,
  radius,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import { useMarkdownRenderer } from "@/pages/note/use-markdown-renderer";
import type { ChatMessage } from "@/pages/note/use-note-chat";
import {
  Background,
  Button,
  HStack,
  Image,
  Mask,
  ProgressView,
  Rectangle,
  RoundedRectangle,
  ScrollView,
  Spacer,
  Text,
  TextField,
  useNativeState,
  VStack,
  ZStack,
  type TextFieldRef,
} from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  accessibilityLabel,
  animation,
  Animation,
  aspectRatio,
  buttonStyle,
  contentShape,
  defaultScrollAnchorForRole,
  disabled,
  fixedSize,
  foregroundStyle,
  frame,
  lineLimit,
  multilineTextAlignment,
  onGeometryChange,
  onTapGesture,
  opacity,
  padding,
  progressViewStyle,
  resizable,
  scrollDismissesKeyboard,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useAssets } from "expo-asset";
import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";

import {
  dismissKeyboardOnTap,
  scrollToEnd,
} from "../../../../modules/swiftui-extras";

const logo = require("@/assets/splash-screen/basalt-light.png");

const fillAll = frame({
  minWidth: 0,
  maxWidth: Infinity,
  maxHeight: Infinity,
});

/** The logo's shape filled with the label color, so it adapts by itself. */
function Logo() {
  const [assets] = useAssets([logo]);
  const uri = assets?.[0]?.localUri;
  const bounds = frame({ width: chat.logo, height: chat.logo });

  if (!uri) return <Rectangle modifiers={[bounds, opacity(0)]} />;

  return (
    <Mask modifiers={[accessibilityHidden(true)]}>
      <Rectangle
        modifiers={[
          foregroundStyle({ type: "color", color: color.label }),
          bounds,
        ]}
      />
      <Mask.Content>
        <Image
          uiImage={uri}
          modifiers={[
            resizable(),
            aspectRatio({ ratio: 1, contentMode: "fit" }),
            bounds,
          ]}
        />
      </Mask.Content>
    </Mask>
  );
}

function EmptyChat({ title }: { title: string }) {
  const { t } = useTranslation();

  return (
    <VStack
      alignment="center"
      spacing={space.sm}
      modifiers={[pad.x("xxxl"), fillAll]}
    >
      <Logo />
      <Text
        modifiers={[
          fontStyle("title", { weight: "bold" }),
          fg.primary,
          multilineTextAlignment("center"),
        ]}
      >
        {title}
      </Text>
      <Text
        modifiers={[
          fontStyle("body"),
          fg.secondary,
          multilineTextAlignment("center"),
        ]}
      >
        {t("note.chat.empty")}
      </Text>
    </VStack>
  );
}

function UserMessage({ text }: { text: string }) {
  return (
    <HStack spacing={0} modifiers={[flexLeading]}>
      <Spacer minLength={chat.bubbleMinInset} />
      <Background>
        <Text
          modifiers={[
            fontStyle("body"),
            fg.primary,
            fixedSize({ horizontal: false, vertical: true }),
            pad.x("lg"),
            pad.y("md"),
          ]}
        >
          {text}
        </Text>
        <Background.Content>
          <RoundedRectangle
            cornerRadius={radius.sheet}
            modifiers={[fg.tint, opacity(chat.bubbleOpacity)]}
          />
        </Background.Content>
      </Background>
    </HStack>
  );
}

/** True from the moment the keyboard starts to come up. */
function useKeyboardShown() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", () => setShown(true));
    const hide = Keyboard.addListener("keyboardWillHide", () =>
      setShown(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return shown;
}

/**
 * Glass field above the tab bar. At rest it is a single centered line; it
 * opens to a taller field with the send button while it is in use.
 */
function Composer({
  busy,
  onSend,
  onHeightChange,
}: {
  busy: boolean;
  onSend: (text: string) => void;
  onHeightChange: (height: number) => void;
}) {
  const { t } = useTranslation();
  const text = useNativeState("");
  const field = useRef<TextFieldRef>(null);
  const [focused, setFocused] = useState(false);
  const [hasText, setHasText] = useState(false);
  const { aboveSafeArea } = useTabBarInset();
  const keyboardShown = useKeyboardShown();
  const open = focused || hasText;
  const canSend = hasText && !busy;

  const send = () => {
    const message = text.get().trim();
    if (!message || busy) return;
    text.set("");
    setHasText(false);
    onSend(message);
  };

  return (
    <VStack
      spacing={0}
      modifiers={[
        contentShape(shapes.rectangle()),
        onTapGesture(() => void field.current?.focus()),
        ...glassField("section"),
        padding({
          horizontal: space.lg,
          // The keyboard covers the tab bar, so only clear it while it shows.
          bottom: keyboardShown ? space.sm : aboveSafeArea + space.md,
        }),
        onGeometryChange(({ height }) => onHeightChange(height)),
        animation(Animation.default, open),
        animation(Animation.default, keyboardShown),
      ]}
    >
      <TextField
        ref={field}
        text={text}
        axis="vertical"
        placeholder={t("note.chat.placeholder")}
        onFocusChange={setFocused}
        onTextChange={(value) => setHasText(value.trim().length > 0)}
        modifiers={[
          fontStyle("body"),
          lineLimit(5),
          brandTint,
          multilineTextAlignment(open ? "leading" : "center"),
          pad.x("lg"),
          // Same modifiers open and closed, only new values: swapping one would
          // rebuild the field and drop its focus.
          frame({ minHeight: open ? chat.send : chat.field }),
          padding({ top: open ? space.sm : 0 }),
        ]}
      />
      {open ? (
        <HStack spacing={0} modifiers={[pad.x("sm"), pad.bottom("sm")]}>
          <Spacer />
          <Button
            onPress={send}
            modifiers={[
              buttonStyle("plain"),
              accessibilityLabel(t("note.chat.send")),
              disabled(!canSend),
            ]}
          >
            <Image
              systemName="arrow.up"
              size={chat.sendIcon}
              color={canSend ? color.onTint : color.secondaryLabel}
              modifiers={glassCircle(chat.send, { tinted: canSend })}
            />
          </Button>
        </HStack>
      ) : null}
    </VStack>
  );
}

function ToEndButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();

  return (
    <Button
      onPress={onPress}
      modifiers={[
        buttonStyle("plain"),
        accessibilityLabel(t("note.chat.toEnd")),
      ]}
    >
      <Image
        systemName="arrow.down"
        size={chat.toEndIcon}
        color={color.label}
        modifiers={glassCircle(chat.toEnd)}
      />
    </Button>
  );
}

type NoteChatProps = {
  title: string;
  messages: readonly ChatMessage[];
  answering: boolean;
  onSend: (text: string) => void;
};

/** The note's one conversation, scrolling behind the field above the tab bar. */
export function NoteChat({ title, messages, answering, onSend }: NoteChatProps) {
  const { t } = useTranslation();
  const Markdown = useMarkdownRenderer();
  const { aboveSafeArea } = useTabBarInset();
  const [composerHeight, setComposerHeight] = useState(
    chat.field + aboveSafeArea + space.md,
  );
  const [away, setAway] = useState(false);
  const [toEnd, setToEnd] = useState(0);
  const empty = messages.length === 0;
  const showToEnd = away && !empty;
  const clearComposer = padding({ bottom: composerHeight });

  const scrollToLatest = () => setToEnd((count) => count + 1);

  return (
    <ZStack alignment="bottom" modifiers={[fillAll]}>
      {empty ? (
        <VStack
          modifiers={[clearComposer, fillAll, dismissKeyboardOnTap()]}
        >
          <EmptyChat title={title} />
        </VStack>
      ) : (
        <ScrollView
          modifiers={[
            fillAll,
            scrollDismissesKeyboard("interactively"),
            defaultScrollAnchorForRole("bottom", "initialOffset"),
            defaultScrollAnchorForRole("bottom", "sizeChanges"),
            scrollToEnd({
              trigger: toEnd,
              threshold: chat.toEndThreshold,
              onAwayChange: setAway,
            }),
            dismissKeyboardOnTap(),
          ]}
        >
          <VStack
            alignment="leading"
            spacing={space.xl}
            modifiers={[flexLeading, pad.x("xl"), pad.y("lg"), clearComposer]}
          >
            {messages.map((message) =>
              message.role === "user" ? (
                <UserMessage key={message.id} text={message.text} />
              ) : Markdown ? (
                <Markdown
                  key={message.id}
                  source={message.text}
                  hosted={false}
                />
              ) : null,
            )}
            {answering ? (
              <ProgressView
                modifiers={[
                  progressViewStyle("circular"),
                  accessibilityLabel(t("note.chat.answering")),
                ]}
              />
            ) : null}
          </VStack>
        </ScrollView>
      )}
      <VStack
        spacing={space.md}
        modifiers={[animation(Animation.default, showToEnd)]}
      >
        {showToEnd ? <ToEndButton onPress={scrollToLatest} /> : null}
        <Composer
          busy={answering}
          onHeightChange={setComposerHeight}
          onSend={(text) => {
            onSend(text);
            scrollToLatest();
          }}
        />
      </VStack>
    </ZStack>
  );
}
