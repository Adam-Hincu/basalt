import {
  Button,
  HStack,
  Image,
  ProgressView,
  RoundedRectangle,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  activityBackgroundTint,
  aspectRatio,
  buttonStyle,
  contentShape,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
  progressViewStyle,
  resizable,
  shapes,
  tint,
  truncationMode,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";
import type { ComponentProps } from "react";

import type { liveActivity } from "@/constants/tokens";

export type JobActivityProps = {
  iconUri?: string;
  logoUri?: string;
  title: string;
  subtitle: string;
  /** 0 to 1: a ring with a stop button in it. Empty while waiting in the queue. */
  progress?: number;
  /** Takes the place of the ring, when there is nothing to stop. */
  symbol?: ComponentProps<typeof Image>["systemName"];
  stopLabel: string;
  stopTarget: string;
  /** The layout runs in the widget's process, which cannot import tokens. */
  style: typeof liveActivity;
};

/** Lock Screen and Dynamic Island while notes are generated. */
const JobActivity = (
  props: JobActivityProps,
  _environment: LiveActivityEnvironment,
) => {
  "widget";

  const { style, symbol } = props;
  const progress = Math.min(1, Math.max(0, props.progress ?? 0));

  const square = (size: number) => frame({ width: size, height: size });

  const image = (uri: string | undefined, size: number) =>
    uri ? (
      <Image
        uiImage={uri}
        modifiers={[
          resizable(),
          aspectRatio({ ratio: 1, contentMode: "fit" }),
          square(size),
        ]}
      />
    ) : null;

  const ring = (size: number) => (
    <ProgressView
      value={progress}
      modifiers={[
        progressViewStyle("circular"),
        tint(style.label),
        square(size),
      ]}
    />
  );

  const copy = () => (
    <VStack alignment="leading" spacing={0}>
      <Text
        modifiers={[
          font({ textStyle: "headline" }),
          foregroundStyle(style.label),
          lineLimit(1),
          truncationMode("tail"),
        ]}
      >
        {props.title}
      </Text>
      <Text
        modifiers={[
          font({ textStyle: "subheadline" }),
          foregroundStyle(style.secondaryLabel),
          lineLimit(1),
          truncationMode("tail"),
        ]}
      >
        {props.subtitle}
      </Text>
    </VStack>
  );

  const control = () =>
    symbol ? (
      <Image
        systemName={symbol}
        size={style.statusIcon}
        color={style.label}
        modifiers={[square(style.ring)]}
      />
    ) : (
      <ZStack alignment="center" modifiers={[square(style.ring)]}>
        {ring(style.ring)}
        <Button
          target={props.stopTarget}
          onPress={() => props}
          modifiers={[
            buttonStyle("plain"),
            accessibilityLabel(props.stopLabel),
          ]}
        >
          <ZStack
            alignment="center"
            modifiers={[square(style.ring), contentShape(shapes.circle())]}
          >
            <RoundedRectangle
              cornerRadius={style.ringIconRadius}
              modifiers={[
                foregroundStyle(style.label),
                square(style.ringIcon),
              ]}
            />
          </ZStack>
        </Button>
      </ZStack>
    );

  const banner = () => (
    <HStack
      alignment="center"
      spacing={style.gap}
      modifiers={[
        padding({ all: style.jobPadding }),
        activityBackgroundTint(style.background),
      ]}
    >
      {image(props.iconUri, style.icon)}
      {copy()}
      <Spacer />
      {control()}
    </HStack>
  );

  const middle = frame({ maxHeight: Infinity, alignment: "center" });

  return {
    banner: banner(),
    bannerSmall: banner(),
    expandedLeading: (
      <ZStack alignment="center" modifiers={[middle]}>
        {image(props.iconUri, style.icon)}
      </ZStack>
    ),
    expandedCenter: (
      <HStack alignment="center" modifiers={[padding({ leading: style.gap })]}>
        {copy()}
        <Spacer />
      </HStack>
    ),
    expandedTrailing: (
      <ZStack alignment="center" modifiers={[middle]}>
        {control()}
      </ZStack>
    ),
    compactLeading: image(props.logoUri, style.compactIcon),
    compactTrailing: symbol ? (
      <Image
        systemName={symbol}
        size={style.compactStatusIcon}
        color={style.label}
      />
    ) : (
      ring(style.compactIcon)
    ),
    minimal: image(props.logoUri, style.compactIcon),
  };
};

export default createLiveActivity<JobActivityProps>("BasaltJob", JobActivity);
