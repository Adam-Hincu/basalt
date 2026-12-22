import { color } from "@/constants/tokens";
import { Stack } from "expo-router";

/**
 * X in the corner of a route shown as a sheet. Call it inside a `Stack.Screen`:
 * Expo Router only finds a toolbar that is a direct child, not one inside a
 * component of ours.
 */
export function sheetCloseButton(label: string, onPress: () => void) {
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button
        icon="xmark"
        tintColor={color.label}
        accessibilityLabel={label}
        onPress={onPress}
      />
    </Stack.Toolbar>
  );
}
