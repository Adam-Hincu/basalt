import type { MdList, MdListKind } from "./types";

export function resolveListKind(list: MdList): MdListKind {
  if (list.children.some((item) => item.checked != null)) {
    return "task";
  }

  return list.ordered ? "numbered" : "bullet";
}
