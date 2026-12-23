import { createModifier } from "@expo/ui/swift-ui/modifiers";
import type { Color } from "@expo/ui/swift-ui/modifiers";

import type {
  TitleDisplayMode,
  ToolbarBar,
  ToolbarColorScheme,
  ToolbarRole,
  ToolbarTitleDisplayMode,
  Visibility,
} from "./NavigationStack.types";

export const navigationTitle = (title: string) =>
  createModifier("navigationTitle", { title });

export const navigationBarTitleDisplayMode = (displayMode: TitleDisplayMode) =>
  createModifier("navigationBarTitleDisplayMode", { displayMode });

export const toolbarTitleDisplayMode = (
  displayMode: ToolbarTitleDisplayMode,
) => createModifier("toolbarTitleDisplayMode", { displayMode });

export const navigationBarBackButtonHidden = (hidden: boolean = true) =>
  createModifier("navigationBarBackButtonHidden", { hidden });

export const toolbarVisibility = (
  visibility: Visibility,
  bar: ToolbarBar = "navigationBar",
) => createModifier("toolbarVisibility", { visibility, bar });

export const toolbarBackgroundVisibility = (
  visibility: Visibility,
  bar: ToolbarBar = "navigationBar",
) => createModifier("toolbarBackgroundVisibility", { visibility, bar });

export const toolbarBackground = (
  color: Color,
  bar: ToolbarBar = "navigationBar",
) => createModifier("toolbarBackground", { color, bar });

export const toolbarColorScheme = (
  colorScheme: ToolbarColorScheme,
  bar: ToolbarBar = "navigationBar",
) => createModifier("toolbarColorScheme", { colorScheme, bar });

export const toolbarRole = (role: ToolbarRole) =>
  createModifier("toolbarRole", { role });

/** Hides the system's fade at the top of a scroll view, under a bar. iOS 26+. */
export const scrollEdgeEffectHidden = (hidden: boolean = true) =>
  createModifier("scrollEdgeEffectHidden", { hidden });
