import { Markdown } from "@/components/markdown";
import { PromptInput } from "@/components/prompt-input";
import {
  SignInSheet,
  useSignInGate,
  useSignInText,
} from "@/components/sign-in";
import { ContentUnavailable } from "@/components/ui/empty-state";
import { scrollEdgeEffectHidden } from "@/components/ui/navigation-stack";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { Spinner } from "@/components/ui/spinner";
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
import { loadNoteContent, useNoteContent } from "@/note-content";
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
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { dismissKeyboard } from "../../../modules/native-window";
import {
  isAnswering,
  resolveProblem,
  sendMessage,
  stopAnswer,
  useConversation,
  type Exchange,
} from "./conversation";
import { ProblemCard } from "./problem-card";
import { Thinking } from "./thinking";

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

/** In place of the messages, centered between the bars. */
function ChatPlaceholder({ children }: { children: ReactNode }) {
  const { aboveSafeArea } = useTabBarInset();

  return (
    <VStack
      spacing={0}
      modifiers={[containerRelativeFrame({ axes: "vertical" })]}
    >
      <VStack
        modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity })]}
      >
        {children}
      </VStack>
      <Spacer
        modifiers={[frame({ height: promptInput.height + aboveSafeArea })]}
      />
    </VStack>
  );
}

/** Not before it is worth it: a note is usually there right away. */
function LateSpinner({ label }: { label: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setShown(true), 300);
    return () => clearTimeout(timeout);
  }, []);

  return shown ? <Spinner label={label} /> : null;
}

/** A question and its answer, as far as it got. */
function ExchangeView({
  exchange: { prompt, response, state },
  onResolve,
}: {
  exchange: Exchange;
  /** Left out for all but the newest. */
  onResolve?: () => void;
}) {
  return (
    <>
      <PromptBubble>{prompt}</PromptBubble>
      {response ? <Markdown source={response} /> : null}
      {state.step === "waiting" ? <Thinking since={state.since} /> : null}
      {state.step === "problem" ? (
        <ProblemCard problem={state.problem} onResolve={onResolve} />
      ) : null}
    </>
  );
}

type ChatPageProps = {
  noteId: string;
};

/**
 * The chat about a note. The input rests above the tab bar, and moves down to
 * the keyboard, which covers the bar.
 */
export function ChatPage({ noteId }: ChatPageProps) {
  const { t } = useTranslation();
  const { aboveSafeArea } = useTabBarInset();
  const insets = useSafeAreaInsets();
  const exchanges = useConversation(noteId);
  const note = useNoteContent(noteId);
  const gate = useSignInGate();
  const signInText = useSignInText("chat");
  const [typing, setTyping] = useState(false);
  const position = useNativeState<string | null>(null);
  const opened = useRef(false);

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

  const newest = exchanges.at(-1);
  const latest = newest?.id;
  const answering = isAnswering(newest);
  const noteFailed = exchanges.length === 0 && note.status === "failed";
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

  // Once the new exchange is laid out, so there is something to scroll to. A
  // chat opens there without moving. Besides, an animation runs a moment later,
  // and crashes if the chat was left by then and took `position` with it.
  useEffect(() => {
    if (latest === undefined) return;
    const frameId = requestAnimationFrame(() => {
      if (opened.current) scrollTo(latest);
      else position.set(latest);
      opened.current = true;
    });
    return () => cancelAnimationFrame(frameId);
  }, [latest, position, scrollTo]);

  const send = (prompt: string, clear: () => void) =>
    gate.run(() => {
      clear();
      sendMessage(noteId, prompt);
    });

  return (
    <>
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
              <ChatPlaceholder>
                {note.status === "ready" ? (
                  <ContentUnavailable
                    title={t("chat.empty.title")}
                    description={t("chat.empty.description")}
                    systemImage="bubble.left"
                  />
                ) : note.status === "failed" ? (
                  <ContentUnavailable
                    title={t("note.failed.title")}
                    description={t("chat.noteFailed")}
                    systemImage="exclamationmark.triangle"
                    action={{
                      label: t("actions.tryAgain"),
                      onPress: () => void loadNoteContent(noteId),
                    }}
                  />
                ) : (
                  <LateSpinner label={t("chat.noteLoading")} />
                )}
              </ChatPlaceholder>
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
                    <ExchangeView
                      exchange={exchange}
                      onResolve={
                        exchange === newest
                          ? () => gate.run(() => resolveProblem(noteId))
                          : undefined
                      }
                    />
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
            {noteFailed ? null : (
              <PromptInput
                onSend={send}
                answering={answering}
                onStop={() => stopAnswer(noteId)}
                onFocusChange={setTyping}
              />
            )}
          </VStack>
        </ZStack>
      </Host>
      <SignInSheet {...gate.sheet} {...signInText} />
    </>
  );
}
