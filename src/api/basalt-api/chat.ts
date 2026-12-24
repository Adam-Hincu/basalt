import { fetch } from "expo/fetch";

import { runChat, type ChatInput, type ChatReply } from "./chat-stream";
import type { BasaltResult } from "./types";

/**
 * Ask about a note. `onText` gets the whole answer so far each time more of it arrives.
 * Uses Expo's fetch because React Native's cannot stream a response.
 */
export function chat(input: ChatInput): Promise<BasaltResult<ChatReply>> {
  return runChat(input, fetch);
}
