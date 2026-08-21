import { MdBulletMarker, MdListFrame, MdRail } from "../shared";
import type { ReactNode } from "react";

export function MdBulletList({ children }: { children: ReactNode }) {
  return <MdListFrame>{children}</MdListFrame>;
}

export function MdBulletItem({ children }: { children: ReactNode }) {
  return (
    <MdRail alignment="top" rail={<MdBulletMarker />}>
      {children}
    </MdRail>
  );
}
