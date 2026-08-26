import { buttonBorder, color, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  Group,
  HStack,
  BottomSheet as NativeBottomSheet,
  Overlay,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  labelStyle,
  presentationBackground,
} from "@expo/ui/swift-ui/modifiers";
import { Children, type ComponentProps, type ReactNode } from "react";

type NativeBottomSheetProps = ComponentProps<typeof NativeBottomSheet>;
type NativeButtonProps = ComponentProps<typeof Button>;

const chromeButtonModifiers = [
  buttonStyle("glass"),
  labelStyle("iconOnly"),
  buttonBorder.circle,
  controlSize("small"),
] as const;

/** Scroll clearance so list rows sit below the overlay close chrome. */
export const sheetChromeClearance = space.md * 2 + space.xxxl;

export type BottomSheetButtonProps = Omit<NativeButtonProps, "children"> & {
  label: string;
  systemImage: NonNullable<NativeButtonProps["systemImage"]>;
};

/** Glass circular toolbar control — same chrome as the sheet close button. */
export function BottomSheetButton({
  modifiers = [],
  ...props
}: BottomSheetButtonProps) {
  return <Button {...props} modifiers={[...chromeButtonModifiers, ...modifiers]} />;
}

export type BottomSheetProps = Omit<NativeBottomSheetProps, "children"> & {
  /** Presentation modifiers applied on the sheet Group. */
  modifiers?: ComponentProps<typeof Group>["modifiers"];
  /** System close control in the top-trailing corner. */
  closeButton?: boolean;
  /** Extra top-trailing controls. Rendered leading the close button. */
  toolbar?: ReactNode;
  /** Called when the close button is pressed, before the sheet dismisses. */
  onClose?: () => void;
  children: ReactNode;
};

function BottomSheetRoot({
  children,
  modifiers = [],
  closeButton = false,
  toolbar,
  onClose,
  onIsPresentedChange,
  ...props
}: BottomSheetProps) {
  const { t } = useTranslation();
  const actions = Children.toArray(toolbar);
  const showChrome = closeButton || actions.length > 0;

  const content = showChrome ? (
    <Overlay alignment="topTrailing">
      {children}
      <Overlay.Content>
        <HStack spacing={space.sm} alignment="center" modifiers={[pad.x("lg"), pad.y("md")]}>
          {actions}
          {closeButton ? (
            <Button
              label={t("common.close")}
              systemImage="xmark"
              modifiers={[...chromeButtonModifiers]}
              onPress={() => {
                onClose?.();
                onIsPresentedChange(false);
              }}
            />
          ) : null}
        </HStack>
      </Overlay.Content>
    </Overlay>
  ) : (
    children
  );

  return (
    <NativeBottomSheet {...props} onIsPresentedChange={onIsPresentedChange}>
      <Group
        modifiers={[
          presentationBackground(color.background as string),
          ...modifiers,
        ]}
      >
        {content}
      </Group>
    </NativeBottomSheet>
  );
}

export const BottomSheet = Object.assign(BottomSheetRoot, {
  Button: BottomSheetButton,
});
