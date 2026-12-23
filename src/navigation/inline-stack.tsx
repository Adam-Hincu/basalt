import { startRecording } from "@/api/record";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { blur, color, stackScreenOptions } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Stack } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useVerticalBarEdgeIOS } from "expo-status-bar";
import type { ReactElement } from "react";

import { useSideDrawer } from "./side-drawer";
import { useSurroundingTabs } from "./sliding-tabs";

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
 * runs under, the sidebar's button on the left and record on the right. A vertical bar
 * also has the tabs around the screen.
 */
export function InlineStack({ title }: { title: string }) {
  const { t } = useTranslation();
  const { docked, open } = useSideDrawer();
  const vertical = useVerticalBarEdgeIOS() !== null;
  const tabs = useSurroundingTabs();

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
        {docked ? null : (
          <Stack.Toolbar placement="left">
            <Stack.Toolbar.Button
              icon="line.3.horizontal"
              tintColor={color.label}
              accessibilityLabel={t("sidebar.open")}
              onPress={open}
            >
              {t("sidebar.open")}
            </Stack.Toolbar.Button>
          </Stack.Toolbar>
        )}
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            icon="mic"
            tintColor={color.label}
            accessibilityLabel={t("sidebar.record")}
            onPress={() => startRecording("header")}
          >
            {t("sidebar.record")}
          </Stack.Toolbar.Button>
          {vertical
            ? tabs?.items.map((item, index) => (
                <Stack.Toolbar.Button
                  key={item.name}
                  icon={index === tabs.index ? item.selectedIcon : item.icon}
                  selected={index === tabs.index}
                  separateBackground={index === 0}
                  tintColor={color.label}
                  accessibilityLabel={item.label}
                  onPress={() => tabs.activate(index)}
                >
                  {item.label}
                </Stack.Toolbar.Button>
              ))
            : null}
        </Stack.Toolbar>
      </Stack.Screen>
    </Stack>
  );
}
