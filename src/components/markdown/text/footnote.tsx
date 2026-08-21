import { fg, fontStyle, wrapText } from "@/constants/tokens";
import { Text } from "@expo/ui/swift-ui";
import { textSelection } from "@expo/ui/swift-ui/modifiers";

export function MdFootnote({
  marker,
  children,
}: {
  marker: string;
  children: string;
}) {
  return (
    <Text
      markdownEnabled
      modifiers={[
        fontStyle("footnote"),
        fg.secondary,
        ...wrapText,
        textSelection(true),
      ]}
    >
      {`${marker} ${children}`}
    </Text>
  );
}
