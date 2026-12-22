import NativeWindow from "./src/NativeWindowModule";

export const getDisplayCornerRadius = () =>
  NativeWindow.getDisplayCornerRadius();

/** Closes the keyboard, whichever field has it. */
export const dismissKeyboard = () => void NativeWindow.dismissKeyboard();
