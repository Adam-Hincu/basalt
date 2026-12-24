import { chat, color, fontStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Mask, Overlay, Rectangle, Text, ZStack } from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  animation,
  Animation,
  foregroundStyle,
  frame,
  offset,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";

/** When the text changes, in ms since the question. */
const READING_AFTER = 4000;
const LONG_AFTER = 15_000;

/** There is no "forever": at under two seconds each, this is days. */
const SWEEPS = 1_000_000;

const textStyle = fontStyle("body", { weight: "medium" });

const shineStyle = foregroundStyle({
  type: "linearGradient",
  colors: ["transparent", color.label, "transparent"],
  startPoint: { x: 0, y: 0.5 },
  endPoint: { x: 1, y: 0.5 },
});

const sweep = Animation.linear({ duration: chat.shineSeconds }).repeat({
  repeatCount: SWEEPS,
  autoreverses: false,
});

function useStage(since: number) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const waits = [READING_AFTER, LONG_AFTER]
      .map((after) => since + after - Date.now())
      .filter((left) => left > 0);
    const timers = waits.map((left) =>
      setTimeout(() => setNow(Date.now()), left + 1),
    );
    return () => timers.forEach(clearTimeout);
  }, [since]);

  const waited = now - since;
  if (waited >= LONG_AFTER) return "long";
  return waited >= READING_AFTER ? "reading" : "start";
}

/** Gray text with a neutral shine going over it. The letters stay still. */
export function Thinking({ since }: { since: number }) {
  const { t } = useTranslation();
  const text = t(`chat.thinking.${useStage(since)}`);
  const still = useReducedMotion();
  const [moving, setMoving] = useState(false);

  useEffect(() => setMoving(true), []);

  const words = (
    <Text
      modifiers={[
        textStyle,
        foregroundStyle({ type: "color", color: color.secondaryLabel }),
      ]}
    >
      {text}
    </Text>
  );
  if (still) return words;

  return (
    <Overlay alignment="leading">
      {words}
      <Overlay.Content>
        <Mask alignment="leading" modifiers={[accessibilityHidden(true)]}>
          {/* As large as the text, so the mask is not squeezed into the shine. */}
          <ZStack
            alignment="leading"
            modifiers={[
              frame({
                maxWidth: Infinity,
                maxHeight: Infinity,
                alignment: "leading",
              }),
            ]}
          >
            <Rectangle
              modifiers={[
                shineStyle,
                frame({ width: chat.shineWidth }),
                offset({ x: moving ? chat.shineTravel : -chat.shineWidth }),
                animation(sweep, moving),
              ]}
            />
          </ZStack>
          <Mask.Content>
            <Text modifiers={[textStyle]}>{text}</Text>
          </Mask.Content>
        </Mask>
      </Overlay.Content>
    </Overlay>
  );
}
