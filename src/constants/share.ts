/** Public marketing URL included in shared notes. */
export const SHARE_APP_LINK = "https://basalt.app";

export type ShareNoteCopy = {
  header: string;
  footer: string;
};

/** Wraps generated note markdown with branded header and footer for the share sheet. */
export function formatShareNoteMessage(
  title: string,
  markdown: string,
  copy: ShareNoteCopy,
): string {
  const content = [`# ${title}`, markdown.trim()].join("\n\n");

  return [
    [copy.header, SHARE_APP_LINK].join("\n\n"),
    "--",
    content,
    "--",
    [copy.footer, SHARE_APP_LINK].join("\n\n"),
  ].join("\n\n");
}
