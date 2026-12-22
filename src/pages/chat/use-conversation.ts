import { useCallback, useState } from "react";

import { PLACEHOLDER_ANSWERS } from "./placeholder-answers";
import { PLACEHOLDER_CONVERSATIONS } from "./placeholder-conversations";

export type Exchange = { id: string; prompt: string; response: string };

/** Kept until the app quits, so a chat is still there after opening another. */
const conversations = new Map<string, readonly Exchange[]>(
  Object.entries(PLACEHOLDER_CONVERSATIONS),
);

/** A note's one conversation. Canned answers until chat is connected. */
export function useConversation(noteId: string) {
  const [exchanges, setExchanges] = useState(
    () => conversations.get(noteId) ?? [],
  );

  const send = useCallback(
    (prompt: string) => {
      const all = conversations.get(noteId) ?? [];
      const response =
        PLACEHOLDER_ANSWERS[all.length % PLACEHOLDER_ANSWERS.length];
      const next = [...all, { id: String(all.length), prompt, response }];
      conversations.set(noteId, next);
      setExchanges(next);
    },
    [noteId],
  );

  return { exchanges, send };
}
