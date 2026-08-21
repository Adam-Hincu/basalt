import { fg, fontStyle } from "@/constants/tokens";
import { Text } from "@expo/ui/swift-ui";

export function MdCodeSpan({ children }: { children: string }) {
  return (
    <Text
      modifiers={[
        fontStyle("callout", { design: "monospaced" }),
        fg.secondary,
      ]}
    >
      {children}
    </Text>
  );
}
