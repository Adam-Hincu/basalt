import { useNavigation } from "expo-router";
import { useEffect, useRef, useState } from "react";

const POP_FALLBACK_MS = 350;

export type NotesListNavigation = Pick<
  ReturnType<typeof useNavigation>,
  "addListener"
>;

type Subscribe = (
  event: string,
  callback: (event: unknown) => void,
) => () => void;

function subscribe(
  navigation: NotesListNavigation,
  event: string,
  callback: (event: unknown) => void,
) {
  return (navigation.addListener as Subscribe)(event, callback);
}

/**
 * Unmounts list rows while a stack screen is covered (push), then remounts
 * after the pop transition. Sheets omit `navigation` and stay mounted.
 */
export function useNotesListPresence(
  navigation?: NotesListNavigation,
  onResume?: () => void,
): boolean {
  const [active, setActive] = useState(true);
  const hasLeftRef = useRef(false);
  const visibleRef = useRef(true);
  const onResumeRef = useRef(onResume);
  onResumeRef.current = onResume;

  useEffect(() => {
    if (!navigation) {
      return;
    }

    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let showTimer: ReturnType<typeof setTimeout> | undefined;

    const clearTimers = () => {
      if (hideTimer != null) {
        clearTimeout(hideTimer);
        hideTimer = undefined;
      }
      if (showTimer != null) {
        clearTimeout(showTimer);
        showTimer = undefined;
      }
    };

    const hideList = () => {
      hasLeftRef.current = true;
      if (!visibleRef.current) {
        return;
      }
      visibleRef.current = false;
      setActive(false);
    };

    const showList = () => {
      if (visibleRef.current) {
        return;
      }
      visibleRef.current = true;
      setActive(true);
      if (hasLeftRef.current) {
        onResumeRef.current?.();
      }
    };

    const unsubBlur = subscribe(navigation, "blur", () => {
      clearTimers();
      hasLeftRef.current = true;
      hideTimer = setTimeout(hideList, POP_FALLBACK_MS);
    });

    const unsubFocus = subscribe(navigation, "focus", () => {
      clearTimers();
      if (!hasLeftRef.current) {
        visibleRef.current = true;
        setActive(true);
        return;
      }
      showTimer = setTimeout(showList, POP_FALLBACK_MS);
    });

    const unsubEnd = subscribe(navigation, "transitionEnd", (event) => {
      const closing = Boolean(
        event &&
          typeof event === "object" &&
          "data" in event &&
          (event as { data?: { closing?: boolean } }).data?.closing,
      );
      if (closing) {
        clearTimers();
        hideList();
        return;
      }
      if (!hasLeftRef.current) {
        return;
      }
      clearTimers();
      showList();
    });

    return () => {
      unsubBlur();
      unsubFocus();
      unsubEnd();
      clearTimers();
    };
  }, [navigation]);

  return navigation ? active : true;
}
