import {
  SignInSheet,
  useSignInGate,
  useSignInText,
} from "@/components/sign-in";
import { flexLeading, pad } from "@/constants/tokens";
import { generateAgain } from "@/generation";
import type { LibraryItem } from "@/library";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import { Divider } from "@expo/ui/swift-ui";

import { ItemPage } from "./components/item-page";
import { NoteMarkdown } from "./components/note-markdown";

/** The note itself, above the tab bar. */
export function NotePage({ item }: { item: LibraryItem }) {
  const { aboveSafeArea } = useTabBarInset();
  const gate = useSignInGate();
  const signInText = useSignInText("generate");

  return (
    <>
    <ItemPage item={item} bottomInset={aboveSafeArea}>
      <Divider modifiers={[flexLeading, pad.y("lg")]} />
      <NoteMarkdown noteId={item.id} onGenerateAgain={() => gate.run(() => generateAgain(item.id))} />
    </ItemPage>
    <SignInSheet {...gate.sheet} {...signInText} />
    </>
  );
}
