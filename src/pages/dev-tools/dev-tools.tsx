import { color, hostStyle } from "@/constants/tokens";
import { Host } from "@expo/ui/swift-ui";
import { Stack } from "expo-router";

export function DevToolsPage() {
  return (
    <>
      <Stack.Header
        style={{ backgroundColor: "transparent" }}
        largeStyle={{ backgroundColor: "transparent" }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false} />
    </>
  );
}
