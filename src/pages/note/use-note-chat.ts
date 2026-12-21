import placeholder from "@/pages/shared/placeholder-data/chat.json";
import { useCallback, useEffect, useRef, useState } from "react";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

const PLACEHOLDER_ANSWER_MS = 1200;

const conversations = placeholder.conversations as Record<
  string,
  ChatMessage[]
>;

/** The note's single conversation. Placeholder answers until chat is connected. */
export function useNoteChat(noteId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    () => conversations[noteId] ?? [],
  );
  const [answering, setAnswering] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const append = useCallback((role: ChatMessage["role"], text: string) => {
    setMessages((current) => [
      ...current,
      { id: String(current.length + 1), role, text },
    ]);
  }, []);

  const send = useCallback(
    (text: string) => {
      append("user", text);
      setAnswering(true);
      timer.current = setTimeout(() => {
        append("assistant", placeholder.answer);
        setAnswering(false);
      }, PLACEHOLDER_ANSWER_MS);
    },
    [append],
  );

  return { messages, answering, send };
}
