import { color, stackScreenOptions } from "@/constants/tokens";
import { Stack } from "expo-router";

/** A tab's own stack: its list, and the note that opens from it. */
export function TabStack({
  title,
  detail,
}: {
  title: string;
  /** Route name of the note screen in this tab's folder. */
  detail: string;
}) {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title }} />
      <Stack.Screen
        name={detail}
        options={{
          title: "",
          headerLargeTitleEnabled: false,
          headerBackButtonDisplayMode: "minimal",
          headerTintColor: color.label,
        }}
      />
    </Stack>
  );
}
