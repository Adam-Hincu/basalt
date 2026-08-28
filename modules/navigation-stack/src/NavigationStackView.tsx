import { createViewModifierEventListener } from "@expo/ui/swift-ui/modifiers";
import { requireNativeView } from "expo";

import type {
  NavigationHeaderProps,
  NavigationStackProps,
  NavigationToolbarProps,
} from "./NavigationStack.types";

const NativeNavigationStack = requireNativeView<NavigationStackProps>(
  "NavigationStack",
  "NavigationStackView",
);

const NativeNavigationHeader = requireNativeView<NavigationHeaderProps>(
  "NavigationStack",
  "NavigationHeaderView",
);

const NativeToolbarItem = requireNativeView<
  Omit<NavigationToolbarProps, "id"> & { itemId?: string }
>("NavigationStack", "ToolbarItemView");

function Header({
  children,
  titleDisplayMode = "inline",
  ...props
}: NavigationHeaderProps) {
  return (
    <NativeNavigationHeader titleDisplayMode={titleDisplayMode} {...props}>
      {children}
    </NativeNavigationHeader>
  );
}

function Toolbar({ id, children, ...props }: NavigationToolbarProps) {
  return (
    <NativeToolbarItem itemId={id} {...props}>
      {children}
    </NativeToolbarItem>
  );
}

function NavigationStack({
  modifiers,
  children,
  ...props
}: NavigationStackProps) {
  return (
    <NativeNavigationStack
      modifiers={modifiers}
      {...(modifiers ? createViewModifierEventListener(modifiers) : undefined)}
      {...props}
    >
      {children}
    </NativeNavigationStack>
  );
}

export const NavigationStackView = Object.assign(NavigationStack, {
  Header,
  Toolbar,
});
