import { Button, HStack, Image, ProgressView, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
    buttonBorderShape,
    buttonStyle,
    font,
    foregroundStyle,
    frame,
    labelStyle,
    lineLimit,
    padding,
    progressViewStyle,
    tint,
    truncationMode,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

export type JobActivityState = "active" | "done" | "failed";

export type JobActivityProps = {
  /** `done` and `failed` are the final states shown after the job ends. */
  state?: JobActivityState;
  title: string;
  subtitle: string;
  progress: number;
  spinning: boolean;
  stopLabel: string;
};

/**
 * Note generation, built only from system pieces: an SF Symbol, the system
 * progress views (default color) and a bordered stop button. Widget code runs
 * in the extension and cannot read app tokens; colors are SwiftUI's named ones.
 */
const JobActivity = (props: JobActivityProps, _environment: LiveActivityEnvironment) => {
  "widget";

  const progress = Math.min(1, Math.max(0, props.progress));
  const known = props.spinning ? undefined : progress;
  const state = props.state ?? "active";
  const ended = state !== "active";
  const symbol = state === "done" ? "checkmark.circle.fill" : state === "failed" ? "exclamationmark.circle.fill" : "sparkles";
  const symbolColor = state === "done" ? "green" : state === "failed" ? "orange" : "indigo";

  const glyph = (size: number) => <Image systemName={symbol} size={size} color={symbolColor} />;

  const title = () => (
    <Text
      modifiers={[font({ textStyle: "headline", weight: "semibold" }), lineLimit(1), truncationMode("tail")]}
    >
      {props.title}
    </Text>
  );

  const subtitle = () => (
    <Text
      modifiers={[
        font({ textStyle: "subheadline" }),
        foregroundStyle({ type: "hierarchical", style: "secondary" }),
        lineLimit(1),
        truncationMode("tail"),
      ]}
    >
      {props.subtitle}
    </Text>
  );

  const bar = () =>
    known == null ? (
      <ProgressView modifiers={[progressViewStyle("linear")]} />
    ) : (
      <ProgressView value={known} modifiers={[progressViewStyle("linear")]} />
    );

  const ring = (size: number) =>
    known == null ? (
      <ProgressView modifiers={[progressViewStyle("circular"), frame({ width: size, height: size })]} />
    ) : (
      <ProgressView value={known} modifiers={[progressViewStyle("circular"), frame({ width: size, height: size })]} />
    );

  const stop = () => (
    <Button
      target="stop"
      onPress={() => props}
      modifiers={[buttonStyle("bordered"), buttonBorderShape("circle"), labelStyle("iconOnly"), tint("gray")]}
    >
      <Image systemName="xmark" size={14} color="white" />
    </Button>
  );

  const header = () => (
    <HStack alignment="center" spacing={10}>
      {glyph(18)}
      {title()}
      <Spacer />
      {ended ? null : stop()}
    </HStack>
  );

  const body = () =>
    ended ? (
      subtitle()
    ) : (
      <VStack alignment="leading" spacing={6}>
        {bar()}
        {subtitle()}
      </VStack>
    );

  const banner = (
    <VStack alignment="leading" spacing={10} modifiers={[padding({ all: 16 })]}>
      {header()}
      {body()}
    </VStack>
  );

  return {
    banner,
    bannerSmall: banner,
    expandedLeading: <HStack modifiers={[padding({ leading: 6, top: 4 })]}>{glyph(20)}</HStack>,
    expandedCenter: <HStack modifiers={[padding({ top: 4 })]}>{title()}</HStack>,
    expandedTrailing: ended ? null : <HStack modifiers={[padding({ trailing: 6 })]}>{stop()}</HStack>,
    expandedBottom: <VStack modifiers={[padding({ horizontal: 6, top: 6 })]}>{body()}</VStack>,
    compactLeading: glyph(14),
    compactTrailing: ended ? glyph(14) : ring(18),
    minimal: ended ? glyph(12) : ring(16),
  };
};

export default createLiveActivity<JobActivityProps>("BasaltJob", JobActivity);
