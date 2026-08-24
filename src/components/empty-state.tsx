import { hostStyle } from "@/constants/tokens";
import { ContentUnavailableView, Host } from "@expo/ui/swift-ui";
import type { ComponentProps } from "react";

export type EmptyStateProps = {
  title: string;
  description: string;
  systemImage: NonNullable<
    ComponentProps<typeof ContentUnavailableView>["systemImage"]
  >;
};

/** Native iOS empty state via SwiftUI `ContentUnavailableView`. */
export function EmptyState({ title, description, systemImage }: EmptyStateProps) {
  return (
    <Host style={hostStyle.screen} useViewportSizeMeasurement>
      <ContentUnavailableView
        title={title}
        description={description}
        systemImage={systemImage}
      />
    </Host>
  );
}
