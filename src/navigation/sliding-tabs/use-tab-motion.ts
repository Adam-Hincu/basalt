import { tabBar } from "@/constants/tokens";
import * as Haptics from "expo-haptics";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type RefObject,
} from "react";
import { Gesture, type GestureType } from "react-native-gesture-handler";
import {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";

// Timings and distances below were measured frame by frame on the reference.

/** Glides to its tab without overshooting. */
const SETTLE_SPRING = { mass: 1, stiffness: 330, damping: 36 } as const;
const PRESS_SPRING = { mass: 1, stiffness: 330, damping: 36 } as const;
/** Follows a moving target a few frames late. */
export const FOLLOW_SPRING = { mass: 1, stiffness: 1400, damping: 75 } as const;
const RELEASE_MS = 220;
/** Pill shrinking under a finger that has just touched it. */
const DIP_MS = 130;
const TOOLTIP_IN_MS = 200;
const TOOLTIP_OUT_MS = 150;
/** How far the tooltip leans from its tab's center toward the pill. */
const TOOLTIP_LEAN = 0.4;
/** Sideways travel that turns a touch into a slide. */
const SLIDE_START = 6;
/**
 * A finger resting this long picks the pill up without moving. Long enough
 * that an ordinary press stays a tap, which shows no tooltip.
 */
const HOLD_MS = 350;
/** How far ahead, in seconds, a flick is projected to choose its tab. */
const FLICK_PROJECTION = 0.12;
/** Past the midpoint before the selection flips, so it cannot flicker there. */
const FLIP_DISTANCE = 0.52;
/** Furthest the pill can be pulled past the first or last tab, in tabs. */
const OVERSCROLL = 0.16;

function clamp(value: number, min: number, max: number) {
  "worklet";
  return Math.min(max, Math.max(min, value));
}

/** Follows the finger exactly between the tabs, and resists past the ends. */
function resist(value: number, last: number) {
  "worklet";
  const inside = clamp(value, 0, last);
  const over = value - inside;
  return inside + (OVERSCROLL * over) / (Math.abs(over) + 1);
}

export type TabMotion = {
  /** Where the pill is, in tabs: 0 is the first tab, 0.5 halfway to the second. */
  position: SharedValue<number>;
  /** `position` a few frames ago. The gap between them is the pill's speed. */
  trail: SharedValue<number>;
  /** 1 while a finger holds the pill, 0 at rest. */
  press: SharedValue<number>;
  /** 1 while a finger has touched the pill but not picked it up yet. */
  dip: SharedValue<number>;
  /** 1 while the tooltip is shown. */
  tooltip: SharedValue<number>;
  /** Where the tooltip is, in tabs. Loosely tied to the pill, and late. */
  tooltipPosition: SharedValue<number>;
  /** Tab under the pill. Flips around the midpoint while sliding. */
  active: SharedValue<number>;
  /**
   * The two tabs a glide runs between. The screens go straight from one to the
   * other while the pill passes everything in the middle. Null while a finger
   * holds the pill: then the screens follow `position`.
   */
  glide: SharedValue<{ from: number; to: number } | null>;
  /** How far that glide is, from 0 to 1. */
  travel: SharedValue<number>;
};

type TabMotionOptions = {
  count: number;
  /** Selected tab in navigation state. */
  index: number;
  onSelect: (index: number) => void;
  /** The selected tab was tapped again. */
  onReselect: (index: number) => void;
  /** Drag of a parent that waits for the ones on the bar. */
  blocks?: RefObject<GestureType | undefined>;
};

function tick() {
  void Haptics.selectionAsync();
}

/**
 * One fractional position drives the pill, the icons and the screens, all on
 * the UI thread. Navigation state changes once, when the finger lets go.
 */
export function useTabMotion({
  count,
  index,
  onSelect,
  onReselect,
  blocks,
}: TabMotionOptions) {
  const last = count - 1;
  const position = useSharedValue(index);
  const press = useSharedValue(0);
  const active = useSharedValue(index);
  const trail = useSharedValue(index);
  const dip = useSharedValue(0);
  const tooltip = useSharedValue(0);
  const tooltipPosition = useSharedValue(index);
  const glide = useSharedValue<{ from: number; to: number } | null>(null);
  const travel = useSharedValue(0);

  const dragging = useSharedValue(false);
  const finger = useSharedValue(index);
  /** Distance kept between finger and pill, so grabbing its edge does not jump. */
  const grab = useSharedValue(0);
  /** Where that distance ends up once the pill has caught up. */
  const grabRest = useSharedValue(0);

  /** Last tab this hook asked for. Any other index came from navigation. */
  const requested = useRef(index);

  const select = useCallback(
    (next: number) => {
      if (requested.current === next) return;
      requested.current = next;
      onSelect(next);
    },
    [onSelect],
  );

  /** Not held by a finger: the pill and the screens run over by themselves. */
  const glideTo = useCallback(
    (next: number, velocity: number) => {
      "worklet";
      const at = position.get();
      active.set(next);
      position.set(withSpring(next, { ...SETTLE_SPRING, velocity }));

      const current = glide.get();
      let from: number;
      let start: number;
      if (!current) {
        from = clamp(Math.round(at), 0, last);
        // Already on its screen: settling on `position` is all that is left.
        if (from === next) return;
        start = (at - from) * (next > from ? 1 : -1);
      } else if (current.to === next) {
        return;
      } else if (current.from === next) {
        from = current.to;
        start = 1 - travel.get();
      } else {
        // On to a third tab, from the screen that shows, as faded as it is.
        const done = travel.get();
        from = done < 0.5 ? current.from : current.to;
        start = (1 - Math.abs(2 * done - 1)) / 2;
      }
      glide.set({ from, to: next });
      travel.set(start);
      travel.set(
        withSpring(1, {
          ...SETTLE_SPRING,
          velocity: Math.abs(velocity / (next - from)),
        }),
      );
    },
    [active, glide, last, position, travel],
  );

  useEffect(() => {
    if (requested.current === index) return;
    requested.current = index;
    scheduleOnUI(glideTo, index, 0);
  }, [glideTo, index]);

  useAnimatedReaction(
    () => (dragging.get() ? finger.get() + grab.get() : null),
    (next) => {
      if (next === null) return;
      const resisted = resist(next, last);
      position.set(resisted);

      if (Math.abs(resisted - active.get()) > FLIP_DISTANCE) {
        active.set(clamp(Math.round(resisted), 0, last));
        scheduleOnRN(tick);
      }
    },
  );

  useAnimatedReaction(
    () => position.get(),
    (next) => {
      trail.set(withSpring(next, FOLLOW_SPRING));
    },
  );

  useAnimatedReaction(
    () => active.get() + TOOLTIP_LEAN * (position.get() - active.get()),
    (next) => {
      tooltipPosition.set(withSpring(next, FOLLOW_SPRING));
    },
  );

  const gesture = useMemo(() => {
    const toTabs = (x: number) => {
      "worklet";
      return x / tabBar.slot - 0.5;
    };

    const reach = tabBar.pillWidth / 2 / tabBar.slot;

    const slide = (pan: ReturnType<typeof Gesture.Pan>) =>
      pan
        .onStart((event) => {
          cancelAnimation(position);
          glide.set(null);
          const at = toTabs(event.x);
          const offset = position.get() - at;

          finger.set(at);
          grab.set(offset);
          grabRest.set(offset);
          // Picked up away from the pill: it runs over to the finger.
          if (Math.abs(offset) > reach) {
            grabRest.set(0);
            grab.set(withSpring(0, SETTLE_SPRING));
          }
          dragging.set(true);
          press.set(withSpring(1, PRESS_SPRING));
          tooltip.set(
            withTiming(1, {
              duration: TOOLTIP_IN_MS,
              easing: Easing.out(Easing.quad),
            }),
          );
        })
        .onUpdate((event) => {
          finger.set(toTabs(event.x));
        })
        .onFinalize((event) => {
          if (!dragging.get()) return;
          dragging.set(false);
          cancelAnimation(grab);

          const velocity = event.velocityX / tabBar.slot;
          // From the finger, not the pill: a short press ends before it arrives.
          const next = clamp(
            Math.round(
              finger.get() + grabRest.get() + velocity * FLICK_PROJECTION,
            ),
            0,
            last,
          );
          if (next !== active.get()) {
            scheduleOnRN(tick);
          }
          press.set(withTiming(0, { duration: RELEASE_MS }));
          tooltip.set(withTiming(0, { duration: TOOLTIP_OUT_MS }));
          glideTo(next, velocity);
          scheduleOnRN(select, next);
        });

    const tap = Gesture.Tap()
      .maxDuration(HOLD_MS)
      .onBegin((event) => {
        if (Math.abs(toTabs(event.x) - position.get()) > reach) return;
        dip.set(
          withTiming(1, { duration: DIP_MS, easing: Easing.out(Easing.quad) }),
        );
      })
      .onEnd((event, success) => {
        if (!success) return;
        const next = clamp(Math.floor(event.x / tabBar.slot), 0, last);
        if (next === active.get()) {
          scheduleOnRN(onReselect, next);
          return;
        }
        glideTo(next, 0);
        scheduleOnRN(tick);
        scheduleOnRN(select, next);
      })
      .onFinalize(() => {
        dip.set(withTiming(0, { duration: RELEASE_MS }));
      });

    const swipe = slide(
      Gesture.Pan().activeOffsetX([-SLIDE_START, SLIDE_START]),
    );
    const hold = slide(Gesture.Pan().activateAfterLongPress(HOLD_MS));
    if (blocks) {
      swipe.blocksExternalGesture(blocks);
      hold.blocksExternalGesture(blocks);
    }

    return Gesture.Race(swipe, hold, tap);
  }, [
    active,
    blocks,
    dip,
    dragging,
    finger,
    grab,
    grabRest,
    glide,
    glideTo,
    last,
    onReselect,
    position,
    press,
    select,
    tooltip,
  ]);

  const motion = useMemo<TabMotion>(
    () => ({
      position,
      trail,
      press,
      dip,
      tooltip,
      tooltipPosition,
      active,
      glide,
      travel,
    }),
    [
      active,
      dip,
      glide,
      position,
      press,
      tooltip,
      tooltipPosition,
      trail,
      travel,
    ],
  );

  /** For VoiceOver, which activates a tab without a touch. */
  const activate = useCallback(
    (next: number) => {
      if (requested.current === next) {
        onReselect(next);
        return;
      }
      scheduleOnUI(glideTo, next, 0);
      select(next);
    },
    [glideTo, onReselect, select],
  );

  return { motion, gesture, activate };
}
