import {
  brandTint,
  chat,
  color,
  fg,
  fill,
  flexLeading,
  fontStyle,
  pad,
  radius,
  space,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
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
} from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  accessibilityLabel,
  animation,
  Animation,
  aspectRatio,
  background,
  buttonStyle,
  contentShape,
  defaultScrollAnchorForRole,
  disabled,
  fixedSize,
  foregroundStyle,
  frame,
  lineLimit,
  multilineTextAlignment,
  opacity,
  padding,
  progressViewStyle,
  resizable,
  scrollDismissesKeyboard,
  shapes,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";
import { useAssets } from "expo-asset";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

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

function Answer({ text }: { text: string }) {
  return (
    <Text
      modifiers={[
        fontStyle("body"),
        fg.primary,
        multilineTextAlignment("leading"),
        textSelection(true),
        ...wrapText,
      ]}
    >
      {text}
    </Text>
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

function Composer({
  busy,
  onSend,
}: {
  busy: boolean;
  onSend: (text: string) => void;
}) {
  const { t } = useTranslation();
  const text = useNativeState("");
  const [canSend, setCanSend] = useState(false);
  const { aboveSafeArea } = useTabBarInset();
  const keyboardShown = useKeyboardShown();

  const send = () => {
    const message = text.get().trim();
    if (!message || busy) return;
    text.set("");
    setCanSend(false);
    onSend(message);
  };

  return (
    <HStack
      spacing={space.sm}
      alignment="bottom"
      modifiers={[
        padding({
          leading: space.lg,
          trailing: space.sm,
          vertical: space.sm,
        }),
        fill(color.secondaryGroupedBackground, "section"),
        padding({
          horizontal: space.lg,
          top: space.sm,
          // The keyboard covers the tab bar, so only clear it while it shows.
          bottom: keyboardShown ? space.sm : aboveSafeArea + space.md,
        }),
        animation(Animation.default, keyboardShown),
      ]}
    >
      <TextField
        text={text}
        axis="vertical"
        placeholder={t("note.chat.placeholder")}
        onTextChange={(value) => setCanSend(value.trim().length > 0)}
        modifiers={[
          fontStyle("body"),
          lineLimit(5),
          brandTint,
          frame({ minHeight: chat.send }),
        ]}
      />
      <Button
        onPress={send}
        modifiers={[
          buttonStyle("plain"),
          accessibilityLabel(t("note.chat.send")),
          disabled(!canSend || busy),
        ]}
      >
        <Image
          systemName="arrow.up"
          size={chat.sendIcon}
          color={color.onTint}
          modifiers={[
            frame({ width: chat.send, height: chat.send }),
            background(color.tint, shapes.circle()),
            contentShape(shapes.circle()),
          ]}
        />
      </Button>
    </HStack>
  );
}

type NoteChatProps = {
  title: string;
  messages: readonly ChatMessage[];
  answering: boolean;
  onSend: (text: string) => void;
};

/** The note's one conversation, with the field right above the tab bar. */
export function NoteChat({ title, messages, answering, onSend }: NoteChatProps) {
  const { t } = useTranslation();

  return (
    <VStack spacing={0} modifiers={[fillAll]}>
      {messages.length === 0 ? (
        <EmptyChat title={title} />
      ) : (
        <ScrollView
          modifiers={[
            fillAll,
            scrollDismissesKeyboard("interactively"),
            defaultScrollAnchorForRole("bottom", "initialOffset"),
            defaultScrollAnchorForRole("bottom", "sizeChanges"),
          ]}
        >
          <VStack
            alignment="leading"
            spacing={space.xl}
            modifiers={[flexLeading, pad.x("xl"), pad.y("lg")]}
          >
            {messages.map((message) =>
              message.role === "user" ? (
                <UserMessage key={message.id} text={message.text} />
              ) : (
                <Answer key={message.id} text={message.text} />
              ),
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
      <Composer busy={answering} onSend={onSend} />
    </VStack>
  );
}
