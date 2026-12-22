import { PromptInput } from "@/components/prompt-input";
import { ContentUnavailable } from "@/components/ui/empty-state";
import {
  capsule,
  color,
  fg,
  fontStyle,
  hostStyle,
  promptInput,
  sidebar,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import {
  Host,
  HStack,
  ScrollView,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  background,
  containerRelativeFrame,
  frame,
  padding,
  scrollDismissesKeyboard,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";

const spring = Animation.spring(promptInput.spring);

/**
 * Prompt input over the messages sent with it. Nothing answers. The input rests
 * above the tab bar, and moves down to the keyboard, which covers the bar.
 */
export function AskTab() {
  const { t } = useTranslation();
  const { aboveSafeArea } = useTabBarInset();
  const [messages, setMessages] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);

  return (
    <Host style={hostStyle.screen} seedColor={color.tint}>
      <ZStack
        alignment="bottom"
        modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity })]}
      >
        <ScrollView modifiers={[scrollDismissesKeyboard("interactively")]}>
          {messages.length === 0 ? (
            <VStack modifiers={[containerRelativeFrame({ axes: "vertical" })]}>
              <ContentUnavailable
                title={t("devTools.playground.title")}
                description={t("devTools.playground.description")}
                systemImage="hammer"
              />
            </VStack>
          ) : (
            <VStack
              spacing={space.sm}
              modifiers={[
                padding({
                  top: sidebar.headerHeight,
                  horizontal: space.lg,
                  bottom: aboveSafeArea + promptInput.height + space.xxxl,
                }),
              ]}
            >
              {messages.map((message, index) => (
                <HStack key={index}>
                  <Spacer minLength={space.xxxl} />
                  <Text
                    modifiers={[
                      fontStyle("body"),
                      fg.primary,
                      padding({ horizontal: space.lg, vertical: space.md }),
                      background(color.secondaryGroupedBackground, capsule),
                    ]}
                  >
                    {message}
                  </Text>
                </HStack>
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
            onSend={(message) => setMessages((sent) => [...sent, message])}
            onFocusChange={setTyping}
          />
        </VStack>
      </ZStack>
    </Host>
  );
}
