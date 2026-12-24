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
    truncationMode,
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

  /** Circular profile photo. */
  export const avatar = {
    /**
     * Apple Settings Apple Account / profile row photo diameter.
     * Measured against system Settings.
     */
    profile: 60,
    /**
     * Equal content inset on the Apple Account–style profile row.
     * More generous than default form rows.
     */
    profileInset: space.lg,
    /** Photo at the top of the account sheet. */
    sheet: 2 * space.xxxl + space.sm,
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
   * Card for a step or a problem: an icon, a title over a short text, and one
   * control. Also the shorter one in a chat, with only a line of text.
   */
  export const statusCard = {
    icon: space.xxl,
    /** Room the icon or spinner takes, so the text of every card lines up. */
    iconWidth: space.xxl + space.xs,
    gap: space.md,
    padding: space.lg,
    /** Around a button inside, which has a shape of its own. */
    tightPadding: space.md,
    /** Text to the progress bar under it. */
    progressGap: space.md + space.xxs,
    control: space.xxxl + space.md,
    controlIcon: space.lg,
  } as const;

  /** Small capsule button in a card or an empty state. */
  export const pillButton = {
    height: space.xxxl + space.md,
    padding: space.lg + space.xxs,
  } as const;

  /** What a control that cannot be used right now fades to. */
  export const dimmed = 0.35;

  /** Bars in place of rows that still load. */
  export const placeholderBar = {
    height: space.md + space.xxs,
    fill: color.tertiaryFill,
    /** As long as titles are. */
    notes: [180, 230, 160, 206],
    recordings: [194, 142],
  } as const;

  /** Small sheet with a message and up to three full-width buttons. */
  export const messageSheet = {
    icon: space.xxxl + space.lg,
    /** Icon to title. */
    iconGap: space.lg,
    /** Title to description. */
    textGap: space.xs + space.xxs,
    button: space.xxxl + space.lg + space.xxs,
    buttonGap: space.sm + space.xxs,
    /** Google's or Apple's logo. */
    logo: space.xl,
    paddingTop: space.xxxl + space.xs,
    paddingX: space.xxl,
    paddingBottom: space.xl,
    /** Text to buttons, when the sheet is as tall as they need. */
    gap: space.xxxl + space.xs,
    maxWidth: space.xxxl * 13,
  } as const;

  /**
   * Record-sheet live waveform. Pill width equals the dot diameter, with a
   * slightly wider gap. Heights come from these fixed values, never from the
   * sheet, so its stretch cannot distort them. `track` is opaque so the
   * gray-to-tint fade blends exactly.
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
   * Only used by `src/navigation/sliding-tabs`.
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
    /** The blur starts this far above the bar, and is full from its middle. */
    blurRise: space.xxxl + space.lg,
    blurRamp: 2 * space.xxxl + space.sm,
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

/** Lines of the text field in Settings, Custom Rules. */
export const customRulesField = { min: 5, max: 20 } as const;

  /**
   * Prompt input: a one-line capsule at rest that opens to a taller field.
   * Only used by `src/components/prompt-input`.
   */
  export const promptInput = {
    /** Round buttons inside the field, and their distance from its edge. */
    control: space.xxxl + space.xs,
    inset: space.sm + space.xxs,
    icon: space.lg,
    stopIcon: space.md + space.xxs,
    /** One line at rest. Its half is the radius, so the closed field is a capsule. */
    height: space.xxxl + space.xxl,
    radius: (space.xxxl + space.xxl) / 2,
    /** Text to the nearest button; text to the field's edge while open. */
    gap: space.md,
    /** Above and below the text at rest, once it takes more than one line. */
    paddingY: space.md,
    openPaddingTop: space.sm,
    maxLines: 5,
    /** Distance to the screen's sides. The field widens as it opens. */
    margin: space.lg,
    openMargin: space.sm,
    /** Critically damped, so it settles with the keyboard and never bounces. */
    spring: { response: 0.33, dampingFraction: 1 },
    controlFill: color.quaternaryFill,
  } as const;

  /**
   * Blur radius of `ProgressiveBlur` at its edge. Keep it low: the color makes
   * the content disappear, and a strong blur turns text into gray smears.
   */
  export const blur = {
    strength: space.sm,
    /**
     * Under a navigation bar: how far it reaches past it, and its ramp. Less
     * than the content's top padding, so nothing is blurred before it scrolls.
     */
    headerReach: space.sm,
    headerRamp: space.xxxl + space.sm,
  } as const;

  /**
   * Drawer: the screen slides off a panel that waits behind it. Measured frame
   * by frame on the reference.
   */
  export const drawer = {
    /** Share of the screen's width. The rest stays visible, to tap or drag back. */
    width: 0.88,
    /**
     * From this window width on, the panel is docked beside the screen: its own
     * width, or its share of a window where that would leave the screen narrow.
     */
    dockedFrom: space.xxxl * 19,
    dockedWidth: space.xxxl * 10,
    dockedShare: 0.42,
    /**
     * The panel starts a little smaller and invisible. It reaches full size with
     * the pull, and is fully visible this far into it.
     */
    restScale: 0.95,
    visibleAt: 0.7,
    /** How far the screen fades into the background. */
    fade: 0.65,
    background: color.groupedBackground,
    edge: color.separator,
    /** Critically damped: follows a flick, never bounces. */
    spring: { mass: 1, stiffness: 333, damping: 36.5 },
    /** Sideways travel before the drawer takes a touch from what is under it. */
    dragStart: space.lg,
    /** Barely visible, so the edge reads as being in front. */
    shadow: {
      shadowColor: "black",
      shadowOpacity: 0.1,
      shadowRadius: space.md,
      shadowOffset: { width: 0, height: 0 },
    },
  } as const;

  /** What the drawer holds: Basalt, the library, and the bar below it. */
  export const sidebar = {
    background: drawer.background,
    margin: space.xxl,

    /** Title row, below the status bar, and the space it takes with its gap. */
    titleHeight: space.xxxl + space.md,
    headerHeight: space.xxxl + space.xxl,
    logo: space.xxxl,
    logoGap: space.sm,

    row: space.xxxl + space.lg,
    sectionGap: space.xl,
    icon: space.xl,
    /** Icon and title of a section. */
    sectionIconGap: space.sm,
    /** The active row's fill reaches this far past its text on both sides. */
    rowInset: space.md,
    activeFill: color.tertiaryFill,
    /** At the end of a row: how generating its notes goes. */
    badge: space.lg + space.xxs,
    badgeGap: space.sm + space.xxs,
    /** What the empty and failed states take, to sit in the middle. */
    messageHeight: space.xxxl * 17,

    /** Rows before "Show more", and how many more each tap adds. */
    initialPinned: 3,
    initialNotes: 5,
    initialRecordings: 3,
    moreCount: 10,

    /** Settings, trash, and record at the bottom. */
    control: space.xxxl + space.lg,
    /** Photo inside the settings button, with the glass showing around it. */
    avatar: space.xxl + space.xs,
    barGap: space.md,
    /** The bar sits this much into the home-indicator inset. */
    bottomOverlap: space.sm,
    minPaddingBottom: space.lg,
    /**
     * Above the title where no status bar is, as beside a vertical one. Puts it
     * level with a navigation bar's title there.
     */
    minPaddingTop: space.xxl + space.xxs,
    /** The top blur ends in the first section title's own padding, above it. */
    blurReach: space.md,
    headerRamp: space.xxxl + space.lg,
    /** How far the bottom one starts above the bar. Full behind the buttons. */
    blurRise: space.xxxl + space.lg,
    blurRamp: 2 * space.xxxl + space.sm,
  } as const;

  /** Sent messages. The radius is fixed, so a long one does not turn round. */
  export const chat = {
    bubblePaddingX: space.lg,
    bubblePaddingY: space.sm + space.xxs,
    /** Room left on the other side of a full-width bubble. */
    bubbleInset: space.xxxl + space.lg,
    gap: space.xl,
    /** Part of the gap that stays above a message scrolled to under the bar. */
    exchangeTop: space.lg,
    /** The blur starts this far above the input, and is full behind it. */
    inputBlurRise: 2 * space.xxxl,
    inputBlurRamp: 3 * space.xxxl,
    /** The shine that goes over the text while an answer is on its way. */
    shineWidth: 2 * space.xxxl,
    /** The path it takes. Longer than any of the texts, so it is gone between two. */
    shineTravel: space.xxxl * 8,
    shineSeconds: 1.8,
    /** Button that scrolls to the newest message, above the input. */
    scrollButton: space.xxxl + space.sm,
    scrollButtonIcon: space.lg + space.xxs,
    scrollButtonGap: space.md,
    scrollButtonMinScale: 0.6,
    /** Distance from the end at which it appears. */
    scrollButtonAfter: space.xxxl * 5,
  } as const;

  /**
   * Live Activities. Plain values: they are drawn in another process, where
   * system colors do not get to, and they are dark in either appearance. The
   * colors are the system's dark ones, with a softer red.
   */
  export const liveActivity = {
    /** On the Lock Screen. The Dynamic Island is always black. */
    background: "#1C1C1E",
    label: "#FFFFFF",
    secondaryLabel: "#98989F",
    record: "#F0655F",
    icon: space.xxxl + space.md,
    gap: space.md,
    padding: space.lg,
    jobPadding: space.md + space.xxs,
    /** Recording: a white ring around a red square. */
    stop: space.xxxl + space.lg,
    stopRing: 3.5,
    stopIcon: space.xl + 1,
    stopIconRadius: 5,
    time: space.xxl,
    /** Room for `12:34`, and for `1:02:03`. */
    timeWidth: space.xxxl * 2 + space.sm,
    timeWidthLong: space.xxxl * 3 + space.md,
    /** Generating notes: a ring around a white square. */
    ring: space.xxxl + space.md,
    ringIcon: space.lg,
    ringIconRadius: space.xs,
    statusIcon: space.xxl,
    compactIcon: space.xxl,
    compactStatusIcon: space.xl,
    compactTime: 15,
    compactTimeWidth: space.xxxl + space.md,
    compactTimeWidthLong: 2 * space.xxxl,
    /** Under the camera, in the opened Dynamic Island. */
    expandedTop: space.xs,
    expandedSide: space.xs,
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
   * after this cap, and sit `tableColumnGap` apart. `tableCharacterWidth` is a
   * rough average, to tell which tables are too wide for the screen.
   */
  export const tableCharacterWidth = space.sm;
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
   * | bubble  | 20 | Sent chat messages                                |
   * | row     | 12 | Active row in the sidebar                         |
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
    bubble: 20,
    row: 12,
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

  /** One line that fills its row and ends in "…". */
  export const ellipsis = [
    flexLeading,
    lineLimit(1),
    truncationMode("tail"),
  ] as const;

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

  /** Liquid Glass needs iOS 26; before that the modifier draws nothing. */
  export const supportsLiquidGlass =
    Platform.OS === "ios" && Number.parseInt(String(Platform.Version), 10) >= 26;

  /** Liquid Glass behind the prompt input, or a plain fill before iOS 26. */
  export const promptInputSurface = supportsLiquidGlass
    ? glassEffect({
        glass: { variant: "regular", interactive: true },
        shape: "roundedRectangle",
        cornerRadius: promptInput.radius,
      })
    : background(
        color.secondaryGroupedBackground,
        shapes.roundedRectangle({
          cornerRadius: promptInput.radius,
          roundedCornerStyle: cornerStyle,
        }),
      );

  /**
   * Liquid Glass behind a control, or a plain fill before iOS 26: `fallback`,
   * which has to stand out from what the control is on. Toggle `visible` to melt
   * the glass in and out; fading it with `opacity` would turn it off halfway.
   */
  export function glassSurface(
    shape: "circle" | "capsule",
    {
      visible = true,
      fallback = color.secondaryGroupedBackground,
    }: { visible?: boolean; fallback?: (typeof color)["fill"] } = {},
  ) {
    return supportsLiquidGlass
      ? glassEffect({
          glass: {
            variant: visible ? "regular" : "identity",
            interactive: visible,
          },
          shape,
        })
      : background(
          visible ? fallback : "transparent",
          shape === "circle" ? shapes.circle() : capsule,
        );
  }

  /**
   * Behind every button with a fill: Liquid Glass in that color, or the plain
   * color before iOS 26. Never use `background` for one.
   */
  export function solidGlass(
    shape: "circle" | "capsule",
    fillColor: (typeof color)["fill"],
  ) {
    return supportsLiquidGlass
      ? glassEffect({
          glass: { variant: "regular", interactive: true, tint: fillColor },
          shape,
        })
      : background(fillColor, shape === "circle" ? shapes.circle() : capsule);
  }

  /** The main button of a sheet or page: solid glass in the brand color. */
  export const prominentButton = buttonStyle(
    supportsLiquidGlass ? "glassProminent" : "borderedProminent",
  );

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

  /** For a sheet whose own buttons are white. */
  export const presentationGroupedFill = createModifier(
    "presentationBackground",
    { color: color.groupedBackground },
  );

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