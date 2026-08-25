import { useRecording } from "@/api/audio";
import { color, cornerStyle, fg, fontStyle, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
    Capsule,
    Group,
    HStack,
    Rectangle,
    Text,
    VStack,
    ZStack,
} from "@expo/ui/swift-ui";
import {
    accessibilityAddTraits,
    accessibilityLabel,
    animation,
    Animation,
    clipped,
    contentTransition,
    foregroundStyle,
    frame,
    geometryGroup,
    monospacedDigit,
    offset,
    onGeometryChange,
    opacity,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useMemo, useRef, useState } from "react";

const BAR_WIDTH = space.xs;
const MIN_GAP = space.xxs;
/** Taller than the control chrome so levels read clearly. */
const WAVEFORM_HEIGHT = space.xxxl * 2 + space.xl;
const RECORDED_RATIO = 0.6;
const STEP_MS = 80;
const GROW_SECONDS = 0.22;
const SETTLE_SECONDS = 0.32;
const MAX_BAR_HEIGHT = WAVEFORM_HEIGHT;
const UPCOMING_OPACITY = 0.45;

type WaveBar = {
  id: number;
  amplitude: number | null;
};

type WaveLayout = {
  count: number;
  gap: number;
  pitch: number;
  recordedCount: number;
};

function layoutFor(width: number): WaveLayout | null {
  if (width < BAR_WIDTH) {
    return null;
  }

  const count = Math.max(
    1,
    Math.floor((width + MIN_GAP) / (BAR_WIDTH + MIN_GAP)),
  );
  const gap = count > 1 ? (width - count * BAR_WIDTH) / (count - 1) : 0;

  return {
    count,
    gap,
    pitch: BAR_WIDTH + gap,
    recordedCount: Math.max(1, Math.round(count * RECORDED_RATIO)),
  };
}

function createBars(layout: WaveLayout, nextId: { current: number }): WaveBar[] {
  const bars: WaveBar[] = [];
  for (let i = 0; i < layout.count + 1; i += 1) {
    nextId.current += 1;
    bars.push({
      id: nextId.current,
      amplitude: i < layout.recordedCount ? 0 : null,
    });
  }
  return bars;
}

function barHeight(amplitude: number | null): number {
  if (amplitude == null) {
    return BAR_WIDTH;
  }

  return BAR_WIDTH + amplitude * (MAX_BAR_HEIGHT - BAR_WIDTH);
}

function commitIncomingBar(
  bars: readonly WaveBar[],
  recordedCount: number,
  level: number,
): WaveBar[] {
  const incoming = bars[recordedCount];
  if (incoming == null || incoming.amplitude != null) {
    return [...bars];
  }

  return bars.map((bar, index) =>
    index === recordedCount ? { ...bar, amplitude: level } : bar,
  );
}

function shiftBars(bars: readonly WaveBar[], nextId: { current: number }): WaveBar[] {
  nextId.current += 1;
  return [...bars.slice(1), { id: nextId.current, amplitude: null }];
}

function formatTimer(durationMillis: number): string {
  const totalSec = Math.max(0, Math.floor(durationMillis / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function WaveBarSlot({ bar }: { bar: WaveBar }) {
  const height = barHeight(bar.amplitude);
  const recorded = bar.amplitude != null;

  return (
    <ZStack
      modifiers={[
        frame({ width: BAR_WIDTH, height: MAX_BAR_HEIGHT }),
        geometryGroup(),
      ]}
    >
      <Capsule
        cornerStyle={cornerStyle}
        modifiers={[
          frame({ width: BAR_WIDTH, height }),
          foregroundStyle(recorded ? color.tint : color.ios.systemGray),
          opacity(recorded ? 1 : UPCOMING_OPACITY),
          animation(Animation.easeOut({ duration: GROW_SECONDS }), height),
        ]}
      />
    </ZStack>
  );
}

function RecordingTimer({
  durationMillis,
  active,
  label,
}: {
  durationMillis: number;
  active: boolean;
  label: string;
}) {
  const elapsedSec = Math.floor(durationMillis / 1000);

  return (
    <Text
      modifiers={[
        fontStyle("title2", { weight: "semibold" }),
        fg.primary,
        monospacedDigit(),
        contentTransition("numericText"),
        animation(Animation.default, elapsedSec),
        accessibilityLabel(label),
        accessibilityAddTraits(active ? ["updatesFrequently"] : []),
      ]}
    >
      {formatTimer(durationMillis)}
    </Text>
  );
}

/**
 * Live microphone waveform. Bars fill the available width and scroll
 * right-to-left. A bar only grows in height when it crosses the record head;
 * its slot never moves as a result of that grow.
 */
export function Waveform() {
  const { t } = useTranslation();
  const { status, getLevel } = useRecording();
  const capturing =
    status.isRecording &&
    !status.isPaused &&
    status.pendingControl !== "pause" &&
    status.pendingControl !== "stop";
  const [width, setWidth] = useState(0);
  const [bars, setBars] = useState<WaveBar[]>([]);
  const [scrollX, setScrollX] = useState(0);
  const nextId = useRef(0);
  const getLevelRef = useRef(getLevel);
  const capturingRef = useRef(capturing);
  const scrollXRef = useRef(0);
  const velocityRef = useRef(0);
  getLevelRef.current = getLevel;
  capturingRef.current = capturing;

  const layout = useMemo(() => layoutFor(width), [width]);
  const timerMillis = status.isRecording ? status.durationMillis : 0;

  useEffect(() => {
    if (layout == null) {
      nextId.current = 0;
      scrollXRef.current = 0;
      velocityRef.current = 0;
      setBars([]);
      setScrollX(0);
      return;
    }

    if (!status.isRecording) {
      return;
    }

    nextId.current = 0;
    scrollXRef.current = 0;
    velocityRef.current = 0;
    setBars(createBars(layout, nextId));
    setScrollX(0);
  }, [layout, status.isRecording]);

  useEffect(() => {
    if (layout == null) {
      return;
    }

    if (!capturing && velocityRef.current <= 0) {
      return;
    }

    let frame = 0;
    let previous = performance.now();
    const pixelsPerMs = layout.pitch / STEP_MS;
    const settleMs = SETTLE_SECONDS * 1000;

    const step = (now: number) => {
      const dt = Math.min(now - previous, 32);
      previous = now;

      const target = capturingRef.current ? 1 : 0;
      const alpha = 1 - Math.exp(-dt / (settleMs / 3));
      velocityRef.current += (target - velocityRef.current) * alpha;

      if (velocityRef.current < 0.002) {
        velocityRef.current = 0;
      }

      if (velocityRef.current > 0) {
        let x = scrollXRef.current;
        x -= pixelsPerMs * dt * velocityRef.current;

        let wraps = 0;
        while (x <= -layout.pitch) {
          x += layout.pitch;
          wraps += 1;
        }

        if (wraps > 0) {
          const live = capturingRef.current;
          setBars((current) => {
            let next = current;
            for (let i = 0; i < wraps; i += 1) {
              next = commitIncomingBar(
                next,
                layout.recordedCount,
                live ? getLevelRef.current() : 0,
              );
              next = shiftBars(next, nextId);
            }
            return next;
          });
        }

        scrollXRef.current = x;
        setScrollX(x);
      }

      if (capturingRef.current || velocityRef.current > 0) {
        frame = requestAnimationFrame(step);
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [capturing, layout]);

  return (
    <VStack
      alignment="center"
      spacing={space.xxl}
      modifiers={[frame({ maxWidth: Infinity })]}
    >
      <RecordingTimer
        durationMillis={timerMillis}
        active={capturing}
        label={t("record.timer")}
      />
      <ZStack
        alignment="leading"
        modifiers={[
          frame({ maxWidth: Infinity, height: WAVEFORM_HEIGHT }),
          accessibilityLabel(t("record.waveform")),
          accessibilityAddTraits(capturing ? ["updatesFrequently"] : ["isImage"]),
        ]}
      >
        <Rectangle
          modifiers={[
            frame({ maxWidth: Infinity, height: WAVEFORM_HEIGHT }),
            opacity(0),
            onGeometryChange((geometry) => {
              const next = Math.round(geometry.width);
              setWidth((current) => (current === next ? current : next));
            }),
          ]}
        />
        {width > 0 && layout != null && bars.length > 0 ? (
          <Group
            modifiers={[
              frame({ width, height: WAVEFORM_HEIGHT }),
              clipped(),
            ]}
          >
            <HStack
              alignment="center"
              spacing={layout.gap}
              modifiers={[offset({ x: scrollX })]}
            >
              {bars.map((bar) => (
                <WaveBarSlot key={bar.id} bar={bar} />
              ))}
            </HStack>
          </Group>
        ) : null}
      </ZStack>
    </VStack>
  );
}
