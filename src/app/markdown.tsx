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
  MdTable,
  MdTableCell,
  MdTableRow,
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

          <MdHeading depth={2}>{t("markdown.h2Table")}</MdHeading>
          <MdTable>
            <MdTableRow header>
              <MdTableCell header>{t("markdown.tableFeature")}</MdTableCell>
              <MdTableCell header>{t("markdown.tableSupport")}</MdTableCell>
              <MdTableCell header>{t("markdown.tableSyntax")}</MdTableCell>
              <MdTableCell header>{t("markdown.tableExample")}</MdTableCell>
              <MdTableCell header>{t("markdown.tableSource")}</MdTableCell>
              <MdTableCell header wrap>
                {t("markdown.tableNotes")}
              </MdTableCell>
            </MdTableRow>
            <MdTableRow>
              <MdTableCell>{t("markdown.tableInline")}</MdTableCell>
              <MdTableCell>{t("markdown.tableInlineSupport")}</MdTableCell>
              <MdTableCell>{t("markdown.tableInlineSyntax")}</MdTableCell>
              <MdTableCell>{t("markdown.tableInlineExample")}</MdTableCell>
              <MdTableCell>{t("markdown.tableInlineSource")}</MdTableCell>
              <MdTableCell wrap>{t("markdown.tableInlineNotes")}</MdTableCell>
            </MdTableRow>
            <MdTableRow>
              <MdTableCell>{t("markdown.tableBlocks")}</MdTableCell>
              <MdTableCell>{t("markdown.tableBlocksSupport")}</MdTableCell>
              <MdTableCell>{t("markdown.tableBlocksSyntax")}</MdTableCell>
              <MdTableCell>{t("markdown.tableBlocksExample")}</MdTableCell>
              <MdTableCell>{t("markdown.tableBlocksSource")}</MdTableCell>
              <MdTableCell wrap>{t("markdown.tableBlocksNotes")}</MdTableCell>
            </MdTableRow>
            <MdTableRow>
              <MdTableCell>{t("markdown.tableTables")}</MdTableCell>
              <MdTableCell>{t("markdown.tableTablesSupport")}</MdTableCell>
              <MdTableCell>{t("markdown.tableTablesSyntax")}</MdTableCell>
              <MdTableCell>{t("markdown.tableTablesExample")}</MdTableCell>
              <MdTableCell>{t("markdown.tableTablesSource")}</MdTableCell>
              <MdTableCell wrap>{t("markdown.tableTablesNotes")}</MdTableCell>
            </MdTableRow>
            <MdTableRow>
              <MdTableCell>{t("markdown.tableImages")}</MdTableCell>
              <MdTableCell>{t("markdown.tableImagesSupport")}</MdTableCell>
              <MdTableCell>{t("markdown.tableImagesSyntax")}</MdTableCell>
              <MdTableCell>{t("markdown.tableImagesExample")}</MdTableCell>
              <MdTableCell>{t("markdown.tableImagesSource")}</MdTableCell>
              <MdTableCell wrap>{t("markdown.tableImagesNotes")}</MdTableCell>
            </MdTableRow>
            <MdTableRow>
              <MdTableCell>{t("markdown.tableTasks")}</MdTableCell>
              <MdTableCell>{t("markdown.tableTasksSupport")}</MdTableCell>
              <MdTableCell>{t("markdown.tableTasksSyntax")}</MdTableCell>
              <MdTableCell>{t("markdown.tableTasksExample")}</MdTableCell>
              <MdTableCell>{t("markdown.tableTasksSource")}</MdTableCell>
              <MdTableCell wrap>{t("markdown.tableTasksNotes")}</MdTableCell>
            </MdTableRow>
          </MdTable>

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
