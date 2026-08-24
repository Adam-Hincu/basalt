import { hostStyle } from "@/constants/tokens";
import { ContentUnavailableView, Host } from "@expo/ui/swift-ui";
import {
  containerRelativeFrame,
  frame,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";

export type EmptyStateProps = {
  title: string;
  description: string;
  systemImage: NonNullable<
    ComponentProps<typeof ContentUnavailableView>["systemImage"]
  >;
  /** When true, omits the screen Host — for use inside a scroll view with pull-to-refresh. */
  embedded?: boolean;
};

/** Native iOS empty state via SwiftUI `ContentUnavailableView`. */
export function EmptyState({
  title,
  description,
  systemImage,
  embedded = false,
}: EmptyStateProps) {
  const view = (
    <ContentUnavailableView
      title={title}
      description={description}
      systemImage={systemImage}
      modifiers={
        embedded
          ? [
              frame({ maxWidth: Infinity }),
              containerRelativeFrame({
                axes: "vertical",
                count: 1,
                span: 1,
                alignment: "center",
              }),
            ]
          : undefined
      }
    />
  );

  if (embedded) {
    return view;
  }

  return (
    <Host style={hostStyle.screen} useViewportSizeMeasurement>
      {view}
    </Host>
  );
}
