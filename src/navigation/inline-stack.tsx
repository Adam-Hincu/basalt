import { startRecording } from "@/api/record";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { blur, color, stackScreenOptions } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Stack } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import type { ReactElement } from "react";

import { useSideDrawer } from "./side-drawer";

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

/**
 * Stack for one screen of the drawer, with a small title in a bar the content
 * runs under, the sidebar's button on the left and record on the right.
 */
export function InlineStack({ title }: { title: string }) {
  const { t } = useTranslation();
  const { open } = useSideDrawer();

  return (
    <Stack
      screenLayout={({ children }) => <UnderBar>{children}</UnderBar>}
      screenOptions={{
        ...stackScreenOptions,
        headerLargeTitleEnabled: false,
        // Before iOS 26 the bar would draw a line across the fade.
        headerShadowVisible: false,
        // Ours is there instead, the same on every screen.
        scrollEdgeEffects: { top: "hidden" },
        title,
      }}
    >
      <Stack.Screen name="index">
        <Stack.Toolbar placement="left">
          <Stack.Toolbar.Button
            icon="line.3.horizontal"
            tintColor={color.label}
            accessibilityLabel={t("sidebar.open")}
            onPress={open}
          />
        </Stack.Toolbar>
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            icon="mic"
            tintColor={color.label}
            accessibilityLabel={t("sidebar.record")}
            onPress={() => startRecording("header")}
          />
        </Stack.Toolbar>
      </Stack.Screen>
    </Stack>
  );
}
