import { color, hostStyle } from "@/constants/tokens";
import { Form, Host } from "@expo/ui/swift-ui";
import { Stack } from "expo-router";

export function CustomRulesPage() {
  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form />
      </Host>
    </>
  );
}
