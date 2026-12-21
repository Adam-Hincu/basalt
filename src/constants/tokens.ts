import {
    background,
    bold,
    buttonBorderShape,
    buttonStyle,
    containerShape,
    contentShape,
    createModifier,
    fixedSize,
    font,
    foregroundStyle,
    frame,
    glassEffect,
    lineLimit,
    offset,
    padding,
    shadow,
    shapes,
    tint,
} from "@expo/ui/swift-ui/modifiers";
import {
    Color,
    DefaultTheme,
    type Theme,
} from "expo-router";
import { Platform, type ColorSchemeName, type ViewStyle } from "react-native";
  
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
  
    tint: Color.ios.systemIndigo,
    /** Glyphs on a solid `tint` fill. White in both appearances, like system prominent buttons. */
    onTint: "white",
    destructive: Color.ios.systemRed,
    success: Color.ios.systemGreen,
    warning: Color.ios.systemOrange,
  
    /** Full `PlatformColor` palette. Semantic `color.*` roles should be preferred. */
    ios: Color.ios,
  } as const;
  
  /** SwiftUI `tint()` using the brand token (`color.tint` / system indigo). */
  export const brandTint = tint(color.tint);
  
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
  
  /** SF Symbol sizes aligned with settings list rows. */
  export const symbols = {
    sizeRow: 20,
    sizeDisclosure: 13,
    /** Compact header accessory — smaller than a settings row icon. */
    sizeAccessory: space.lg,
  } as const;

  /** Circular profile photo — navigation-bar control size. */
  export const avatar = {
    size: space.xxxl,
    /**
     * Apple Settings Apple Account / profile row photo diameter.
     * Measured against system Settings; larger than the navigation-bar avatar.
     */
    profile: 60,
    /**
     * Equal content inset on the Apple Account–style profile row.
     * More generous than default form rows.
     */
    profileInset: space.lg,
    /**
     * Apple Account detail header photo diameter.
     * Measured against system Settings → Apple Account profile hero.
     */
    header: 100,
    /** Vertical gap between the account header avatar and the display name. */
    headerToName: space.lg,
    /** Vertical gap between the account header name and email. */
    nameToEmail: space.xs,
  } as const;

  /**
   * Compose-sheet pause/stop glass controls.
   * A step above the iOS 26 tab-bar search-role circle (62pt).
   */
  export const recordControl = {
    size: space.xxxl * 2 + space.sm,
    icon: space.xxl,
  } as const;

  /**
   * Record-sheet live waveform. Pill width equals the dot diameter, with a
   * slightly wider gap (reference ratio ~0.4 fill per slot). Heights come
   * from these fixed values, never from the sheet, so its stretch cannot
   * distort them. `track` is opaque so the gray-to-tint fade blends exactly.
   */
  export const waveform = {
    bar: space.xs,
    gap: space.xs + space.xxs,
    height: space.xxxl * 3,
    tint: color.tint,
    track: Color.ios.systemGray3,
    /**
     * Smallest of the four equal gaps in the record sheet (top, time to
     * waveform, waveform to controls, bottom). They grow equally with the sheet.
     */
    minGap: space.xxl,
  } as const;

  /**
   * Bottom tab bar. Flat and icon-only: a pill marks the selected tab and
   * follows the finger, with the tab name in a small capsule above it.
   */
  export const tabBar = {
    pillWidth: space.xxxl * 2 + space.xxs,
    pillHeight: space.xxxl + space.md,
    /** Distance between two tab centers. */
    slot: space.xxxl * 2 + space.xxs + space.xxxl + space.xxl,
    icon: space.xxl,
    /** Selected icon, relative to the others. */
    iconScale: 1.12,
    /** Selected icon while the pill is held, on top of `iconScale`. */
    iconPressScale: 1.12,
    /** Pill while a finger holds it. */
    pressScale: 1.09,
    /** Pill under a finger that has just touched it. */
    dipScale: 0.92,
    /** Extra pill length per tab of distance it is ahead of itself. */
    stretch: 0.45,
    maxStretch: 0.12,
    /** Height lost, relative to the length gained. */
    flatten: 0.65,
    paddingTop: space.sm,
    /** The pill sits this much into the home-indicator inset. */
    bottomOverlap: space.sm,
    minPaddingBottom: space.md,
    pill: color.fill,
    active: color.label,
    inactive: color.secondaryLabel,
    /** How far the blur behind the bar starts above it. */
    blurRise: space.xxl,
    /** Tab-name capsule: inverted, so it reads on any content behind it. */
    tooltip: color.label,
    tooltipLabel: color.background,
    tooltipGap: space.md + space.xxs,
    tooltipHeight: space.xxxl - space.xxs,
    tooltipPadding: space.md + space.xxs,
    /** The capsule grows from this size and rises this far as it appears. */
    tooltipMinScale: 0.6,
    tooltipRise: space.md,
    /** Subheadline metrics; scales with Dynamic Type through `dynamicTypeRamp`. */
    tooltipFontSize: 15,
  } as const;

  /** Round record button floating over the note lists. */
  export const recordButton = {
    size: space.xxxl + space.xxl,
    icon: space.xxl,
    inset: space.lg,
  } as const;

  /** Note | Chat switch in the navigation bar. */
  export const noteSwitch = {
    width: space.xxxl * 6,
    height: space.xxxl,
  } as const;

  /**
   * Faint outline of the notes on a recording that has none yet. Lines are
   * about as tall as body text.
   */
  export const noteOutline = {
    line: space.md,
    lineSpacing: space.md,
    bullet: space.sm,
    fill: color.tertiaryFill,
    /** Trailing gap of each line: summary first, then the key points. */
    summaryInsets: [0, space.xl, space.xxxl * 4],
    pointInsets: [space.xxxl * 2, space.xxxl, space.xxxl * 3],
    /** The key points fade as they go down. */
    pointOpacity: [0.8, 0.5, 0.25],
  } as const;

  /** One conversation per note. */
  export const chat = {
    /** Tint behind the user's own messages; label text stays readable on it. */
    bubbleOpacity: 0.4,
    bubbleMinInset: space.xxxl + space.xl,
    /** The field at rest: a capsule, because its radius is half this. */
    field: space.xxxl + space.xl,
    send: space.xxxl + space.xs,
    sendIcon: space.lg,
    logo: space.xxxl * 2,
    /** Round button that jumps to the latest message. */
    toEnd: space.xxxl + space.sm,
    toEndIcon: space.lg,
    /** Points from the end before that button shows. */
    toEndThreshold: space.xxxl * 3,
  } as const;

  /** Note playback bar — standard liquid-glass control diameter. */
  export const playbackControl = {
    size: space.xxxl + space.xl,
    icon: space.xxl,
  } as const;

  /**
   * Soft contact shadow — sits *under* a tile, not as a halo.
   * Scale from `appIcon.shadowReference` when the icon is smaller than welcome size.
   */
  export const shadows = {
    soft: {
      x: 0,
      y: space.xxs,
      radius: space.sm,
      opacity: 0.12,
    },
  } as const;

  /** About screen app icon tile — same edge as the profile avatar. */
  export const appIcon = {
    header: avatar.profile,
    /**
     * Welcome-badge size the contact shadow is authored against
     * (`(xxxl + md) * 2` = 88).
     */
    shadowReference: (space.xxxl + space.md) * 2,
  } as const;

  /** Contact shadow for the about app icon, scaled to `size`. */
  export function appIconShadow(size: number = appIcon.header) {
    const scale = size / appIcon.shadowReference;
    return shadow({
      radius: (shadows.soft.radius - space.xxs) * scale,
      x: shadows.soft.x * scale,
      y: shadows.soft.y * scale,
      color: `rgba(0, 0, 0, ${shadows.soft.opacity})`,
    });
  }
  
  export type Space = keyof typeof space;
  
  /**
   * Markdown table layout. Columns size to their widest cell, wrap only
   * after this cap, and sit `tableColumnGap` apart.
   */
  export const tableColumnMax = space.xxxl * 5;
  export const tableColumnGap = space.xxxl + space.lg;

  /**
   * Markdown list markers — bullet is a fixed 8pt disc dropped to the
   * first line. Task checkboxes sit on the text baseline with a small drop.
   */
  export const markdownList = {
    bulletSize: space.sm,
    bulletOffset: offset({ y: space.xs + space.xxs }),
    taskOffset: offset({ y: space.xxs }),
    /** Vertical gap between list rows — same at every nesting depth. */
    itemSpacing: space.xs,
    /** Horizontal gap between marker and item content. */
    markerSpacing: space.sm,
    /** Vertical gap between blocks inside one list item. */
    blockSpacing: space.xs,
  } as const;

  /** Blockquote left accent — between separator and secondary label. */
  export const markdownQuote = {
    bar: color.tertiaryLabel,
  } as const;
  
  /**
   * Fixed continuous-corner (squircle) fallbacks aligned with Apple’s system values.
   *
   * Apple defines three shape strategies (WWDC25, Adopting Liquid Glass):
   * - **Fixed** — constant radius (the values below)
   * - **Capsule** — radius = half the container height (use `capsule`)
   * - **Concentric** — container radius minus padding (use `containerSection` / `containerRelative`)
   *
   * | Role    | pt | System usage                                      |
   * |---------|----|---------------------------------------------------|
   * | control |  8 | Text fields, compact controls, small surfaces     |
   * | section | 26 | Inset grouped sections (iOS 26; was 10 pre-26)  |
   * | sheet   | 20 | Modal sheets, large continuous surfaces           |
   *
   * Buttons do not use a fixed radius — prefer native `Button` with
   * `buttonBorder.automatic` or `buttonBorder.capsule`.
   *
   * `clipShape('roundedRectangle')` and `cornerRadius()` use circular corners —
   * always go through `squircle` / `clipSquircle` / `fill` instead.
   */
  export const radius = {
    control: 8,
    section: 26,
    sheet: 20,
  } as const;
  
  export type Radius = keyof typeof radius;
  
  export const cornerStyle = "continuous" as const;
  
  /** System button border — prefer over fixed radii. */
  export const buttonBorder = {
    automatic: buttonBorderShape("automatic"),
    capsule: buttonBorderShape("capsule"),
    circle: buttonBorderShape("circle"),
  } as const;
  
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

  /**
   * Emphasized Dynamic Type. Apple’s `bold` symbolic trait — not a hardcoded
   * weight — so largeTitle/title/title2 resolve to Bold and title3 and below
   * to Semibold (HIG).
   */
  export function fontEmphasized(
    textStyle: TextStyleName,
    options?: { design?: FontDesign },
  ) {
    return [fontStyle(textStyle, options), bold()] as const;
  }

  /** Markdown heading scale — same emphasized styles Apple uses for titles. */
  export const markdownHeading = {
    1: fontEmphasized("largeTitle"),
    2: fontEmphasized("title"),
    3: fontEmphasized("title2"),
    4: fontEmphasized("title3"),
    5: fontEmphasized("headline"),
    6: fontEmphasized("subheadline"),
  } as const;
  
  export const fg = {
    primary: foregroundStyle({ type: "hierarchical", style: "primary" }),
    secondary: foregroundStyle({ type: "hierarchical", style: "secondary" }),
    tertiary: foregroundStyle({ type: "hierarchical", style: "tertiary" }),
    quaternary: foregroundStyle({ type: "hierarchical", style: "quaternary" }),
    tint: foregroundStyle({ type: "color", color: color.tint }),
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
    top: (key: Space) => padding({ top: space[key] }),
    bottom: (key: Space) => padding({ bottom: space[key] }),
  } as const;
  
  /** Flexible leading column — required for text to wrap inside `HStack`. */
  export const flexLeading = frame({
    minWidth: 0,
    maxWidth: Infinity,
    alignment: "leading",
  });

  /**
   * Full-width Form/List row hit target. Apply to the row container so empty
   * space is tappable, not only `Text` / `Image`.
   */
  export const formRow = [
    frame({
      minWidth: 0,
      maxWidth: Infinity,
      alignment: "leading",
    }),
    contentShape(shapes.rectangle()),
  ] as const;
  
  /** Proposed width, unlimited lines, height follows wrapped text. */
  export const wrapText = [
    flexLeading,
    lineLimit(),
    fixedSize({ horizontal: false, vertical: true }),
  ] as const;
  
  export function squircle(role: Radius) {
    return shapes.roundedRectangle({
      cornerRadius: radius[role],
      roundedCornerStyle: cornerStyle,
    });
  }
  
  export const capsule = shapes.capsule({ roundedCornerStyle: cornerStyle });
  
  /** Nested views inherit the parent’s continuous corners (iOS 18+). */
  export const containerRelative = shapes.containerRelativeShape();
  
  /** Sets a section-sized container so nested shapes can resolve concentric radii. */
  export function containerSection() {
    return containerShape(squircle("section"));
  }
  
  export function clipSquircle(role: Radius) {
    return createModifier("clipShape", {
      shape: "roundedRectangle",
      cornerRadius: radius[role],
      roundedCornerStyle: cornerStyle,
    });
  }
  
  export function clipCapsule() {
    return createModifier("clipShape", {
      shape: "capsule",
      roundedCornerStyle: cornerStyle,
    });
  }
  
  export function fill(
    fillColor: (typeof color)[Exclude<keyof typeof color, "ios">],
    role: Radius,
  ) {
    return background(fillColor, squircle(role));
  }

  /** Liquid Glass needs iOS 26. Before that, controls get a plain fill. */
  const liquidGlass =
    Platform.OS === "ios" && Number.parseInt(String(Platform.Version), 10) >= 26;

  /** Round Liquid Glass control. Pair with `buttonStyle("plain")`. */
  export function glassCircle(size: number, options?: { tinted?: boolean }) {
    const bounds = frame({ width: size, height: size });
    const hitArea = contentShape(shapes.circle());
    if (!liquidGlass) {
      return [
        bounds,
        background(
          options?.tinted ? color.tint : color.secondaryFill,
          shapes.circle(),
        ),
        hitArea,
      ];
    }
    return [
      bounds,
      hitArea,
      glassEffect({
        glass: {
          variant: "regular",
          interactive: true,
          ...(options?.tinted ? { tint: color.tint } : {}),
        },
        shape: "circle",
      }),
    ];
  }

  /** Liquid Glass surface for a field that floats over content. */
  export function glassField(role: Radius) {
    if (!liquidGlass) return [fill(color.secondaryGroupedBackground, role)];
    return [
      glassEffect({
        glass: { variant: "regular", interactive: true },
        shape: "roundedRectangle",
        cornerRadius: radius[role],
      }),
    ];
  }

  /** Main action of a screen: brand-tinted Liquid Glass. */
  export const prominentButton = [
    buttonStyle(liquidGlass ? "glassProminent" : "borderedProminent"),
    buttonBorderShape("capsule"),
    brandTint,
  ];

  /** Any other standalone button: clear Liquid Glass. */
  export const secondaryButton = [
    buttonStyle(liquidGlass ? "glass" : "bordered"),
    buttonBorderShape("capsule"),
    tint(color.label),
  ];

  /** Inset grouped cell chrome — same material and corner radius as Form/List sections. */
  export function insetGroupedSurface(role: Radius = "section") {
    return [
      fill(color.secondaryGroupedBackground, role),
      clipSquircle(role),
    ] as const;
  }
  
  /** Opaque sheet chrome — opts out of Liquid Glass. */
  export const presentationFill = createModifier("presentationBackground", {
    color: color.background,
  });

  /**
   * Full-screen Host fill. Do not set `backgroundColor` here — painted wrappers
   * break UIKit large-title scroll linking (Expo / react-native-screens). Use
   * Stack `contentStyle` for the screen background instead.
   */
  export const hostStyle = {
    screen: {
      flex: 1,
    } satisfies ViewStyle,
    /** Off-layout Host used only to present sheets from non-SwiftUI parents. */
    presentation: {
      position: "absolute",
      width: space.xxs,
      height: space.xxs,
    } satisfies ViewStyle,
  } as const;
  
  /** Stack navigation title — primary label, not brand tint. */
  export const stackTitle = {
    style: { color: color.label },
    largeStyle: { color: color.label },
  } as const;

  /**
   * Nested tab stacks — large titles, grouped canvas.
   * Transparent header lets the grouped background show through (Apple Settings /
   * Expo `Stack.Header` with `backgroundColor: "transparent"`). Do not paint an
   * opaque bar color; that bands darker than the canvas and fights the iOS 26
   * scroll-edge material.
   */
  export const stackScreenOptions = {
    headerLargeTitleEnabled: true,
    headerTitleStyle: stackTitle.style,
    headerLargeTitleStyle: stackTitle.largeStyle,
    headerTintColor: color.tint,
    headerTransparent: true,
    headerShadowVisible: true,
    headerStyle: { backgroundColor: "transparent" },
    headerLargeStyle: { backgroundColor: "transparent" },
    contentStyle: { backgroundColor: color.groupedBackground },
  } as const;
  
  /**
   * React Navigation / Expo Router theme. Colors are `PlatformColor` values and
   * adapt with the system — do not add light/dark palettes. `dark` is only the
   * boolean ThemeProvider and StatusBar need; pick it with `useColorScheme()`
   * at the root layout, never to choose colors.
   */
  export function navigationTheme(scheme: ColorSchemeName): Theme {
    return {
      ...DefaultTheme,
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