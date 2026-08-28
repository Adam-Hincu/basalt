import { presentationFill } from "@/constants/tokens";
import {
  Group,
  BottomSheet as NativeBottomSheet,
  type BottomSheetProps,
} from "@expo/ui/swift-ui";
import { presentationDragIndicator } from "@expo/ui/swift-ui/modifiers";

export type { BottomSheetProps };

export function BottomSheet({ children, ...props }: BottomSheetProps) {
  return (
    <NativeBottomSheet {...props}>
      <Group
        modifiers={[presentationDragIndicator("hidden"), presentationFill]}
      >
        {children}
      </Group>
    </NativeBottomSheet>
  );
}
