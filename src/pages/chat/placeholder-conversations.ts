import type { Exchange } from "./conversation";

/** By note id. */
export const PLACEHOLDER_CONVERSATIONS: Record<string, readonly Exchange[]> = {
  "6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441": [
    {
      id: "0",
      prompt: "What did we decide about the prototype?",
      response: `You agreed on three changes before the next review:

1. **Keep the first line short**, so previews in the sidebar stay readable.
2. **Open a note on its chat**, with the note one tap away.
3. **Leave recordings simple**: the player, and a button that generates the notes.

Nobody objected, but the wording of the button is still open.`,
      state: { step: "done" },
    },
  ],
};
