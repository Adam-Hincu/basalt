import {
  background,
  createModifier,
  font,
  foregroundStyle,
  padding,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import {
  Color,
  DarkTheme,
  DefaultTheme,
  type Theme,
} from "expo-router";
import type { ColorSchemeName, ViewStyle } from "react-native";

/**
 * Native iOS design tokens.
 *
 * Prefer SwiftUI components (`Form`, `List`, `Section`, `Button`, `Text`) — they
 * already use San Francisco, system colors, and continuous corners. Reach for
 * these tokens only when a modifier needs an explicit value. Never pass a raw
 * color, point size, or radius in a screen.
 */

export const color = {
  label: Color.ios.label,
  secondaryLabel: Color.ios.secondaryLabel,
  tertiaryLabel: Color.ios.tertiaryLabel,
  quaternaryLabel: Color.ios.quaternaryLabel,
  placeholder: Color.ios.placeholderText,
  link: Color.ios.link,

  background: Color.ios.systemBackground,
  secondaryBackground: Color.ios.secondarySystemBackground,
  tertiaryBackground: Color.ios.tertiarySystemBackground,

  groupedBackground: Color.ios.systemGroupedBackground,
  secondaryGroupedBackground: Color.ios.secondarySystemGroupedBackground,
  tertiaryGroupedBackground: Color.ios.tertiarySystemGroupedBackground,

  fill: Color.ios.systemFill,
  secondaryFill: Color.ios.secondarySystemFill,
  tertiaryFill: Color.ios.tertiarySystemFill,
  quaternaryFill: Color.ios.quaternarySystemFill,

  separator: Color.ios.separator,
  opaqueSeparator: Color.ios.opaqueSeparator,

  tint: Color.ios.systemBlue,
  destructive: Color.ios.systemRed,
  success: Color.ios.systemGreen,
  warning: Color.ios.systemOrange,

  /** Full `PlatformColor` palette. Semantic `color.*` roles should be preferred. */
  ios: Color.ios,
} as const;

/** 8-pt HIG grid. */
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export type Space = keyof typeof space;

/**
 * Continuous-corner (squircle) radii by role.
 * `clipShape('roundedRectangle')` and `cornerRadius()` use circular corners —
 * always go through `squircle` / `clipSquircle` / `fill` instead.
 */
export const radius = {
  control: 8,
  grouped: 10,
  button: 12,
  card: 16,
  sheet: 20,
} as const;

export type Radius = keyof typeof radius;

export const cornerStyle = "continuous" as const;

export type TextStyleName =
  | "largeTitle"
  | "title"
  | "title2"
  | "title3"
  | "headline"
  | "subheadline"
  | "body"
  | "callout"
  | "footnote"
  | "caption"
  | "caption2";

export type FontWeight =
  | "ultraLight"
  | "thin"
  | "light"
  | "regular"
  | "medium"
  | "semibold"
  | "bold"
  | "heavy"
  | "black";

export type FontDesign = "default" | "rounded" | "serif" | "monospaced";

/** San Francisco Dynamic Type styles. Do not pass a point size. */
export function fontStyle(
  textStyle: TextStyleName,
  options?: { weight?: FontWeight; design?: FontDesign },
) {
  return font({
    textStyle,
    weight: options?.weight,
    design: options?.design,
  });
}

export const fg = {
  primary: foregroundStyle({ type: "hierarchical", style: "primary" }),
  secondary: foregroundStyle({ type: "hierarchical", style: "secondary" }),
  tertiary: foregroundStyle({ type: "hierarchical", style: "tertiary" }),
  quaternary: foregroundStyle({ type: "hierarchical", style: "quaternary" }),
  tint: foregroundStyle({ type: "color", color: Color.ios.systemBlue }),
  destructive: foregroundStyle({ type: "color", color: Color.ios.systemRed }),
  success: foregroundStyle({ type: "color", color: Color.ios.systemGreen }),
} as const;

export const pad = {
  system: padding(),
  horizontal: padding({ horizontal: "default" }),
  vertical: padding({ vertical: "default" }),
  all: (key: Space) => padding({ all: space[key] }),
  x: (key: Space) => padding({ horizontal: space[key] }),
  y: (key: Space) => padding({ vertical: space[key] }),
} as const;

export function squircle(role: Radius) {
  return shapes.roundedRectangle({
    cornerRadius: radius[role],
    roundedCornerStyle: cornerStyle,
  });
}

export const capsule = shapes.capsule({ roundedCornerStyle: cornerStyle });

/** Nested views inherit the parent’s continuous corners (iOS 18+). */
export const containerRelative = shapes.containerRelativeShape();

export function clipSquircle(role: Radius) {
  return createModifier("clipShape", {
    shape: "roundedRectangle",
    cornerRadius: radius[role],
    roundedCornerStyle: cornerStyle,
  });
}

export function fill(
  fillColor: (typeof color)[Exclude<keyof typeof color, "ios">],
  role: Radius,
) {
  return background(fillColor, squircle(role));
}

export const hostStyle = {
  screen: {
    flex: 1,
    backgroundColor: color.groupedBackground,
  } satisfies ViewStyle,
} as const;

export function navigationTheme(scheme: ColorSchemeName): Theme {
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;

  return {
    ...base,
    dark: scheme === "dark",
    colors: {
      primary: color.tint,
      background: color.groupedBackground,
      card: color.groupedBackground,
      text: color.label,
      border: color.separator,
      notification: color.destructive,
    },
  };
}
