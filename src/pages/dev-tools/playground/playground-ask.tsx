import { Markdown } from "@/components/markdown";
import { PromptInput } from "@/components/prompt-input";
import { ContentUnavailable } from "@/components/ui/empty-state";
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
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import {
  Button,
  Host,
  HStack,
  ScrollView,
  Spacer,
  Text,
  useNativeState,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  buttonStyle,
  containerRelativeFrame,
  contentShape,
  frame,
  id,
  onTapGesture,
  padding,
  scrollDismissesKeyboard,
  scrollPosition,
  scrollTargetLayout,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useState } from "react";

import { dismissKeyboard } from "../../../../modules/native-window";
import { EXAMPLE_RESPONSES, type ExampleKey } from "./example-responses";
import { PlaygroundToolbar } from "./playground-toolbar";

/** Past this many characters, blocks load as they scroll into view. */
const LONG_RESPONSE = 4000;

const spring = Animation.spring(promptInput.spring);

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
          fill("secondaryGroupedBackground", "bubble"),
        ]}
      >
        {children}
      </Text>
    </HStack>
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
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [typing, setTyping] = useState(false);
  const position = useNativeState<string | null>(null);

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
    const frameId = requestAnimationFrame(() => position.set(latest));
    return () => cancelAnimationFrame(frameId);
  }, [latest, position]);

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
                  padding({
                    top: space.lg,
                    horizontal: space.lg,
                    bottom: aboveSafeArea + promptInput.height + space.xxxl,
                  }),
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
              </VStack>
            )}
          </ScrollView>
          <VStack
            modifiers={[
              padding({ bottom: typing ? 0 : aboveSafeArea }),
              animation(spring, typing),
            ]}
          >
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
