import { color, hostStyle } from "@/constants/tokens";
import { Markdown } from "@/components/markdown";
import { useTranslation, type TxKey } from "@/i18n";
import { Host } from "@expo/ui/swift-ui";
import { Stack } from "expo-router";
import { useMemo } from "react";

export default function MarkdownPreview() {
  const { t } = useTranslation();
  const source = useMemo(() => previewSource(t), [t]);

  return (
    <>
      <Stack.Screen
        options={{
          title: t("markdown.title"),
          headerLargeTitle: true,
        }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <Markdown source={source} />
      </Host>
    </>
  );
}

function previewSource(t: (key: TxKey) => string): string {
  const fence = (language: string | undefined, body: string) =>
    language
      ? `\`\`\`${language}\n${body}\n\`\`\``
      : `\`\`\`\n${body}\n\`\`\``;

  return [
    `# ${t("markdown.h1")}`,
    "",
    t("markdown.lede"),
    "",
    `## ${t("markdown.h2Type")}`,
    `### ${t("markdown.h3")}`,
    `#### ${t("markdown.h4")}`,
    `##### ${t("markdown.h5")}`,
    `###### ${t("markdown.h6")}`,
    "",
    `## ${t("markdown.h2Quote")}`,
    `> ${t("markdown.quote")}`,
    `>`,
    `> > ${t("markdown.quoteNested")}`,
    "",
    `## ${t("markdown.h2Wrap")}`,
    t("markdown.wrapIntro"),
    "",
    `### ${t("markdown.wrapParagraph")}`,
    t("markdown.wrapLong"),
    "",
    `### ${t("markdown.wrapQuote")}`,
    `> ${t("markdown.wrapLong")}`,
    `>`,
    `> > ${t("markdown.wrapLong")}`,
    "",
    `### ${t("markdown.wrapList")}`,
    `- ${t("markdown.wrapLong")}`,
    `- ${t("markdown.wrapLong")}`,
    `  - ${t("markdown.wrapLong")}`,
    "",
    `### ${t("markdown.wrapTask")}`,
    `- [ ] ${t("markdown.wrapLong")}`,
    "",
    `### ${t("markdown.wrapFootnote")}`,
    `${t("markdown.wrapLong")} [^wrap]`,
    "",
    `## ${t("markdown.h2Lists")}`,
    t("markdown.listIntro"),
    "",
    `- ${t("markdown.ul1")}`,
    `- ${t("markdown.ul2")}`,
    `  - ${t("markdown.ul2a")}`,
    `  - ${t("markdown.ul2b")}`,
    `- ${t("markdown.ul3")}`,
    "",
    `1. ${t("markdown.ol1")}`,
    `2. ${t("markdown.ol2")}`,
    `3. ${t("markdown.ol3")}`,
    "",
    `## ${t("markdown.h2Tasks")}`,
    `- [x] ${t("markdown.taskDone")}`,
    `- [ ] ${t("markdown.taskOpen")}`,
    `- [x] ${t("markdown.taskPartial")}`,
    "",
    `## ${t("markdown.h2Code")}`,
    t("markdown.codeIntro"),
    "",
    `### ${t("markdown.codeExamples.shortHeading")}`,
    t("markdown.codeExamples.shortCaption"),
    "",
    fence(
      t("markdown.codeExamples.shortLanguage"),
      t("markdown.codeExamples.shortBody"),
    ),
    "",
    `### ${t("markdown.codeExamples.mediumHeading")}`,
    t("markdown.codeExamples.mediumCaption"),
    "",
    fence(
      t("markdown.codeExamples.mediumLanguage"),
      t("markdown.codeExamples.mediumBody"),
    ),
    "",
    `### ${t("markdown.codeExamples.longHeading")}`,
    t("markdown.codeExamples.longCaption"),
    "",
    fence(
      t("markdown.codeExamples.longLanguage"),
      t("markdown.codeExamples.longBody"),
    ),
    "",
    `### ${t("markdown.codeExamples.nestedHeading")}`,
    t("markdown.codeExamples.nestedCaption"),
    "",
    fence(
      t("markdown.codeExamples.nestedLanguage"),
      t("markdown.codeExamples.nestedBody"),
    ),
    "",
    `### ${t("markdown.codeExamples.plainHeading")}`,
    t("markdown.codeExamples.plainCaption"),
    "",
    fence(undefined, t("markdown.codeExamples.plainBody")),
    "",
    `## ${t("markdown.h2Image")}`,
    `![${t("markdown.imageAlt")}](basalt://image "${t("markdown.imageCaption")}")`,
    "",
    `## ${t("markdown.h2Break")}`,
    "",
    "---",
    "",
    t("markdown.afterRule"),
    "",
    `## ${t("markdown.h2Footnotes")}`,
    `${t("markdown.footnoteBody")} [^1] [^2]`,
    "",
    `## ${t("markdown.tables.heading")}`,
    t("markdown.tables.intro"),
    "",
    `### ${t("markdown.tables.compactHeading")}`,
    mdTable(
      [t("markdown.tables.compactBlock"), t("markdown.tables.compactSupport")],
      [
        [
          t("markdown.tables.compactRow1Block"),
          t("markdown.tables.compactRow1Support"),
        ],
        [
          t("markdown.tables.compactRow2Block"),
          t("markdown.tables.compactRow2Support"),
        ],
      ],
    ),
    "",
    `*${t("markdown.tables.compactCaption")}*`,
    "",
    `### ${t("markdown.tables.wideHeading")}`,
    mdTable(
      [
        t("markdown.tables.wideKey"),
        t("markdown.tables.wideTitle"),
        t("markdown.tables.wideStatus"),
        t("markdown.tables.wideAssignee"),
        t("markdown.tables.widePriority"),
        t("markdown.tables.wideEstimate"),
        t("markdown.tables.wideSprint"),
        t("markdown.tables.wideLabels"),
        t("markdown.tables.wideUpdated"),
      ],
      wideRowIds.map((row) =>
        wideColumns.map((col) => t(`markdown.tables.wideR${row}${col}`)),
      ),
      [
        null,
        null,
        null,
        null,
        "trailing",
        "trailing",
        null,
        null,
        "trailing",
      ],
    ),
    "",
    `*${t("markdown.tables.wideCaption")}*`,
    "",
    `### ${t("markdown.tables.tallHeading")}`,
    mdTable(
      [
        t("markdown.tables.tallVersion"),
        t("markdown.tables.tallDate"),
        t("markdown.tables.tallAuthor"),
        t("markdown.tables.tallChange"),
      ],
      tallRowIds.map((id) => [
        t(`markdown.tables.tallR${id}Version`),
        t(`markdown.tables.tallR${id}Date`),
        t(`markdown.tables.tallR${id}Author`),
        t(`markdown.tables.tallR${id}Change`),
      ]),
      ["trailing", null, null, null],
    ),
    "",
    `*${t("markdown.tables.tallCaption")}*`,
    "",
    `### ${t("markdown.tables.singleHeading")}`,
    mdTable(
      [t("markdown.tables.singleNote")],
      [
        [t("markdown.tables.singleR1")],
        [t("markdown.tables.singleR2")],
        [t("markdown.tables.singleR3")],
      ],
    ),
    "",
    `*${t("markdown.tables.singleCaption")}*`,
    "",
    `### ${t("markdown.tables.proseHeading")}`,
    mdTable(
      [
        t("markdown.tables.proseLeading"),
        t("markdown.tables.proseCenter"),
        t("markdown.tables.proseTrailing"),
      ],
      [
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
      ],
      ["leading", "center", "trailing"],
    ),
    "",
    `*${t("markdown.tables.proseCaption")}*`,
    "",
    `### ${t("markdown.tables.singleProseHeading")}`,
    mdTable(
      [t("markdown.tables.singleProseNote")],
      [
        [t("markdown.tables.singleProseR1")],
        [t("markdown.tables.singleProseR2")],
        [t("markdown.tables.singleProseR3")],
      ],
    ),
    "",
    `*${t("markdown.tables.singleProseCaption")}*`,
    "",
    `[^wrap]: ${t("markdown.wrapLong")}`,
    `[^1]: ${t("markdown.footnote1")}`,
    `[^2]: ${t("markdown.footnote2")}`,
  ].join("\n");
}

const wideRowIds = [1, 2, 3, 4] as const;
const wideColumns = [
  "Key",
  "Title",
  "Status",
  "Assignee",
  "Priority",
  "Estimate",
  "Sprint",
  "Labels",
  "Updated",
] as const;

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

type ColumnAlign = "leading" | "center" | "trailing";

function mdTable(
  columns: readonly string[],
  rows: readonly (readonly string[])[],
  align: readonly (ColumnAlign | null)[] = [],
): string {
  const cell = (value: string) =>
    value.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const divider = (index: number) => {
    switch (align[index]) {
      case "leading":
        return ":---";
      case "center":
        return ":---:";
      case "trailing":
        return "---:";
      default:
        return "---";
    }
  };

  return [
    `| ${columns.map(cell).join(" | ")} |`,
    `| ${columns.map((_, index) => divider(index)).join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`),
  ].join("\n");
}
