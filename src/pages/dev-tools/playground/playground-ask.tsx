import { Markdown } from "@/components/markdown";
import { PromptInput } from "@/components/prompt-input";
import { ContentUnavailable } from "@/components/ui/empty-state";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import {
  buttonBorder,
  chat,
  color,
  fg,
  fill,
  flexLeading,
  fontStyle,
  hostStyle,
  promptInput,
  shadows,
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
  background,
  Animation,
  buttonStyle,
  containerRelativeFrame,
  contentShape,
  frame,
  id,
  onTapGesture,
  opacity,
  padding,
  scaleEffect,
  scrollDismissesKeyboard,
  scrollPosition,
  scrollTargetLayout,
  shadow,
  shapes,
  useScrollGeometryChange,
} from "@expo/ui/swift-ui/modifiers";
import { useCallback, useEffect, useState } from "react";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { dismissKeyboard } from "../../../../modules/native-window";
import { EXAMPLE_RESPONSES, type ExampleKey } from "./example-responses";
import { PlaygroundToolbar } from "./playground-toolbar";

/** Past this many characters, blocks load as they scroll into view. */
const LONG_RESPONSE = 4000;

const spring = Animation.spring(promptInput.spring);

/** Scroll target under the last answer. */
const END = "end";

type Exchange = { id: string; prompt: string; response: string };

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
          fill("fill", "bubble"),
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
        // Fully transparent, it takes no touches either.
        opacity(shown ? 1 : 0),
        animation(spring, shown),
      ]}
    >
      <Image
        systemName="arrow.down"
        size={chat.scrollButtonIcon}
        color={color.label}
        modifiers={[
          frame({ width: chat.scrollButton, height: chat.scrollButton }),
          background(color.secondaryGroupedBackground, shapes.circle()),
          contentShape(shapes.circle()),
          shadow({
            radius: shadows.soft.radius,
            y: shadows.soft.y,
            color: `rgba(0, 0, 0, ${shadows.soft.opacity})`,
          }),
        ]}
      />
    </Button>
  );
}

/**
 * A chat with canned answers: pick one, or send anything for the next one. The
 * input rests above the tab bar, and moves down to the keyboard, which covers
 * the bar.
 */
export function PlaygroundAsk() {
  const { t } = useTranslation();
  const { aboveSafeArea } = useTabBarInset();
  const insets = useSafeAreaInsets();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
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

  const ask = (prompt: string, key?: ExampleKey) => {
    const example =
      EXAMPLE_RESPONSES.find((item) => item.key === key) ??
      EXAMPLE_RESPONSES[exchanges.length % EXAMPLE_RESPONSES.length];
    setExchanges((all) => [
      ...all,
      { id: String(all.length), prompt, response: example.source },
    ]);
  };

  // Once the new exchange is laid out, so there is something to scroll to.
  const latest = exchanges.at(-1)?.id;
  useEffect(() => {
    if (latest === undefined) return;
    const frameId = requestAnimationFrame(() => scrollTo(latest));
    return () => cancelAnimationFrame(frameId);
  }, [latest, scrollTo]);

  return (
    <>
      <PlaygroundToolbar />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <ZStack
          alignment="bottom"
          modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity })]}
        >
          <ScrollView
            modifiers={[
              scrollDismissesKeyboard("interactively"),
              scrollPosition(position, { anchor: "top" }),
              contentShape(shapes.rectangle()),
              onTapGesture(dismissKeyboard),
              ...(trackEnd ? [trackEnd] : []),
            ]}
          >
            {exchanges.length === 0 ? (
              <VStack
                spacing={space.sm}
                modifiers={[containerRelativeFrame({ axes: "vertical" })]}
              >
                <ContentUnavailable
                  title={t("devTools.playground.title")}
                  description={t("devTools.playground.description")}
                  systemImage="hammer"
                />
                {EXAMPLE_RESPONSES.map(({ key }) => {
                  const label = t(`devTools.playground.examples.${key}`);
                  return (
                    <Button
                      key={key}
                      label={label}
                      onPress={() => ask(label, key)}
                      modifiers={[buttonStyle("bordered"), buttonBorder.capsule]}
                    />
                  );
                })}
                <Spacer minLength={promptInput.height + aboveSafeArea} />
              </VStack>
            ) : (
              <VStack
                alignment="leading"
                spacing={chat.gap}
                modifiers={[
                  scrollTargetLayout(),
                  padding({ top: space.lg, horizontal: space.lg }),
                ]}
              >
                {exchanges.map((exchange) => (
                  <VStack
                    key={exchange.id}
                    alignment="leading"
                    spacing={chat.gap}
                    modifiers={[flexLeading, id(exchange.id)]}
                  >
                    <PromptBubble>{exchange.prompt}</PromptBubble>
                    <Markdown
                      source={exchange.response}
                      hosted={false}
                      lazy={exchange.response.length > LONG_RESPONSE}
                    />
                  </VStack>
                ))}
                {/* Room for the input, so the end of the chat clears it. */}
                <Spacer
                  modifiers={[
                    frame({ height: aboveSafeArea + promptInput.height + space.md }),
                    id(END),
                  ]}
                />
              </VStack>
            )}
          </ScrollView>
          {/* Even behind the whole input, so it reads the same at any size. It
              runs on into the safe area, and rides on the keyboard with it. */}
          <Group
            modifiers={[
              frame({ maxWidth: Infinity, height: inputBlurHeight }),
              padding({ bottom: -insets.bottom }),
            ]}
          >
            <RNHostView>
              <ProgressiveBlur
                edge="bottom"
                height={inputBlurHeight}
                ramp={chat.inputBlurRise}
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
              onSend={(message) => ask(message)}
              onFocusChange={setTyping}
            />
          </VStack>
        </ZStack>
      </Host>
    </>
  );
}
