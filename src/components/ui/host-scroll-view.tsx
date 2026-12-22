import { color } from "@/constants/tokens";
import { Host } from "@expo/ui/swift-ui";
import type { ReactNode } from "react";
import { ScrollView, type StyleProp, type ViewStyle } from "react-native";

type HostScrollViewProps = {
  /**
   * `automatic` starts below the navigation bar. `none` starts at the very top
   * of the screen, for a screen that adds the insets to its own padding.
   */
  insets?: "automatic" | "none";
  showsIndicator?: boolean;
  /** Padding around the content. */
  contentStyle?: StyleProp<ViewStyle>;
  /** SwiftUI content, as tall as it needs to be. */
  children: ReactNode;
};

/**
 * Scrolling page of SwiftUI content whose start does not move.
 *
 * A SwiftUI `ScrollView` takes the safe area as an inset even if its `Host`
 * ignores it, and does not follow when that changes: under a transform, or while
 * a screen is pushed, the content starts in one place and later drops to
 * another. This scroll view keeps its content in place through those changes.
 */
export function HostScrollView({
  insets = "automatic",
  showsIndicator = true,
  contentStyle,
  children,
}: HostScrollViewProps) {
  return (
    <ScrollView
      contentContainerStyle={contentStyle}
      contentInsetAdjustmentBehavior={
        insets === "automatic" ? "automatic" : "never"
      }
      automaticallyAdjustsScrollIndicatorInsets={insets === "automatic"}
      showsVerticalScrollIndicator={showsIndicator}
    >
      <Host
        ignoreSafeArea="all"
        matchContents={{ vertical: true }}
        seedColor={color.tint}
      >
        {children}
      </Host>
    </ScrollView>
  );
}
