import { buttonBorder, color, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  Group,
  HStack,
  BottomSheet as NativeBottomSheet,
  Spacer,
  VStack,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  disabled as disabledModifier,
  fixedSize,
  frame,
  labelStyle,
  layoutPriority,
  presentationBackground,
  tint,
  zIndex,
} from "@expo/ui/swift-ui/modifiers";
import { Stack, type StackToolbarButtonProps, type StackToolbarProps } from "expo-router";
import {
  Children,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";

type NativeBottomSheetProps = ComponentProps<typeof NativeBottomSheet>;
type ToolbarPlacement = NonNullable<StackToolbarProps["placement"]>;

const toolbarInset = "lg" as const;

export type BottomSheetToolbarProps = Pick<
  StackToolbarProps,
  "children" | "placement"
>;

export type BottomSheetToolbarButtonProps = StackToolbarButtonProps;

type SystemImage = NonNullable<ComponentProps<typeof Button>["systemImage"]>;

function toolbarTitle(props: StackToolbarButtonProps): string {
  if (typeof props.children === "string" && props.children.length > 0) {
    return props.children;
  }
  return props.accessibilityLabel ?? "";
}

function toolbarIcon(icon: StackToolbarButtonProps["icon"]): SystemImage | undefined {
  return typeof icon === "string" ? (icon as SystemImage) : undefined;
}

/** Liquid-glass toolbar control. Every sheet chrome button uses this chrome. */
export function BottomSheetToolbarButton({
  hidden = false,
  disabled = false,
  icon,
  children,
  accessibilityLabel,
  tintColor,
  variant = "plain",
  onPress,
}: BottomSheetToolbarButtonProps) {
  if (hidden) {
    return null;
  }

  const systemImage = toolbarIcon(icon);
  const label = toolbarTitle({ icon, children, accessibilityLabel });

  return (
    <Button
      label={label || systemImage || " "}
      systemImage={systemImage}
      modifiers={[
        buttonStyle(variant === "prominent" ? "glassProminent" : "glass"),
        // Match Stack.Toolbar.Button — compact nav-bar glass, not extraLarge sheet glass.
        controlSize("small"),
        ...(systemImage != null
          ? [labelStyle("iconOnly" as const), buttonBorder.circle]
          : [buttonBorder.capsule]),
        ...(disabled ? [disabledModifier(true)] : []),
        ...(tintColor != null
          ? [tint(tintColor as typeof color.destructive)]
          : []),
      ]}
      onPress={onPress}
    />
  );
}

function BottomSheetToolbar(_props: BottomSheetToolbarProps) {
  return null;
}

function isToolbar(
  child: ReactNode,
): child is ReactElement<BottomSheetToolbarProps> {
  return (
    isValidElement(child) &&
    (child.type === BottomSheetToolbar || child.type === Stack.Toolbar)
  );
}

function isToolbarButton(
  child: ReactNode,
): child is ReactElement<BottomSheetToolbarButtonProps> {
  return (
    isValidElement(child) &&
    (child.type === BottomSheetToolbarButton ||
      child.type === Stack.Toolbar.Button)
  );
}

function renderToolbarItem(child: ReactNode, index: number): ReactNode {
  if (isToolbarButton(child)) {
    return <BottomSheetToolbarButton key={index} {...child.props} />;
  }
  return child;
}

function splitSheetChildren(children: ReactNode) {
  const left: ReactNode[] = [];
  const right: ReactNode[] = [];
  const rest: ReactNode[] = [];

  Children.forEach(children, (child) => {
    if (!isToolbar(child)) {
      rest.push(child);
      return;
    }

    const placement: ToolbarPlacement = child.props.placement ?? "right";
    if (placement !== "left" && placement !== "right") {
      return;
    }

    const items = Children.map(child.props.children, renderToolbarItem) ?? [];
    if (placement === "left") {
      left.push(...items);
    } else {
      right.push(...items);
    }
  });

  return { left, right, content: rest };
}

export type BottomSheetProps = Omit<NativeBottomSheetProps, "children"> & {
  /** Presentation modifiers applied on the sheet Group. */
  modifiers?: ComponentProps<typeof Group>["modifiers"];
  /** Trailing close control. Same liquid-glass chrome as other toolbar buttons. */
  closeButton?: boolean;
  /** Called when the close button is pressed, before the sheet dismisses. */
  onClose?: () => void;
  children: ReactNode;
};

function BottomSheetRoot({
  children,
  modifiers = [],
  closeButton = false,
  onClose,
  onIsPresentedChange,
  ...props
}: BottomSheetProps) {
  const { t } = useTranslation();
  const { left, right, content } = splitSheetChildren(children);
  const showChrome = closeButton || left.length > 0 || right.length > 0;
  const body = content.length === 1 ? content[0] : <Group>{content}</Group>;

  const chrome = showChrome ? (
    <VStack
      spacing={0}
      alignment="center"
      modifiers={[
        frame({
          maxWidth: Infinity,
          maxHeight: Infinity,
          alignment: "top",
        }),
      ]}
    >
      <HStack
        alignment="center"
        modifiers={[
          frame({ maxWidth: Infinity }),
          pad.all(toolbarInset),
          controlSize("small"),
          fixedSize({ horizontal: false, vertical: true }),
          layoutPriority(1),
          zIndex(1),
        ]}
      >
        <HStack spacing={space.sm} alignment="center">
          {left}
        </HStack>
        <Spacer />
        <HStack spacing={space.sm} alignment="center">
          {right}
          {closeButton ? (
            <BottomSheetToolbarButton
              icon="xmark"
              accessibilityLabel={t("common.close")}
              onPress={() => {
                onClose?.();
                onIsPresentedChange(false);
              }}
            />
          ) : null}
        </HStack>
      </HStack>
      <Group
        modifiers={[
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: "top" }),
        ]}
      >
        {body}
      </Group>
    </VStack>
  ) : (
    body
  );

  return (
    <NativeBottomSheet {...props} onIsPresentedChange={onIsPresentedChange}>
      <Group
        modifiers={[
          presentationBackground(color.background as string),
          ...modifiers,
        ]}
      >
        {chrome}
      </Group>
    </NativeBottomSheet>
  );
}

export const BottomSheet = Object.assign(BottomSheetRoot, {
  Toolbar: Object.assign(BottomSheetToolbar, {
    Button: BottomSheetToolbarButton,
  }),
  Button: BottomSheetToolbarButton,
});
