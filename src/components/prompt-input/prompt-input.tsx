import {
  color,
  fontStyle,
  glassSurface,
  promptInput,
  promptInputSurface,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  HStack,
  Image,
  Rectangle,
  Spacer,
  TextField,
  useNativeState,
  ZStack,
  type TextFieldRef,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  background,
  buttonStyle,
  contentShape,
  disabled,
  frame,
  foregroundStyle,
  lineLimit,
  onTapGesture,
  padding,
  shapes,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { useRef, useState } from "react";

/** Text inset that clears a button on either side of the closed field. */
const besideControl =
  promptInput.inset + promptInput.control + promptInput.gap;

const spring = Animation.spring(promptInput.spring);

const controlFrame = frame({
  width: promptInput.control,
  height: promptInput.control,
});

const controlGlass = glassSurface("circle", {
  fallback: promptInput.controlFill,
});

export type PromptInputProps = {
  /** Call `clear` once it is sent. Until then the text stays. */
  onSend: (text: string, clear: () => void) => void;
  /** An answer is on its way: a stop button takes the place of send. */
  answering?: boolean;
  onStop?: () => void;
  onAdd?: () => void;
  /** The field gained or lost the keyboard. */
  onFocusChange?: (focused: boolean) => void;
  placeholder?: string;
};

/**
 * Glass field with an add button and a send button, or stop during an answer. It is a compact capsule
 * until it is focused, then it widens and the text moves above the buttons.
 * Closed, it grows with text of more than one line rather than cutting it off.
 */
export function PromptInput({
  onSend,
  answering = false,
  onStop,
  onAdd,
  onFocusChange,
  placeholder,
}: PromptInputProps) {
  const { t } = useTranslation();
  const text = useNativeState("");
  const field = useRef<TextFieldRef>(null);
  const [open, setOpen] = useState(false);
  const [canSend, setCanSend] = useState(false);

  const send = () => {
    const message = text.get().trim();
    if (!message) return;
    onSend(message, () => {
      text.set("");
      setCanSend(false);
    });
  };

  return (
    <ZStack
      alignment="bottom"
      modifiers={[
        contentShape(shapes.rectangle()),
        onTapGesture(() => void field.current?.focus()),
        promptInputSurface,
        padding({
          horizontal: open ? promptInput.openMargin : promptInput.margin,
          bottom: space.sm,
        }),
        animation(spring, open),
        animation(spring, canSend),
      ]}
    >
      {/* Same modifiers open and closed, only new values: swapping one would
          rebuild the field and drop its focus. The line limit stays the same
          too: changing it turns the text into a scroll view for a moment, which
          makes it tremble while the field moves. */}
      <TextField
        ref={field}
        text={text}
        axis="vertical"
        placeholder={placeholder ?? t("promptInput.placeholder")}
        onFocusChange={(focused) => {
          setOpen(focused);
          onFocusChange?.(focused);
        }}
        onTextChange={(value) => setCanSend(value.trim().length > 0)}
        modifiers={[
          fontStyle("body"),
          tint(color.label),
          lineLimit(promptInput.maxLines),
          frame({
            minHeight: open
              ? promptInput.control
              : promptInput.height - 2 * promptInput.paddingY,
          }),
          padding({
            top: open ? promptInput.openPaddingTop : promptInput.paddingY,
            bottom: open ? besideControl : promptInput.paddingY,
            horizontal: open ? promptInput.gap : besideControl,
          }),
        ]}
      />
      {/* At rest the text is not a scroll view to drag, only a place to tap. */}
      {open ? null : (
        <Rectangle
          modifiers={[
            foregroundStyle("transparent"),
            frame({ maxWidth: Infinity, maxHeight: promptInput.height }),
            contentShape(shapes.rectangle()),
            onTapGesture(() => void field.current?.focus()),
          ]}
        />
      )}
      <HStack spacing={0} modifiers={[padding({ all: promptInput.inset })]}>
        <Button
          onPress={onAdd}
          modifiers={[
            buttonStyle("plain"),
            accessibilityLabel(t("promptInput.add")),
          ]}
        >
          <Image
            systemName="plus"
            size={promptInput.icon}
            color={color.label}
            modifiers={[
              controlFrame,
              controlGlass,
              contentShape(shapes.circle()),
            ]}
          />
        </Button>
        <Spacer />
        {answering ? (
          <Button
            key="stop"
            onPress={onStop}
            modifiers={[
              buttonStyle("plain"),
              accessibilityLabel(t("promptInput.stop")),
            ]}
          >
            <Image
              systemName="stop.fill"
              size={promptInput.stopIcon}
              color={color.background}
              modifiers={[
                controlFrame,
                background(color.label, shapes.circle()),
                contentShape(shapes.circle()),
              ]}
            />
          </Button>
        ) : (
          <Button
            key="send"
            onPress={send}
            modifiers={[
              buttonStyle("plain"),
              accessibilityLabel(t("promptInput.send")),
              disabled(!canSend),
            ]}
          >
            <Image
              systemName="arrow.up"
              size={promptInput.icon}
              color={canSend ? color.label : color.tertiaryLabel}
              modifiers={[
                controlFrame,
                controlGlass,
                contentShape(shapes.circle()),
              ]}
            />
          </Button>
        )}
      </HStack>
    </ZStack>
  );
}
