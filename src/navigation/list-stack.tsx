import { stackScreenOptions } from "@/constants/tokens";
import { Stack } from "expo-router";
import type { ReactNode } from "react";

export function ListStack({
  title,
  largeTitle = true,
  children,
}: {
  title: string;
  largeTitle?: boolean;
  children?: ReactNode;
}) {
  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerLargeTitleEnabled: largeTitle,
        title,
      }}
    >
      {children}
    </Stack>
  );
}
