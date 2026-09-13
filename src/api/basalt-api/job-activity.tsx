import {
  Button,
  Gauge,
  HStack,
  Image,
  ProgressView,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  activityBackgroundTint,
  buttonStyle,
  font,
  foregroundStyle,
  frame,
  gaugeStyle,
  labelStyle,
  lineLimit,
  progressViewStyle,
  resizable,
  tint,
  truncationMode,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

export type JobActivityProps = {
  iconUri: string;
  title: string;
  subtitle: string;
  progress: number;
  spinning: boolean;
  stopLabel: string;
};

const JobActivity = (props: JobActivityProps, environment: LiveActivityEnvironment) => {
  "widget";

  const oledBlack = "#000000";
  const label = environment.isLuminanceReduced ? "rgba(255,255,255,0.82)" : "#FFFFFF";
  const secondary = environment.isLuminanceReduced
    ? "rgba(255,255,255,0.48)"
    : "rgba(255,255,255,0.65)";
  const progress = Math.min(1, Math.max(0, props.progress));
  const iconUri = props.iconUri;
  const title = props.title;
  const subtitle = props.subtitle;
  const spinning = props.spinning;
  const stopLabel = props.stopLabel;

  const titleStyle = [
    font({ weight: "semibold", size: 15 }),
    foregroundStyle(label),
    lineLimit(1),
    truncationMode("tail"),
  ];
  const subtitleStyle = [
    font({ size: 12 }),
    foregroundStyle(secondary),
    lineLimit(1),
    truncationMode("tail"),
  ];
  const compactIconStyle = [resizable(), frame({ width: 24, height: 24 })];
  const expandedIconStyle = [resizable(), frame({ width: 36, height: 36 })];
  const trailingStyle = [frame({ width: 36, height: 36 })];

  const identity = (iconStyle: typeof expandedIconStyle) => (
    <HStack alignment="center" spacing={8}>
      <Image uiImage={iconUri} modifiers={iconStyle} />
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={titleStyle}>{title}</Text>
        <Text modifiers={subtitleStyle}>{subtitle}</Text>
      </VStack>
    </HStack>
  );

  const trailing = (
    <ZStack alignment="center" modifiers={trailingStyle}>
      {spinning ? (
        <ProgressView modifiers={[progressViewStyle("circular")]} />
      ) : (
        <Gauge value={progress} modifiers={[gaugeStyle("circularCapacity"), tint(label)]} />
      )}
      <Button
        label={stopLabel}
        systemImage="stop.fill"
        target="stop"
        onPress={() => props}
        modifiers={[labelStyle("iconOnly"), buttonStyle("plain"), foregroundStyle(label)]}
      />
    </ZStack>
  );

  return {
    banner: (
      <HStack
        alignment="center"
        spacing={8}
        modifiers={[activityBackgroundTint(oledBlack)]}
      >
        {identity(expandedIconStyle)}
        <Spacer />
        {trailing}
      </HStack>
    ),
    compactLeading: <Image uiImage={iconUri} modifiers={compactIconStyle} />,
    compactTrailing: spinning ? (
      <ProgressView modifiers={[progressViewStyle("circular")]} />
    ) : (
      <ProgressView value={progress} modifiers={[progressViewStyle("circular")]} />
    ),
    minimal: <Image uiImage={iconUri} modifiers={compactIconStyle} />,
    expandedLeading: identity(expandedIconStyle),
    expandedTrailing: trailing,
  };
};

export default createLiveActivity<JobActivityProps>("BasaltJob", JobActivity);
