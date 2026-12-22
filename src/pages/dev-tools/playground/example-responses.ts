import fullPreview from "@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/meta.json";

const text = `Here is every **text style** at once.

# Heading 1
## Heading 2
### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6

A paragraph with **bold**, *italic*, ***both***, ~~strikethrough~~, \`inline code\`, and a [link](https://expo.dev).

==Highlighted text== stands out, and ||a spoiler|| shows when you tap it.

A line that ends here,\\
and one that starts after a hard break.

> A quote can hold **bold text** and more than one paragraph.
>
> > Quotes also nest.

---

Escaped characters stay as typed: \\*not italic\\*, \\# not a heading. Raw HTML shows as its source: <kbd>Esc</kbd>.`;

const lists = `Three kinds of lists, and how they nest.

- Record a meeting
- Turn it into a draft
  - Trim the silence
    - Keep the pauses that matter
- Read the note

1. Open the sidebar
2. Tap **Record**
   1. Speak
   2. Pause when you need to
3. Stop

- [x] Prototype review
- [ ] Follow up with the team
  - [x] Book a room
  - [ ] Send the agenda

10. A list can start at ten
11. And go on`;

const code = `Use \`useSideDrawer()\` to open the drawer from any screen:

\`\`\`tsx
export function MenuButton() {
  const { open } = useSideDrawer();
  return <Button label="Menu" systemImage="line.3.horizontal" onPress={open} />;
}
\`\`\`

A long line scrolls sideways instead of wrapping:

\`\`\`bash
curl --request POST "https://example.com/v1/recordings/transcribe?language=en&speakers=2" --header "Accept: application/json"
\`\`\`

\`\`\`json
{ "title": "Morning recording", "duration": 184, "pinned": false }
\`\`\`

\`\`\`
No language on this one.
\`\`\``;

const table = `Tables size their columns to the content, and scroll when they are wide.

| Format | Size per hour | Lossless |
| :----- | ------------: | :------: |
| WAV    |        635 MB |   Yes    |
| ALAC   |        330 MB |   Yes    |
| **AAC**|     \`58 MB\` |    No    |

| Day | Recorded | Transcribed | Reviewed | Shared | Archived |
| --- | --- | --- | --- | --- | --- |
| Monday | 4 recordings | 4 | 3 | 2 | 0 |
| Tuesday | 2 recordings | 2 | 2 | 1 | 1 |`;

/**
 * Canned answers for the playground. Together they use everything the Markdown
 * parser supports. The keys name their labels in `devTools.playground.examples`.
 */
export const EXAMPLE_RESPONSES = [
  { key: "text", source: text },
  { key: "lists", source: lists },
  { key: "code", source: code },
  { key: "table", source: table },
  { key: "everything", source: fullPreview.placeholderMetroJsonLoader.trim() },
] as const;

export type ExampleKey = (typeof EXAMPLE_RESPONSES)[number]["key"];
