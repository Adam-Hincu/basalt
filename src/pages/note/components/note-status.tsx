import {
  fg,
  flexLeading,
  fontStyle,
  markdownHeading,
  noteOutline,
  pad,
  prominentButton,
  secondaryButton,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import {
  Button,
  Capsule,
  Circle,
  Divider,
  HStack,
  ProgressView,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  animation,
  Animation,
  controlSize,
  foregroundStyle,
  frame,
  opacity,
  padding,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";

const outlineFill = foregroundStyle({
  type: "color",
  color: noteOutline.fill,
});

function Heading({ children }: { children: string }) {
  return (
    <Text modifiers={[...markdownHeading[2], fg.tertiary, flexLeading]}>
      {children}
    </Text>
  );
}

function Line({ inset }: { inset: number }) {
  return (
    <Capsule
      modifiers={[
        outlineFill,
        frame({ height: noteOutline.line }),
        padding({ trailing: inset }),
      ]}
    />
  );
}

/**
 * Where the notes will go, before there are any: the same headings they get,
 * in the same place, over blank lines that fade out down the page.
 */
export function NoteOutline() {
  const { t } = useTranslation();

  return (
    <VStack
      alignment="leading"
      spacing={space.xl}
      modifiers={[flexLeading, accessibilityHidden(true)]}
    >
      <Divider />
      <VStack
        alignment="leading"
        spacing={noteOutline.lineSpacing}
        modifiers={[flexLeading]}
      >
        <Heading>{t("note.outline.summary")}</Heading>
        {noteOutline.summaryInsets.map((inset) => (
          <Line key={inset} inset={inset} />
        ))}
      </VStack>
      <VStack
        alignment="leading"
        spacing={noteOutline.lineSpacing}
        modifiers={[flexLeading]}
      >
        <Heading>{t("note.outline.keyPoints")}</Heading>
        {noteOutline.pointInsets.map((inset, index) => (
          <HStack
            key={inset}
            spacing={space.sm}
            modifiers={[opacity(noteOutline.pointOpacity[index])]}
          >
            <Circle
              modifiers={[
                outlineFill,
                frame({
                  width: noteOutline.bullet,
                  height: noteOutline.bullet,
                }),
              ]}
            />
            <Line inset={inset} />
          </HStack>
        ))}
      </VStack>
    </VStack>
  );
}

/** Generate button, or the progress it starts, held above the tab bar. */
export function GenerateBar({
  generating,
  onGenerate,
  onStop,
}: {
  generating: boolean;
  onGenerate: () => void;
  onStop: () => void;
}) {
  const { t } = useTranslation();
  const { aboveSafeArea } = useTabBarInset();

  return (
    <HStack
      spacing={space.md}
      modifiers={[
        pad.x("xl"),
        padding({ bottom: aboveSafeArea + space.lg }),
        animation(Animation.default, generating),
      ]}
    >
      {generating ? (
        <>
          <ProgressView modifiers={[progressViewStyle("circular")]} />
          <Text modifiers={[fontStyle("body"), fg.primary]}>
            {t("note.generating.title")}
          </Text>
          <Spacer />
          <Button
            label={t("note.generating.stop")}
            onPress={onStop}
            modifiers={[...secondaryButton, controlSize("large")]}
          />
        </>
      ) : (
        <Button
          onPress={onGenerate}
          modifiers={[...prominentButton, controlSize("large")]}
        >
          <Text
            modifiers={[
              fontStyle("headline"),
              frame({ minWidth: 0, maxWidth: Infinity }),
            ]}
          >
            {t("note.generateNotes")}
          </Text>
        </Button>
      )}
    </HStack>
  );
}
