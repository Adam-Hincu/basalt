import { fg, fontStyle, space } from "@/constants/tokens";
import { HStack, Slider, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";

export type ProgressBarProps = {
  value: number;
  duration: number;
  showTimes?: boolean;
  onValueChange?: (value: number) => void;
  onEditingChanged?: (isEditing: boolean) => void;
};

function formatPlaybackTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return "0:00";
  }

  const seconds = Math.floor(totalSeconds);
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

const timeLabel = [
  fontStyle("caption2", { design: "monospaced", weight: "medium" }),
  fg.secondary,
];

export function ProgressBar({
  value,
  duration,
  showTimes = true,
  onValueChange,
  onEditingChanged,
}: ProgressBarProps) {
  const safeDuration = duration > 0 ? duration : 0;
  const safeValue = Math.min(Math.max(value, 0), safeDuration || 0);

  return (
    <VStack spacing={space.xs} alignment="leading">
      <Slider
        value={safeValue}
        min={0}
        max={safeDuration || 1}
        onValueChange={onValueChange}
        onEditingChanged={onEditingChanged}
        modifiers={[frame({ minWidth: 0, maxWidth: Infinity })]}
      />
      {showTimes ? (
        <HStack
          alignment="center"
          modifiers={[frame({ minWidth: 0, maxWidth: Infinity })]}
        >
          <Text modifiers={timeLabel}>{formatPlaybackTime(safeValue)}</Text>
          <Spacer />
          <Text modifiers={timeLabel}>{formatPlaybackTime(safeDuration)}</Text>
        </HStack>
      ) : null}
    </VStack>
  );
}
