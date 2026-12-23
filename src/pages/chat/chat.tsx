import { Markdown } from "@/components/markdown";
import { PromptInput } from "@/components/prompt-input";
import { scrollEdgeEffectHidden } from "@/components/ui/navigation-stack";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import {
  chat,
  color,
  fg,
  fill,
  flexLeading,
  fontStyle,
  glassSurface,
  hostStyle,
  promptInput,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import {
  Button,
  Group,
  Host,
  HStack,
  Image,
  RNHostView,
  ScrollView,
  Spacer,
  Text,
  useNativeState,
  withAnimation,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  accessibilityLabel,
  animation,
  Animation,
  buttonStyle,
  containerRelativeFrame,
  contentShape,
  disabled,
  frame,
  id,
  multilineTextAlignment,
  onGeometryChange,
  onTapGesture,
  opacity,
  padding,
  scaleEffect,
  scrollDismissesKeyboard,
  scrollPosition,
  scrollTargetLayout,
  shapes,
  useScrollGeometryChange,
} from "@expo/ui/swift-ui/modifiers";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { dismissKeyboard } from "../../../modules/native-window";
import { useConversation } from "./use-conversation";

const spring = Animation.spring(promptInput.spring);

const reportsScrollGeometry =
  Platform.OS === "ios" && Number.parseInt(String(Platform.Version), 10) >= 18;

/** Scroll target under the last answer. */
const END = "end";

function PromptBubble({ children }: { children: string }) {
  return (
    <HStack>
      <Spacer minLength={chat.bubbleInset} />
      <Text
        modifiers={[
          fontStyle("body"),
          fg.primary,
          padding({
            horizontal: chat.bubblePaddingX,
            vertical: chat.bubblePaddingY,
          }),
          fill(color.fill, "bubble"),
        ]}
      >
        {children}
      </Text>
    </HStack>
  );
}

/** Appears above the input once the newest message is out of sight. */
function ScrollToEndButton({
  shown,
  onPress,
}: {
  shown: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Button
      onPress={onPress}
      modifiers={[
        buttonStyle("plain"),
        accessibilityLabel(t("promptInput.scrollToEnd")),
        accessibilityHidden(!shown),
        scaleEffect(shown ? 1 : chat.scrollButtonMinScale),
        disabled(!shown),
        animation(spring, shown),
      ]}
    >
      <Image
        systemName="arrow.down"
        size={chat.scrollButtonIcon}
        color={color.label}
        modifiers={[
          // Only the arrow fades: the glass comes and goes by itself.
          opacity(shown ? 1 : 0),
          frame({ width: chat.scrollButton, height: chat.scrollButton }),
          contentShape(shapes.circle()),
          glassSurface("circle", { visible: shown }),
        ]}
      />
    </Button>
  );
}

/** What a chat with no messages yet shows. */
function EmptyChat({ title }: { title: string }) {
  const { t } = useTranslation();
  const { aboveSafeArea } = useTabBarInset();

  return (
    <VStack
      spacing={space.sm}
      modifiers={[
        padding({ horizontal: space.xxxl }),
        containerRelativeFrame({ axes: "vertical" }),
      ]}
    >
      <Text
        modifiers={[
          fontStyle("title2", { weight: "semibold" }),
          fg.primary,
          multilineTextAlignment("center"),
        ]}
      >
        {title}
      </Text>
      <Text
        modifiers={[
          fontStyle("subheadline"),
          fg.secondary,
          multilineTextAlignment("center"),
        ]}
      >
        {t("chat.empty")}
      </Text>
      <Spacer
        modifiers={[frame({ height: promptInput.height + aboveSafeArea })]}
      />
    </VStack>
  );
}

type ChatPageProps = {
  noteId: string;
  title: string;
};

/**
 * The chat about a note. The input rests above the tab bar, and moves down to
 * the keyboard, which covers the bar.
 */
export function ChatPage({ noteId, title }: ChatPageProps) {
  const { aboveSafeArea } = useTabBarInset();
  const insets = useSafeAreaInsets();
  const { exchanges, send } = useConversation(noteId);
  const [typing, setTyping] = useState(false);
  const position = useNativeState<string | null>(null);

  // On the UI thread, and over to React only when the answer changes.
  const [awayFromEnd, setAwayFromEnd] = useState(false);
  const wasAway = useSharedValue(false);
  const trackEnd = useScrollGeometryChange((geometry) => {
    "worklet";
    const left =
      geometry.contentHeight -
      geometry.contentOffsetY -
      geometry.containerHeight;
    const away = left > chat.scrollButtonAfter;
    if (away === wasAway.get()) return;
    wasAway.set(away);
    scheduleOnRN(setAwayFromEnd, away);
  });

  const latest = exchanges.at(-1)?.id;
  // Before iOS 18 there is no scroll geometry: compare where the two end.
  const contentEnd = useSharedValue(0);
  const viewEnd = useSharedValue(0);
  const compareEnds = () =>
    setAwayFromEnd(
      contentEnd.get() - viewEnd.get() > chat.scrollButtonAfter,
    );

  const scrollTo = useCallback(
    (target: string) => {
      withAnimation(Animation.default, () => {
        "worklet";
        position.set(target);
      });
    },
    [position],
  );

  const inputBlurHeight =
    insets.bottom +
    aboveSafeArea +
    space.sm +
    promptInput.height +
    chat.inputBlurRise;

  // Once the new exchange is laid out, so there is something to scroll to.
  useEffect(() => {
    if (latest === undefined) return;
    const frameId = requestAnimationFrame(() => scrollTo(latest));
    return () => cancelAnimationFrame(frameId);
  }, [latest, scrollTo]);

  return (
    <Host style={hostStyle.screen} seedColor={color.tint}>
      <ZStack
        alignment="bottom"
        modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity })]}
      >
        <ScrollView
          modifiers={[
            scrollEdgeEffectHidden(),
            scrollDismissesKeyboard("interactively"),
            scrollPosition(position, { anchor: "top" }),
            contentShape(shapes.rectangle()),
            onTapGesture(dismissKeyboard),
            ...(trackEnd ? [trackEnd] : []),
            ...(reportsScrollGeometry
              ? []
              : [
                  onGeometryChange(({ y, height }) => {
                    viewEnd.set(y + height);
                    compareEnds();
                  }),
                ]),
          ]}
        >
          {exchanges.length === 0 ? (
            <EmptyChat title={title} />
          ) : (
            <VStack
              alignment="leading"
              spacing={chat.gap - chat.exchangeTop}
              modifiers={[
                scrollTargetLayout(),
                padding({ horizontal: space.lg }),
              ]}
            >
              {exchanges.map((exchange) => (
                <VStack
                  key={exchange.id}
                  alignment="leading"
                  spacing={chat.gap}
                  modifiers={[
                    flexLeading,
                    padding({ top: chat.exchangeTop }),
                    id(exchange.id),
                  ]}
                >
                  <PromptBubble>{exchange.prompt}</PromptBubble>
                  <Markdown source={exchange.response} />
                </VStack>
              ))}
              {/* Room for the input, so the end of the chat clears it. */}
              <Spacer
                modifiers={[
                  frame({ height: aboveSafeArea + promptInput.height + space.md }),
                  id(END),
                  ...(reportsScrollGeometry
                    ? []
                    : [
                        onGeometryChange(({ y, height }) => {
                          contentEnd.set(y + height);
                          compareEnds();
                        }),
                      ]),
                ]}
              />
            </VStack>
          )}
        </ScrollView>
        {/* Full behind the input, so nothing shows around it. It runs on into
            the safe area, and rides on the keyboard with it. */}
        <Group
          modifiers={[
            frame({ height: inputBlurHeight }),
            padding({ bottom: -insets.bottom }),
          ]}
        >
          <RNHostView>
            <ProgressiveBlur
              edge="bottom"
              height={inputBlurHeight}
              ramp={chat.inputBlurRamp}
              color={color.groupedBackground}
            />
          </RNHostView>
        </Group>
        <VStack
          spacing={chat.scrollButtonGap}
          modifiers={[
            padding({ bottom: typing ? 0 : aboveSafeArea }),
            animation(spring, typing),
          ]}
        >
          <ScrollToEndButton
            shown={awayFromEnd}
            onPress={() => scrollTo(END)}
          />
          <PromptInput
            onSend={send}
            onFocusChange={setTyping}
          />
        </VStack>
      </ZStack>
    </Host>
  );
}
