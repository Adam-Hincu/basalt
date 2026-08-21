import { color, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  MdCodeBlock,
  MdDocument,
  MdFigure,
  MdFootnote,
  MdHeading,
  MdList,
  MdListItem,
  MdParagraph,
  MdQuote,
  MdRule,
  MdTask,
} from "@/markdown";
import { Host } from "@expo/ui/swift-ui";
import { Stack } from "expo-router";
import { useState } from "react";

export default function MarkdownPreview() {
  const { t } = useTranslation();
  const [taskDone, setTaskDone] = useState(true);
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskPartial, setTaskPartial] = useState(true);

  return (
    <>
      <Stack.Screen
        options={{
          title: t("markdown.title"),
          headerLargeTitle: true,
        }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <MdDocument>
          <MdHeading depth={1}>{t("markdown.h1")}</MdHeading>
          <MdParagraph>{t("markdown.lede")}</MdParagraph>

          <MdHeading depth={2}>{t("markdown.h2Type")}</MdHeading>
          <MdHeading depth={3}>{t("markdown.h3")}</MdHeading>
          <MdHeading depth={4}>{t("markdown.h4")}</MdHeading>
          <MdHeading depth={5}>{t("markdown.h5")}</MdHeading>
          <MdHeading depth={6}>{t("markdown.h6")}</MdHeading>

          <MdHeading depth={2}>{t("markdown.h2Quote")}</MdHeading>
          <MdQuote>
            <MdParagraph>{t("markdown.quote")}</MdParagraph>
            <MdQuote>
              <MdParagraph>{t("markdown.quoteNested")}</MdParagraph>
            </MdQuote>
          </MdQuote>

          <MdHeading depth={2}>{t("markdown.h2Wrap")}</MdHeading>
          <MdParagraph>{t("markdown.wrapIntro")}</MdParagraph>

          <MdHeading depth={3}>{t("markdown.wrapParagraph")}</MdHeading>
          <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>

          <MdHeading depth={3}>{t("markdown.wrapQuote")}</MdHeading>
          <MdQuote>
            <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>
            <MdQuote>
              <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>
            </MdQuote>
          </MdQuote>

          <MdHeading depth={3}>{t("markdown.wrapList")}</MdHeading>
          <MdList>
            <MdListItem>
              <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>
            </MdListItem>
            <MdListItem>
              <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>
              <MdList>
                <MdListItem>
                  <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>
                </MdListItem>
              </MdList>
            </MdListItem>
          </MdList>

          <MdHeading depth={3}>{t("markdown.wrapTask")}</MdHeading>
          <MdTask
            label={t("markdown.wrapLong")}
            isOn={taskOpen}
            onIsOnChange={setTaskOpen}
          />

          <MdHeading depth={3}>{t("markdown.wrapFootnote")}</MdHeading>
          <MdFootnote marker="*">{t("markdown.wrapLong")}</MdFootnote>

          <MdHeading depth={2}>{t("markdown.h2Lists")}</MdHeading>
          <MdParagraph>{t("markdown.listIntro")}</MdParagraph>
          <MdList>
            <MdListItem>
              <MdParagraph>{t("markdown.ul1")}</MdParagraph>
            </MdListItem>
            <MdListItem>
              <MdParagraph>{t("markdown.ul2")}</MdParagraph>
              <MdList>
                <MdListItem>
                  <MdParagraph>{t("markdown.ul2a")}</MdParagraph>
                </MdListItem>
                <MdListItem>
                  <MdParagraph>{t("markdown.ul2b")}</MdParagraph>
                </MdListItem>
              </MdList>
            </MdListItem>
            <MdListItem>
              <MdParagraph>{t("markdown.ul3")}</MdParagraph>
            </MdListItem>
          </MdList>
          <MdList>
            <MdListItem ordered index={1}>
              <MdParagraph>{t("markdown.ol1")}</MdParagraph>
            </MdListItem>
            <MdListItem ordered index={2}>
              <MdParagraph>{t("markdown.ol2")}</MdParagraph>
            </MdListItem>
            <MdListItem ordered index={3}>
              <MdParagraph>{t("markdown.ol3")}</MdParagraph>
            </MdListItem>
          </MdList>

          <MdHeading depth={2}>{t("markdown.h2Tasks")}</MdHeading>
          <MdTask
            label={t("markdown.taskDone")}
            isOn={taskDone}
            onIsOnChange={setTaskDone}
          />
          <MdTask
            label={t("markdown.taskOpen")}
            isOn={taskOpen}
            onIsOnChange={setTaskOpen}
          />
          <MdTask
            label={t("markdown.taskPartial")}
            isOn={taskPartial}
            onIsOnChange={setTaskPartial}
          />

          <MdHeading depth={2}>{t("markdown.h2Code")}</MdHeading>
          <MdCodeBlock
            language={t("markdown.codeLanguage")}
            value={t("markdown.codeBody")}
          />

          <MdHeading depth={2}>{t("markdown.h2Image")}</MdHeading>
          <MdFigure
            alt={t("markdown.imageAlt")}
            caption={t("markdown.imageCaption")}
          />

          <MdHeading depth={2}>{t("markdown.h2Break")}</MdHeading>
          <MdRule />
          <MdParagraph>{t("markdown.afterRule")}</MdParagraph>

          <MdHeading depth={2}>{t("markdown.h2Footnotes")}</MdHeading>
          <MdParagraph>{t("markdown.footnoteBody")}</MdParagraph>
          <MdFootnote marker="1.">{t("markdown.footnote1")}</MdFootnote>
          <MdFootnote marker="2.">{t("markdown.footnote2")}</MdFootnote>
        </MdDocument>
      </Host>
    </>
  );
}
