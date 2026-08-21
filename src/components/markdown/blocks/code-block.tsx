import { fg, fontStyle } from "@/constants/tokens";
import { MdSurface } from "../shared";
import { Text } from "@expo/ui/swift-ui";
import { textSelection } from "@expo/ui/swift-ui/modifiers";

export function MdCodeBlock({
  language,
  value,
}: {
  language?: string;
  value: string;
}) {
  return (
    <MdSurface>
      {language ? (
        <Text modifiers={[fontStyle("caption2"), fg.secondary]}>
          {language}
        </Text>
      ) : null}
      <Text
        modifiers={[
          fontStyle("subheadline", { design: "monospaced" }),
          textSelection(true),
        ]}
      >
        {value}
      </Text>
    </MdSurface>
  );
}
