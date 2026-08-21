import { color, fg, fill, fontStyle, pad, space } from "@/constants/tokens";
import { Text, VStack } from "@expo/ui/swift-ui";
import { frame, textSelection } from "@expo/ui/swift-ui/modifiers";

export function MdCodeBlock({
  language,
  value,
}: {
  language?: string;
  value: string;
}) {
  return (
    <VStack
      alignment="leading"
      modifiers={[
        fill(color.tertiaryBackground, "grouped"),
        frame({ maxWidth: Infinity, alignment: "leading" }),
      ]}
    >
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[
          pad.all("lg"),
          frame({ maxWidth: Infinity, alignment: "leading" }),
        ]}
      >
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
      </VStack>
    </VStack>
  );
}
