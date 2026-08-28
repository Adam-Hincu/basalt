import { formRow } from "@/constants/tokens";
import { HStack } from "@expo/ui/swift-ui";
import { onTapGesture } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps, ReactNode } from "react";

type HStackProps = ComponentProps<typeof HStack>;

type FormRowProps = {
  onPress?: () => void;
  children: ReactNode;
  spacing?: HStackProps["spacing"];
  alignment?: HStackProps["alignment"];
  modifiers?: HStackProps["modifiers"];
};

/** Form/List row that fills the cell and uses the full row as the tap target. */
export function FormRow({
  onPress,
  children,
  spacing,
  alignment,
  modifiers,
}: FormRowProps) {
  return (
    <HStack
      spacing={spacing}
      alignment={alignment}
      modifiers={[
        ...formRow,
        ...(onPress ? [onTapGesture(onPress)] : []),
        ...(modifiers ?? []),
      ]}
    >
      {children}
    </HStack>
  );
}
