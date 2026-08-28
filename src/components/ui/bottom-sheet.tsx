import { buttonBorder, fg, pad } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  BottomSheet as NativeBottomSheet,
  Button,
  Group,
  Overlay,
  type BottomSheetProps as NativeBottomSheetProps,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  labelStyle,
  presentationBackgroundInteraction,
  presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";

export type BottomSheetProps = NativeBottomSheetProps & {
  /** Trailing glass close button. Hidden when omitted. */
  closeButton?: boolean;
};

export function BottomSheet({
  closeButton = false,
  children,
  onIsPresentedChange,
  ...props
}: BottomSheetProps) {
  const { t } = useTranslation();

  if (!closeButton) {
    return (
      <NativeBottomSheet
        onIsPresentedChange={onIsPresentedChange}
        {...props}
      >
        {children}
      </NativeBottomSheet>
    );
  }

  return (
    <NativeBottomSheet onIsPresentedChange={onIsPresentedChange} {...props}>
      <Group
        modifiers={[
          presentationDragIndicator("hidden"),
          presentationBackgroundInteraction("disabled"),
        ]}
      >
        <Overlay alignment="topTrailing">
          {children}
          <Overlay.Content>
            <Group modifiers={[pad.all("lg")]}>
              <Button
                label={t("actions.close")}
                systemImage="xmark"
                onPress={() => onIsPresentedChange(false)}
                modifiers={[
                  buttonStyle("glass"),
                  buttonBorder.circle,
                  labelStyle("iconOnly"),
                  controlSize("large"),
                  fg.primary,
                ]}
              />
            </Group>
          </Overlay.Content>
        </Overlay>
      </Group>
    </NativeBottomSheet>
  );
}
