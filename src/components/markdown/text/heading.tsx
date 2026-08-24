import type { HeadingDepth } from "../ast";
import { mdHeading } from "../shared";
import { Text } from "@expo/ui/swift-ui";

export function MdHeading({
  depth,
  children,
}: {
  depth: HeadingDepth;
  children: string;
}) {
  return (
    <Text markdownEnabled modifiers={[...mdHeading(depth)]}>
      {children}
    </Text>
  );
}
