import { fontStyle } from "@/constants/tokens";
import { offset } from "@expo/ui/swift-ui/modifiers";

/** Body Dynamic Type — same metrics as list item copy. */
export const mdListRailFont = fontStyle("body");

/** Task checkbox — slightly larger than body, aligned to the first line. */
export const mdTaskRailFont = fontStyle("title2");

/** Task checkbox — slightly lower than default symbol offset. */
export const mdTaskRailSymbolOffset = offset({ y: 1 });
