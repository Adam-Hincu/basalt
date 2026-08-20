/**
 * Native iOS design tokens.
 *
 * Colors: UIKit semantic colors via expo-router (`Color.ios.*`).
 * Typography: SwiftUI Dynamic Type text styles (San Francisco).
 * Spacing: SwiftUI platform-default padding and list section spacing.
 * Radii: SwiftUI container-relative shapes (no fixed point radii).
 */

import type { ModifierConfig } from "@expo/ui/swift-ui/modifiers";
import {
    clipShape,
    containerShape,
    font,
    foregroundStyle,
    listSectionSpacing,
    padding,
    shapes,
    tint
} from "@expo/ui/swift-ui/modifiers";
import { Color } from "expo-router";

export { shapes };

/** UIKit semantic colors — auto-adapt to light/dark mode and accessibility. */
export const colors = {
  label: Color.ios.label,
  secondaryLabel: Color.ios.secondaryLabel,
  tertiaryLabel: Color.ios.tertiaryLabel,
  quaternaryLabel: Color.ios.quaternaryLabel,
  placeholderText: Color.ios.placeholderText,
  link: Color.ios.link,

  systemBackground: Color.ios.systemBackground,
  secondarySystemBackground: Color.ios.secondarySystemBackground,
  tertiarySystemBackground: Color.ios.tertiarySystemBackground,
  systemGroupedBackground: Color.ios.systemGroupedBackground,
  secondarySystemGroupedBackground: Color.ios.secondarySystemGroupedBackground,
  tertiarySystemGroupedBackground: Color.ios.tertiarySystemGroupedBackground,

  systemFill: Color.ios.systemFill,
  secondarySystemFill: Color.ios.secondarySystemFill,
  tertiarySystemFill: Color.ios.tertiarySystemFill,
  quaternarySystemFill: Color.ios.quaternarySystemFill,

  separator: Color.ios.separator,
  opaqueSeparator: Color.ios.opaqueSeparator,

  systemBlue: Color.ios.systemBlue,
  systemGreen: Color.ios.systemGreen,
  systemRed: Color.ios.systemRed,
  systemOrange: Color.ios.systemOrange,
  systemYellow: Color.ios.systemYellow,
  systemPink: Color.ios.systemPink,
  systemPurple: Color.ios.systemPurple,
  systemTeal: Color.ios.systemTeal,
  systemIndigo: Color.ios.systemIndigo,
  systemCyan: Color.ios.systemCyan,
  systemMint: Color.ios.systemMint,
  systemBrown: Color.ios.systemBrown,
  systemGray: Color.ios.systemGray,
  systemGray2: Color.ios.systemGray2,
  systemGray3: Color.ios.systemGray3,
  systemGray4: Color.ios.systemGray4,
  systemGray5: Color.ios.systemGray5,
  systemGray6: Color.ios.systemGray6,
} as const;

export type ColorToken = keyof typeof colors;

/** SwiftUI Dynamic Type text styles — scale with the user's accessibility settings. */
export const typography = {
  largeTitle: font({ textStyle: "largeTitle" }),
  title: font({ textStyle: "title" }),
  title2: font({ textStyle: "title2" }),
  title3: font({ textStyle: "title3" }),
  headline: font({ textStyle: "headline" }),
  subheadline: font({ textStyle: "subheadline" }),
  body: font({ textStyle: "body" }),
  callout: font({ textStyle: "callout" }),
  footnote: font({ textStyle: "footnote" }),
  caption: font({ textStyle: "caption" }),
  caption2: font({ textStyle: "caption2" }),
} as const;

export type TypographyToken = keyof typeof typography;

/** SwiftUI hierarchical foreground styles — semantic text prominence. */
export const textStyle = {
  primary: foregroundStyle({ type: "hierarchical", style: "primary" }),
  secondary: foregroundStyle({ type: "hierarchical", style: "secondary" }),
  tertiary: foregroundStyle({ type: "hierarchical", style: "tertiary" }),
  quaternary: foregroundStyle({ type: "hierarchical", style: "quaternary" }),
  quinary: foregroundStyle({ type: "hierarchical", style: "quinary" }),
} as const;

type PaddingParams = NonNullable<Parameters<typeof padding>[0]>;

/** SwiftUI platform-default spacing — no custom point values. */
export const spacing = {
  /** `.padding()` — system default on all edges. */
  padding: (): ModifierConfig => padding(),

  /** System default padding on selected edges (`'default'` per edge). */
  paddingEdges: (edges: {
    all?: boolean;
    top?: boolean;
    bottom?: boolean;
    leading?: boolean;
    trailing?: boolean;
    horizontal?: boolean;
    vertical?: boolean;
  }): ModifierConfig => {
    const params: PaddingParams = {};

    if (edges.all) params.all = "default";
    if (edges.top) params.top = "default";
    if (edges.bottom) params.bottom = "default";
    if (edges.leading) params.leading = "default";
    if (edges.trailing) params.trailing = "default";
    if (edges.horizontal) params.horizontal = "default";
    if (edges.vertical) params.vertical = "default";

    return padding(params);
  },

  /** Default spacing between list sections. */
  listSection: (): ModifierConfig => listSectionSpacing("default"),

  /** Compact spacing between list sections. */
  listSectionCompact: (): ModifierConfig => listSectionSpacing("compact"),
} as const;

/** SwiftUI native corner treatment — container-relative, no fixed radii. */
export const radii = {
  containerShape: (): ModifierConfig =>
    containerShape(shapes.containerRelativeShape()),
  clipContainer: (): ModifierConfig => clipShape("containerRelativeShape"),
  clipCapsule: (): ModifierConfig => clipShape("capsule"),
  clipCircle: (): ModifierConfig => clipShape("circle"),
} as const;

/** Native accent tint using UIKit system blue. */
export const accent = (): ModifierConfig => tint(colors.systemBlue);
