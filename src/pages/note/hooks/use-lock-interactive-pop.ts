import { useNavigation } from "expo-router";
import { useEffect } from "react";

/**
 * Temporarily disables the native-stack interactive pop (swipe-back) gesture.
 * Restores it when unlocked or on unmount. Does not affect Expo UI SwipeActions.
 */
export function useLockInteractivePop(locked: boolean) {
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !locked });
    return () => {
      navigation.setOptions({ gestureEnabled: true });
    };
  }, [locked, navigation]);
}
