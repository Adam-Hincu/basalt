import { mdFootnote } from "../shared";
import { Text } from "@expo/ui/swift-ui";

export function MdFootnote({
  marker,
  children,
}: {
  marker: string;
  children: string;
}) {
  return (
    <Text markdownEnabled modifiers={[...mdFootnote]}>
      {`${marker} ${children}`}
    </Text>
  );
}
