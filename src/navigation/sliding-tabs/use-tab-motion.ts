import { tabBar } from "@/constants/tokens";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Gesture } from "react-native-gesture-handler";
import {
  cancelAnimation,
  useAnimatedReaction,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

/** Quick, with a barely visible overshoot. */
const SETTLE_SPRING = { mass: 1, stiffness: 380, damping: 34 } as const;
const PRESS_SPRING = { mass: 1, stiffness: 420, damping: 30 } as const;
const RELEASE_MS = 180;
/** Sideways travel that turns a touch into a slide. */
const SLIDE_START = 4;
/** A finger resting this long picks the pill up without moving. */
const HOLD_MS = 180;
/** How far ahead, in seconds, a flick is projected to choose its tab. */
const FLICK_PROJECTION = 0.12;
/** Past the midpoint before the selection flips, so it cannot flicker there. */
const FLIP_DISTANCE = 0.54;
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
  return (
    inside +
    (OVERSCROLL * over) / (Math.abs(over) + 1)
  );
}

export type TabMotion = {
  /** Where the pill is, in tabs: 0 is the first tab, 0.5 halfway to the second. */
  position: SharedValue<number>;
  /** 1 while a finger holds the pill, 0 at rest. */
  press: SharedValue<number>;
  /** Tab under the pill. Flips around the midpoint while sliding. */
  active: SharedValue<number>;
};

type TabMotionOptions = {
  count: number;
  /** Selected tab in navigation state. */
  index: number;
  onSelect: (index: number) => void;
  /** The selected tab was tapped again. */
  onReselect: (index: number) => void;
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
}: TabMotionOptions) {
  const last = count - 1;
  const position = useSharedValue(index);
  const press = useSharedValue(0);
  const active = useSharedValue(index);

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

  useEffect(() => {
    if (requested.current === index) return;
    requested.current = index;
    active.set(index);
    position.set(withSpring(index, SETTLE_SPRING));
  }, [active, index, position]);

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

  const gesture = useMemo(() => {
    const toTabs = (x: number) => {
      "worklet";
      return x / tabBar.slot - 0.5;
    };

    const slide = (pan: ReturnType<typeof Gesture.Pan>) =>
      pan
        .onStart((event) => {
          cancelAnimation(position);
          const at = toTabs(event.x);
          const offset = position.get() - at;
          const reach = tabBar.pillWidth / 2 / tabBar.slot;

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
            active.set(next);
            scheduleOnRN(tick);
          }
          press.set(withTiming(0, { duration: RELEASE_MS }));
          position.set(withSpring(next, { ...SETTLE_SPRING, velocity }));
          scheduleOnRN(select, next);
        });

    const tap = Gesture.Tap()
      .maxDuration(HOLD_MS * 2)
      .onEnd((event, success) => {
        if (!success) return;
        const next = clamp(Math.floor(event.x / tabBar.slot), 0, last);
        if (next === active.get()) {
          scheduleOnRN(onReselect, next);
          return;
        }
        active.set(next);
        position.set(withSpring(next, SETTLE_SPRING));
        scheduleOnRN(tick);
        scheduleOnRN(select, next);
      });

    return Gesture.Race(
      slide(Gesture.Pan().activeOffsetX([-SLIDE_START, SLIDE_START])),
      slide(Gesture.Pan().activateAfterLongPress(HOLD_MS)),
      tap,
    );
  }, [
    active,
    dragging,
    finger,
    grab,
    grabRest,
    last,
    onReselect,
    position,
    press,
    select,
  ]);

  const motion = useMemo<TabMotion>(
    () => ({ position, press, active }),
    [active, position, press],
  );

  /** For VoiceOver, which activates a tab without a touch. */
  const activate = useCallback(
    (next: number) => {
      if (requested.current === next) {
        onReselect(next);
        return;
      }
      active.set(next);
      position.set(withSpring(next, SETTLE_SPRING));
      select(next);
    },
    [active, onReselect, position, select],
  );

  return { motion, gesture, activate };
}
