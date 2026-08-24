import { mdParagraph } from "../shared";
import { Text } from "@expo/ui/swift-ui";

export function MdParagraph({ children }: { children: string }) {
  return (
    <Text markdownEnabled modifiers={[...mdParagraph]}>
      {children}
    </Text>
  );
}
