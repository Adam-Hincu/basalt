import { MdListFrame, MdNumberMarker, MdRail } from "../shared";
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";

export function MdNumberedList({
  start = 1,
  children,
}: {
  start?: number;
  children: ReactNode;
}) {
  return (
    <MdListFrame>
      {Children.map(children, (child, offset) => {
        if (!isValidElement(child)) {
          return child;
        }

        const item = child as ReactElement<{ index?: number }>;
        return item.props.index != null
          ? item
          : cloneElement(item, { index: start + offset });
      })}
    </MdListFrame>
  );
}

export function MdNumberedItem({
  index = 1,
  children,
}: {
  index?: number;
  children: ReactNode;
}) {
  return (
    <MdRail rail={<MdNumberMarker index={index} />}>{children}</MdRail>
  );
}
