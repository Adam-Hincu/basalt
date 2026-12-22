import { useNavigation } from "expo-router";
import { useLayoutEffect, useState } from "react";

/** In ms. Only matters if the screen was already in place before this ran. */
const FALLBACK_MS = 150;

/**
 * False until the screen is attached and its navigation bar is in place, which
 * is right as its push begins.
 *
 * Mount a SwiftUI `ScrollView` under a transparent header only then. It keeps
 * the top inset it starts with, so one mounted earlier, before there is a bar,
 * starts too high and drops later.
 */
export function useScreenInPlace() {
  const navigation = useNavigation();
  const [inPlace, setInPlace] = useState(false);

  useLayoutEffect(() => {
    const show = () => setInPlace(true);
    // The event is the native stack's own, which the shared type leaves out.
    const unsubscribe = navigation.addListener(
      "transitionStart" as never,
      show as never,
    );
    const timeout = setTimeout(show, FALLBACK_MS);
    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, [navigation]);

  return inPlace;
}
