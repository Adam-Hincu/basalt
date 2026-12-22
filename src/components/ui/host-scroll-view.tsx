import { color } from "@/constants/tokens";
import { Host } from "@expo/ui/swift-ui";
import type { ReactNode } from "react";
import {
  ScrollView,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";

type HostScrollViewProps = {
  /** Padding around the content, the screen's insets included. */
  contentStyle?: StyleProp<ViewStyle>;
  /** Tint of the controls and menus inside. */
  seedColor?: ColorValue;
  /** SwiftUI content, as tall as it needs to be. All of it is laid out at once. */
  children: ReactNode;
};

/**
 * Scrolling SwiftUI content that ignores the safe area, for short lists inside
 * something that moves or scales.
 *
 * A SwiftUI `ScrollView` takes the safe area as an inset even if its `Host`
 * ignores it, and does not follow when a transform changes it: its content
 * starts in one place and later drops to another. For a plain screen, or for
 * long content, use the SwiftUI one.
 */
export function HostScrollView({
  contentStyle,
  seedColor = color.tint,
  children,
}: HostScrollViewProps) {
  return (
    <ScrollView
      contentContainerStyle={contentStyle}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
    >
      <Host
        ignoreSafeArea="all"
        matchContents={{ vertical: true }}
        seedColor={seedColor}
      >
        {children}
      </Host>
    </ScrollView>
  );
}
