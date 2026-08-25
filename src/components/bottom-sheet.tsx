import { color } from "@/constants/tokens";
import {
  BottomSheet as NativeBottomSheet,
  Group,
} from "@expo/ui/swift-ui";
import { presentationBackground } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps, ReactNode } from "react";

type NativeBottomSheetProps = ComponentProps<typeof NativeBottomSheet>;

export type BottomSheetProps = Omit<NativeBottomSheetProps, "children"> & {
  /** Presentation modifiers applied on the sheet Group. */
  modifiers?: ComponentProps<typeof Group>["modifiers"];
  children: ReactNode;
};

/**
 * Native bottom sheet with a solid system background — opts out of Liquid Glass.
 * Pass presentation modifiers (detents, drag indicator, dismiss behavior) via `modifiers`.
 */
export function BottomSheet({
  children,
  modifiers = [],
  ...props
}: BottomSheetProps) {
  return (
    <NativeBottomSheet {...props}>
      <Group
        modifiers={[
          presentationBackground(color.background as string),
          ...modifiers,
        ]}
      >
        {children}
      </Group>
    </NativeBottomSheet>
  );
}
