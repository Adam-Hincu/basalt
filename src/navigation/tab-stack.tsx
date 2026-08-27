import { stackScreenOptions } from "@/constants/tokens";
import { Stack } from "expo-router";

export function TabStack({ title }: { title: string }) {
  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        title,
      }}
    />
  );
}
