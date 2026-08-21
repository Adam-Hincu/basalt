import { fontStyle, type TextStyleName } from "@/constants/tokens";
import type { HeadingDepth } from "../ast";
import { Text } from "@expo/ui/swift-ui";
import { textSelection } from "@expo/ui/swift-ui/modifiers";

const headingStyle: Record<
  HeadingDepth,
  { textStyle: TextStyleName; weight: "bold" | "semibold" | "medium" }
> = {
  1: { textStyle: "largeTitle", weight: "bold" },
  2: { textStyle: "title", weight: "bold" },
  3: { textStyle: "title2", weight: "semibold" },
  4: { textStyle: "title3", weight: "semibold" },
  5: { textStyle: "headline", weight: "semibold" },
  6: { textStyle: "subheadline", weight: "medium" },
};

export function MdHeading({
  depth,
  children,
}: {
  depth: HeadingDepth;
  children: string;
}) {
  const { textStyle, weight } = headingStyle[depth];

  return (
    <Text
      markdownEnabled
      modifiers={[fontStyle(textStyle, { weight }), textSelection(true)]}
    >
      {children}
    </Text>
  );
}
