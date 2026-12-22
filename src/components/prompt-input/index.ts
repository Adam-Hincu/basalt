/**
 * Liquid Glass prompt input, used by the chat about a note.
 *
 * To use it, render `<PromptInput onSend={...} />` at the bottom of a
 * full-screen Expo UI `Host`, for example in a bottom-aligned `ZStack` over the
 * content. SwiftUI then keeps it above the keyboard by itself.
 */
export { PromptInput, type PromptInputProps } from "./prompt-input";
