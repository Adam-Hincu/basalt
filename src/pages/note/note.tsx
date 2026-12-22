import { flexLeading, pad } from "@/constants/tokens";
import type { LibraryItem } from "@/library";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import { Divider } from "@expo/ui/swift-ui";

import { ItemPage } from "./components/item-page";
import { NoteMarkdown } from "./components/note-markdown";

/** The note itself, above the tab bar. */
export function NotePage({ item }: { item: LibraryItem }) {
  const { aboveSafeArea } = useTabBarInset();

  return (
    <ItemPage item={item} bottomInset={aboveSafeArea}>
      <Divider modifiers={[flexLeading, pad.y("lg")]} />
      <NoteMarkdown noteId={item.id} />
    </ItemPage>
  );
}
