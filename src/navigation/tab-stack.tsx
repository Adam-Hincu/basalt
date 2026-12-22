import { stackScreenOptions } from "@/constants/tokens";
import { Stack } from "expo-router";
import type { ReactNode } from "react";

export function TabStack({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        title,
      }}
    >
      {children}
    </Stack>
  );
}
