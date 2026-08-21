import { color, hostStyle } from "@/constants/tokens";
import { useTranslation, type TxKey } from "@/i18n";
import {
  MdBulletItem,
  MdBulletList,
  MdCodeBlock,
  MdDocument,
  MdFootnote,
  MdHeading,
  MdImage,
  MdNumberedItem,
  MdNumberedList,
  MdParagraph,
  MdQuote,
  MdRule,
  MdTable,
  MdTask,
  MdTaskList,
} from "@/components/markdown";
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
          <MdBulletList>
            <MdBulletItem>
              <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>
            </MdBulletItem>
            <MdBulletItem>
              <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>
              <MdBulletList>
                <MdBulletItem>
                  <MdParagraph>{t("markdown.wrapLong")}</MdParagraph>
                </MdBulletItem>
              </MdBulletList>
            </MdBulletItem>
          </MdBulletList>

          <MdHeading depth={3}>{t("markdown.wrapTask")}</MdHeading>
          <MdTaskList>
            <MdTask
              label={t("markdown.wrapLong")}
              isOn={taskOpen}
              onIsOnChange={setTaskOpen}
            />
          </MdTaskList>

          <MdHeading depth={3}>{t("markdown.wrapFootnote")}</MdHeading>
          <MdFootnote marker="*">{t("markdown.wrapLong")}</MdFootnote>

          <MdHeading depth={2}>{t("markdown.h2Lists")}</MdHeading>
          <MdParagraph>{t("markdown.listIntro")}</MdParagraph>
          <MdBulletList>
            <MdBulletItem>
              <MdParagraph>{t("markdown.ul1")}</MdParagraph>
            </MdBulletItem>
            <MdBulletItem>
              <MdParagraph>{t("markdown.ul2")}</MdParagraph>
              <MdBulletList>
                <MdBulletItem>
                  <MdParagraph>{t("markdown.ul2a")}</MdParagraph>
                </MdBulletItem>
                <MdBulletItem>
                  <MdParagraph>{t("markdown.ul2b")}</MdParagraph>
                </MdBulletItem>
              </MdBulletList>
            </MdBulletItem>
            <MdBulletItem>
              <MdParagraph>{t("markdown.ul3")}</MdParagraph>
            </MdBulletItem>
          </MdBulletList>
          <MdNumberedList>
            <MdNumberedItem>
              <MdParagraph>{t("markdown.ol1")}</MdParagraph>
            </MdNumberedItem>
            <MdNumberedItem>
              <MdParagraph>{t("markdown.ol2")}</MdParagraph>
            </MdNumberedItem>
            <MdNumberedItem>
              <MdParagraph>{t("markdown.ol3")}</MdParagraph>
            </MdNumberedItem>
          </MdNumberedList>

          <MdHeading depth={2}>{t("markdown.h2Tasks")}</MdHeading>
          <MdTaskList>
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
          </MdTaskList>

          <MdHeading depth={2}>{t("markdown.h2Code")}</MdHeading>
          <MdParagraph>{t("markdown.codeIntro")}</MdParagraph>

          <MdHeading depth={3}>
            {t("markdown.codeExamples.shortHeading")}
          </MdHeading>
          <MdParagraph>{t("markdown.codeExamples.shortCaption")}</MdParagraph>
          <MdCodeBlock
            language={t("markdown.codeExamples.shortLanguage")}
            value={t("markdown.codeExamples.shortBody")}
          />

          <MdHeading depth={3}>
            {t("markdown.codeExamples.mediumHeading")}
          </MdHeading>
          <MdParagraph>{t("markdown.codeExamples.mediumCaption")}</MdParagraph>
          <MdCodeBlock
            language={t("markdown.codeExamples.mediumLanguage")}
            value={t("markdown.codeExamples.mediumBody")}
          />

          <MdHeading depth={3}>
            {t("markdown.codeExamples.longHeading")}
          </MdHeading>
          <MdParagraph>{t("markdown.codeExamples.longCaption")}</MdParagraph>
          <MdCodeBlock
            language={t("markdown.codeExamples.longLanguage")}
            value={t("markdown.codeExamples.longBody")}
          />

          <MdHeading depth={3}>
            {t("markdown.codeExamples.nestedHeading")}
          </MdHeading>
          <MdParagraph>{t("markdown.codeExamples.nestedCaption")}</MdParagraph>
          <MdCodeBlock
            language={t("markdown.codeExamples.nestedLanguage")}
            value={t("markdown.codeExamples.nestedBody")}
          />

          <MdHeading depth={3}>
            {t("markdown.codeExamples.plainHeading")}
          </MdHeading>
          <MdParagraph>{t("markdown.codeExamples.plainCaption")}</MdParagraph>
          <MdCodeBlock value={t("markdown.codeExamples.plainBody")} />

          <MdHeading depth={2}>{t("markdown.h2Image")}</MdHeading>
          <MdImage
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

          <MdHeading depth={2}>{t("markdown.tables.heading")}</MdHeading>
          <MdParagraph>{t("markdown.tables.intro")}</MdParagraph>

          <MdHeading depth={3}>{t("markdown.tables.compactHeading")}</MdHeading>
          <MdTable
            columns={[
              t("markdown.tables.compactBlock"),
              t("markdown.tables.compactSupport"),
            ]}
            rows={[
              [
                t("markdown.tables.compactRow1Block"),
                t("markdown.tables.compactRow1Support"),
              ],
              [
                t("markdown.tables.compactRow2Block"),
                t("markdown.tables.compactRow2Support"),
              ],
            ]}
            caption={t("markdown.tables.compactCaption")}
          />

          <MdHeading depth={3}>{t("markdown.tables.wideHeading")}</MdHeading>
          <MdTable
            columns={[
              { title: t("markdown.tables.wideKey") },
              { title: t("markdown.tables.wideTitle") },
              { title: t("markdown.tables.wideStatus") },
              { title: t("markdown.tables.wideAssignee") },
              {
                title: t("markdown.tables.widePriority"),
                align: "trailing",
                numeric: true,
              },
              {
                title: t("markdown.tables.wideEstimate"),
                align: "trailing",
                numeric: true,
              },
              { title: t("markdown.tables.wideSprint") },
              { title: t("markdown.tables.wideLabels") },
              { title: t("markdown.tables.wideUpdated"), align: "trailing" },
            ]}
            rows={[
              [
                t("markdown.tables.wideR1Key"),
                t("markdown.tables.wideR1Title"),
                t("markdown.tables.wideR1Status"),
                t("markdown.tables.wideR1Assignee"),
                t("markdown.tables.wideR1Priority"),
                t("markdown.tables.wideR1Estimate"),
                t("markdown.tables.wideR1Sprint"),
                t("markdown.tables.wideR1Labels"),
                t("markdown.tables.wideR1Updated"),
              ],
              [
                t("markdown.tables.wideR2Key"),
                t("markdown.tables.wideR2Title"),
                t("markdown.tables.wideR2Status"),
                t("markdown.tables.wideR2Assignee"),
                t("markdown.tables.wideR2Priority"),
                t("markdown.tables.wideR2Estimate"),
                t("markdown.tables.wideR2Sprint"),
                t("markdown.tables.wideR2Labels"),
                t("markdown.tables.wideR2Updated"),
              ],
              [
                t("markdown.tables.wideR3Key"),
                t("markdown.tables.wideR3Title"),
                t("markdown.tables.wideR3Status"),
                t("markdown.tables.wideR3Assignee"),
                t("markdown.tables.wideR3Priority"),
                t("markdown.tables.wideR3Estimate"),
                t("markdown.tables.wideR3Sprint"),
                t("markdown.tables.wideR3Labels"),
                t("markdown.tables.wideR3Updated"),
              ],
              [
                t("markdown.tables.wideR4Key"),
                t("markdown.tables.wideR4Title"),
                t("markdown.tables.wideR4Status"),
                t("markdown.tables.wideR4Assignee"),
                t("markdown.tables.wideR4Priority"),
                t("markdown.tables.wideR4Estimate"),
                t("markdown.tables.wideR4Sprint"),
                t("markdown.tables.wideR4Labels"),
                t("markdown.tables.wideR4Updated"),
              ],
            ]}
            caption={t("markdown.tables.wideCaption")}
          />

          <MdHeading depth={3}>{t("markdown.tables.tallHeading")}</MdHeading>
          <MdTable
            columns={[
              { title: t("markdown.tables.tallVersion"), numeric: true },
              { title: t("markdown.tables.tallDate") },
              { title: t("markdown.tables.tallAuthor") },
              { title: t("markdown.tables.tallChange") },
            ]}
            rows={tallRowIds.map((id) => tallRow(t, id))}
            caption={t("markdown.tables.tallCaption")}
          />

          <MdHeading depth={3}>{t("markdown.tables.singleHeading")}</MdHeading>
          <MdTable
            columns={[t("markdown.tables.singleNote")]}
            rows={[
              [t("markdown.tables.singleR1")],
              [t("markdown.tables.singleR2")],
              [t("markdown.tables.singleR3")],
            ]}
            caption={t("markdown.tables.singleCaption")}
          />

          <MdHeading depth={3}>{t("markdown.tables.proseHeading")}</MdHeading>
          <MdTable
            columns={[
              { title: t("markdown.tables.proseLeading"), align: "leading" },
              { title: t("markdown.tables.proseCenter"), align: "center" },
              { title: t("markdown.tables.proseTrailing"), align: "trailing" },
            ]}
            rows={[
              [
                t("markdown.tables.proseLongA"),
                t("markdown.tables.proseLongB"),
                t("markdown.tables.proseLongC"),
              ],
              [
                t("markdown.tables.proseLongD"),
                t("markdown.tables.proseLongE"),
                t("markdown.tables.proseLongF"),
              ],
            ]}
            caption={t("markdown.tables.proseCaption")}
          />

          <MdHeading depth={3}>
            {t("markdown.tables.singleProseHeading")}
          </MdHeading>
          <MdTable
            columns={[t("markdown.tables.singleProseNote")]}
            rows={[
              [t("markdown.tables.singleProseR1")],
              [t("markdown.tables.singleProseR2")],
              [t("markdown.tables.singleProseR3")],
            ]}
            caption={t("markdown.tables.singleProseCaption")}
          />
        </MdDocument>
      </Host>
    </>
  );
}

const tallRowIds = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "19",
  "20",
] as const;

function tallRow(
  t: (key: TxKey) => string,
  id: (typeof tallRowIds)[number],
) {
  return [
    t(`markdown.tables.tallR${id}Version`),
    t(`markdown.tables.tallR${id}Date`),
    t(`markdown.tables.tallR${id}Author`),
    t(`markdown.tables.tallR${id}Change`),
  ];
}
