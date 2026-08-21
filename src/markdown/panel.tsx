import { Section } from "@expo/ui/swift-ui";
import type { ReactNode } from "react";

/**
 * Inset grouped section chrome — same native rounding and material as Form/List
 * sections on the home screen. Use for block-level markdown wrappers (code, media,
 * tables) instead of manual `fill()`.
 */
export function MdPanel({
  children,
  footer,
  header,
}: {
  children: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
}) {
  return (
    <Section footer={footer} header={header}>
      {children}
    </Section>
  );
}
