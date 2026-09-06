import { requireNativeView } from "expo";

import type {
  NativeSelectableTextProps,
  SelectableTextProps,
} from "./SelectableText.types";
import { resolveNativeSelectableTextProps } from "./resolve";

export const NativeSelectableText = requireNativeView<NativeSelectableTextProps>(
  "SelectableText",
  "SelectableTextView",
);

function SelectableTextView(props: SelectableTextProps) {
  const native = resolveNativeSelectableTextProps(props);
  if (native == null) return null;
  return <NativeSelectableText {...native} />;
}

export const SelectableText = Object.assign(SelectableTextView, {
  Native: NativeSelectableText,
});
