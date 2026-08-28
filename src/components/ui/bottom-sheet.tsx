import { buttonBorder, fg, pad } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  Group,
  BottomSheet as NativeBottomSheet,
  Overlay,
  type BottomSheetProps as NativeBottomSheetProps,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  labelStyle,
} from "@expo/ui/swift-ui/modifiers";

export type BottomSheetProps = NativeBottomSheetProps & {
  /** Trailing glass close button. Off by default. */
  closeButton?: boolean;
};

export function BottomSheet({
  closeButton = false,
  children,
  onIsPresentedChange,
  ...props
}: BottomSheetProps) {
  const { t } = useTranslation();

  return (
    <NativeBottomSheet onIsPresentedChange={onIsPresentedChange} {...props}>
      {closeButton ? (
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
      ) : (
        children
      )}
    </NativeBottomSheet>
  );
}
