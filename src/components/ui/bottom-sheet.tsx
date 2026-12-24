import {
  presentationFill,
  presentationGroupedFill,
} from "@/constants/tokens";
import {
  Group,
  BottomSheet as NativeBottomSheet,
  type BottomSheetProps as NativeBottomSheetProps,
} from "@expo/ui/swift-ui";
import { presentationDragIndicator } from "@expo/ui/swift-ui/modifiers";

import { zoomTransition } from "../../../modules/zoom-transition";

export type BottomSheetProps = NativeBottomSheetProps & {
  /** Grow out of the view marked with this `zoomTransitionSource` scope. */
  zoomScope?: string;
  /** The gray canvas of a form, which white buttons stand out from. */
  grouped?: boolean;
};

export function BottomSheet({
  children,
  zoomScope,
  grouped = false,
  ...props
}: BottomSheetProps) {
  return (
    <NativeBottomSheet {...props}>
      <Group
        modifiers={[
          presentationDragIndicator("hidden"),
          grouped ? presentationGroupedFill : presentationFill,
          ...(zoomScope ? [zoomTransition(zoomScope)] : []),
        ]}
      >
        {children}
      </Group>
    </NativeBottomSheet>
  );
}
