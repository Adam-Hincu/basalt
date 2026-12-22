import { stackScreenOptions } from "@/constants/tokens";
import { Stack } from "expo-router";

/** Stack for one screen, with a small title in a bar the content runs under. */
export function InlineStack({ title }: { title: string }) {
  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerLargeTitleEnabled: false,
        title,
      }}
    />
  );
}
