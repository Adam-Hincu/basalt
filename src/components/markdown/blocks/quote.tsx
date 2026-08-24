import { MdRail, mdQuoteRail } from "../shared";
import { Rectangle } from "@expo/ui/swift-ui";
import type { ReactNode } from "react";

export function MdQuote({ children }: { children: ReactNode }) {
  return (
    <MdRail
      alignment="top"
      gap="md"
      bodyPadY="sm"
      rail={<Rectangle modifiers={[...mdQuoteRail]} />}
    >
      {children}
    </MdRail>
  );
}
