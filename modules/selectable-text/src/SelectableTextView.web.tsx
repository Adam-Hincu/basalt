import type {
  NativeSelectableTextProps,
  SelectableTextProps,
} from "./SelectableText.types";

export function NativeSelectableText(_props: NativeSelectableTextProps) {
  throw new Error("SelectableText is not available on the web platform.");
}

function SelectableTextView(_props: SelectableTextProps) {
  throw new Error("SelectableText is not available on the web platform.");
}

export const SelectableText = Object.assign(SelectableTextView, {
  Native: NativeSelectableText,
});
