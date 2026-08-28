import {
  BottomSheet as NativeBottomSheet,
  type BottomSheetProps,
} from "@expo/ui/swift-ui";

export type { BottomSheetProps };

export function BottomSheet(props: BottomSheetProps) {
  return <NativeBottomSheet {...props} />;
}
