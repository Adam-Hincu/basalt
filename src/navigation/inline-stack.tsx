import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { blur, color, stackScreenOptions } from "@/constants/tokens";
import { Stack } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import type { ReactElement } from "react";

/**
 * Fades the content out under the bar. The system's own fade needs the bar to
 * find the screen's scroll view, and it misses one in a tab that loads later.
 */
function UnderBar({ children }: { children: ReactElement }) {
  const height = useHeaderHeight();

  return (
    <>
      {children}
      <ProgressiveBlur
        edge="top"
        height={height + blur.headerReach}
        ramp={blur.headerRamp}
        color={color.groupedBackground}
      />
    </>
  );
}

/** Stack for one screen, with a small title in a bar the content runs under. */
export function InlineStack({ title }: { title: string }) {
  return (
    <Stack
      screenLayout={({ children }) => <UnderBar>{children}</UnderBar>}
      screenOptions={{
        ...stackScreenOptions,
        headerLargeTitleEnabled: false,
        // Ours is there instead, the same on every screen.
        scrollEdgeEffects: { top: "hidden" },
        title,
      }}
    />
  );
}
