import { fontStyle, wrapText } from "@/constants/tokens";
import { Text } from "@expo/ui/swift-ui";
import { textSelection } from "@expo/ui/swift-ui/modifiers";

export function MdParagraph({ children }: { children: string }) {
  return (
    <Text
      markdownEnabled
      modifiers={[fontStyle("body"), ...wrapText, textSelection(true)]}
    >
      {children}
    </Text>
  );
}
