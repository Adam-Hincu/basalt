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
    truncationMode,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

export type JobActivityState = "active" | "done" | "failed";

export type JobActivityProps = {
  /** `done` and `failed` are the final states shown after the job ends. */
  state?: JobActivityState;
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
  const knownProgress = spinning ? undefined : progress;
  const state = props.state ?? "active";
  const ended = state !== "active";
  const symbol = state === "done" ? "checkmark.circle.fill" : "exclamationmark.circle.fill";
  const symbolColor = state === "done" ? "green" : "orange";
  const iconTextGap = 12;

  const compactSize = frame({ width: 24, height: 24 });
  const expandedSize = frame({ width: 44, height: 44 });
  const compactIconStyle = [
    resizable(),
    aspectRatio({ ratio: 1, contentMode: "fit" }),
    compactSize,
  ];
  const expandedIconStyle = [
    resizable(),
    aspectRatio({ ratio: 1, contentMode: "fit" }),
    expandedSize,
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
  const circularStyle = [progressViewStyle("circular"), expandedSize];
  const compactCircularStyle = [progressViewStyle("circular"), compactSize];
  const fillHeight = frame({ maxHeight: Infinity, alignment: "center" });

  const circularProgress = () =>
    knownProgress == null ? (
      <ProgressView modifiers={circularStyle} />
    ) : (
      <ProgressView value={knownProgress} modifiers={circularStyle} />
    );

  const copy = () => (
    <VStack alignment="leading">
      <Text modifiers={titleStyle}>{title}</Text>
      <Text modifiers={subtitleStyle}>{subtitle}</Text>
    </VStack>
  );

  const iconAndText = () => (
    <HStack alignment="center" spacing={iconTextGap}>
      <Image uiImage={iconUri} modifiers={expandedIconStyle} />
      {copy()}
    </HStack>
  );

  const outcome = (size: ReturnType<typeof frame>) => (
    <Image
      systemName={symbol}
      color={symbolColor}
      modifiers={[resizable(), aspectRatio({ ratio: 1, contentMode: "fit" }), size]}
    />
  );

  const trailing = () => (ended ? outcome(expandedSize) : progressControl());

  const progressControl = () => (
    <ZStack alignment="center" modifiers={[expandedSize]}>
      {circularProgress()}
      <Button
        target="stop"
        onPress={() => props}
        modifiers={[labelStyle("iconOnly"), buttonStyle("plain"), expandedSize]}
      >
        <RoundedRectangle
          cornerRadius={4}
          modifiers={[frame({ width: 16, height: 16 }), foregroundStyle("primary")]}
        />
      </Button>
    </ZStack>
  );

  const banner = (
    <HStack alignment="center" modifiers={[padding({ all: 14 })]}>
      {iconAndText()}
      <Spacer />
      {trailing()}
    </HStack>
  );

  return {
    banner,
    bannerSmall: banner,
    expandedLeading: (
      <ZStack alignment="center" modifiers={[fillHeight]}>
        <Image uiImage={iconUri} modifiers={expandedIconStyle} />
      </ZStack>
    ),
    expandedCenter: (
      <HStack alignment="center" modifiers={[padding({ leading: iconTextGap })]}>
        {copy()}
        <Spacer />
      </HStack>
    ),
    expandedTrailing: (
      <ZStack alignment="center" modifiers={[fillHeight]}>
        {trailing()}
      </ZStack>
    ),
    compactLeading: <Image uiImage={compactIconUri} modifiers={compactIconStyle} />,
    compactTrailing: ended ? (
      outcome(compactSize)
    ) : knownProgress == null ? (
        <ProgressView modifiers={compactCircularStyle} />
      ) : (
        <ProgressView value={knownProgress} modifiers={compactCircularStyle} />
      ),
    minimal: <Image uiImage={compactIconUri} modifiers={compactIconStyle} />,
  };
};

export default createLiveActivity<JobActivityProps>("BasaltJob", JobActivity);
