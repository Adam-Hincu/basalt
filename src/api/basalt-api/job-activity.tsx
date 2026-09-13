import {
  Button,
  Circle,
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
  aspectRatio,
  buttonStyle,
  font,
  foregroundStyle,
  frame,
  labelStyle,
  lineLimit,
  padding,
  progressViewStyle,
  resizable,
  rotationEffect,
  strokeBorder,
  truncationMode,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

export type JobActivityProps = {
  iconUri: string;
  compactIconUri: string;
  title: string;
  subtitle: string;
  progress: number;
  spinning: boolean;
  stopLabel: string;
};

const JobActivity = (props: JobActivityProps, _environment: LiveActivityEnvironment) => {
  "widget";

  const progress = Math.min(1, Math.max(0, props.progress));
  const iconUri = props.iconUri;
  const compactIconUri = props.compactIconUri;
  const title = props.title;
  const subtitle = props.subtitle;
  const spinning = props.spinning;

  const control = 52;
  const stroke = 4.5;
  const stop = 16;
  const stopRadius = 4;
  const circumference = Math.PI * (control - stroke);
  const arc = progress * circumference;
  const controlFrame = frame({ width: control, height: control });
  const ringStroke = { lineWidth: stroke, lineCap: "round" };
  const compactIconStyle = [
    resizable(),
    aspectRatio({ ratio: 1, contentMode: "fit" }),
    frame({ width: 24, height: 24 }),
  ];
  const expandedIconStyle = [
    resizable(),
    aspectRatio({ ratio: 1, contentMode: "fit" }),
    controlFrame,
  ];
  const titleStyle = [
    font({ textStyle: "headline", weight: "semibold" }),
    lineLimit(1),
    truncationMode("tail"),
  ];
  const subtitleStyle = [
    font({ textStyle: "subheadline" }),
    foregroundStyle({ type: "hierarchical", style: "secondary" }),
    lineLimit(1),
    truncationMode("tail"),
  ];

  const progressControl = () => (
    <ZStack alignment="center" modifiers={[controlFrame]}>
      <Circle
        modifiers={[
          controlFrame,
          foregroundStyle("clear"),
          strokeBorder({
            content: { type: "hierarchical", style: "quaternary" },
            style: ringStroke,
            shape: "circle",
          }),
        ]}
      />
      {progress > 0 ? (
        <Circle
          modifiers={[
            controlFrame,
            foregroundStyle("clear"),
            strokeBorder({
              content: "primary",
              style:
                progress >= 1
                  ? ringStroke
                  : { lineWidth: stroke, lineCap: "round", dash: [arc, circumference] },
              shape: "circle",
            }),
            rotationEffect(-90),
          ]}
        />
      ) : null}
      <Button
        target="stop"
        onPress={() => props}
        modifiers={[labelStyle("iconOnly"), buttonStyle("plain"), controlFrame]}
      >
        <RoundedRectangle
          cornerRadius={stopRadius}
          modifiers={[
            frame({ width: stop, height: stop }),
            foregroundStyle("primary"),
          ]}
        />
      </Button>
    </ZStack>
  );

  const row = (inset) => (
    <HStack
      alignment="center"
      spacing={12}
      modifiers={inset ? [padding({ all: 16 })] : []}
    >
      <Image uiImage={iconUri} modifiers={expandedIconStyle} />
      <VStack
        alignment="leading"
        spacing={0}
        modifiers={[frame({ minWidth: 0, alignment: "leading" })]}
      >
        <Text modifiers={titleStyle}>{title}</Text>
        <Text modifiers={subtitleStyle}>{subtitle}</Text>
      </VStack>
      <Spacer />
      {progressControl()}
    </HStack>
  );

  return {
    banner: row(true),
    bannerSmall: row(true),
    expandedBottom: row(false),
    compactLeading: <Image uiImage={compactIconUri} modifiers={compactIconStyle} />,
    compactTrailing: spinning ? (
      <ProgressView modifiers={[progressViewStyle("circular")]} />
    ) : (
      <ProgressView value={progress} modifiers={[progressViewStyle("circular")]} />
    ),
    minimal: <Image uiImage={compactIconUri} modifiers={compactIconStyle} />,
  };
};

export default createLiveActivity<JobActivityProps>("BasaltJob", JobActivity);
