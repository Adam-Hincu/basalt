import { color, hostStyle } from "@/constants/tokens";
import { Form, Host } from "@expo/ui/swift-ui";

export function AboutPage() {
  return (
    <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
      <Form />
    </Host>
  );
}
