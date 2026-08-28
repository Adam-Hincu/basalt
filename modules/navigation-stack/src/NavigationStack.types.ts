import type { CommonViewModifierProps } from "@expo/ui/swift-ui";
import type { Color } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export type TitleDisplayMode = "automatic" | "inline" | "large";

export type ToolbarTitleDisplayMode =
  | "automatic"
  | "inline"
  | "large"
  | "inlineLarge";

export type Visibility = "automatic" | "visible" | "hidden";

export type ToolbarPlacement =
  | "automatic"
  | "principal"
  | "status"
  | "primaryAction"
  | "confirmationAction"
  | "cancellationAction"
  | "destructiveAction"
  | "navigationBarLeading"
  | "navigationBarTrailing"
  | "topBarLeading"
  | "topBarTrailing"
  | "bottomBar"
  | "keyboard";

export type ToolbarRole =
  | "automatic"
  | "navigationStack"
  | "browser"
  | "editor";

export type ToolbarColorScheme = "light" | "dark";

export type ToolbarBar = "navigationBar" | "tabBar" | "bottomBar";

/** SwiftUI navigation-bar chrome. Every field is optional and JS-driven. */
export type NavigationChromeProps = {
  title?: string;
  titleDisplayMode?: TitleDisplayMode;
  toolbarTitleDisplayMode?: ToolbarTitleDisplayMode;
  backButtonHidden?: boolean;
  toolbarVisibility?: Visibility;
  toolbarBackgroundVisibility?: Visibility;
  toolbarBackground?: Color;
  toolbarColorScheme?: ToolbarColorScheme;
  toolbarRole?: ToolbarRole;
  toolbarBar?: ToolbarBar;
};

export type NavigationStackProps = NavigationChromeProps &
  CommonViewModifierProps & {
    children?: ReactNode;
  };

export type NavigationHeaderProps = NavigationChromeProps & {
  children?: ReactNode;
};

export type NavigationToolbarProps = {
  placement?: ToolbarPlacement;
  id?: string;
  hidden?: boolean;
  children?: ReactNode;
};
