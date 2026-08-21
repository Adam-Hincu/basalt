import { fg, flexLeading, fontStyle, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { MdSurface } from "../shared";
import { Button, Divider, HStack, ScrollView, Text, VStack } from "@expo/ui/swift-ui";
import {
  buttonStyle,
  fixedSize,
  frame,
  labelStyle,
  layoutPriority,
  multilineTextAlignment,
  padding,
  scrollIndicators,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";

export function MdCodeBlock({
  language,
  value,
}: {
  language?: string;
  value: string;
}) {
  const { t } = useTranslation();

  return (
    <MdSurface spacing="lg">
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[frame({ maxWidth: Infinity, alignment: "leading" })]}
      >
        <HStack
          alignment="center"
          spacing={space.sm}
          modifiers={[
            flexLeading,
            frame({ maxWidth: Infinity, alignment: "leading" }),
          ]}
        >
          {language ? (
            <Text
              modifiers={[
                fontStyle("subheadline", { weight: "medium" }),
                fg.primary,
                flexLeading,
                layoutPriority(1),
              ]}
            >
              {language}
            </Text>
          ) : (
            <HStack modifiers={[flexLeading, layoutPriority(1)]} />
          )}
          <Button
            label={t("markdown.codeCopy")}
            systemImage="doc.on.doc"
            modifiers={[buttonStyle("plain"), labelStyle("iconOnly")]}
            onPress={() => {}}
          />
        </HStack>
        <Divider />
      </VStack>
      <ScrollView
        axes="horizontal"
        showsIndicators
        modifiers={[
          frame({ maxWidth: Infinity }),
          fixedSize({ horizontal: false, vertical: true }),
          scrollIndicators("visible", "horizontal"),
        ]}
      >
        <VStack
          alignment="leading"
          spacing={0}
          modifiers={[padding({ bottom: space.md })]}
        >
          <Text
            modifiers={[
              fontStyle("subheadline", { design: "monospaced" }),
              multilineTextAlignment("leading"),
              fixedSize({ horizontal: true, vertical: true }),
              textSelection(true),
            ]}
          >
            {value}
          </Text>
        </VStack>
      </ScrollView>
    </MdSurface>
  );
}
