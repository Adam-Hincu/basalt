import {
    ContentUnavailableView,
    Group,
    type ContentUnavailableViewProps,
} from "@expo/ui/swift-ui";
import type { ReactNode } from "react";

export type ContentUnavailableProps = {
  title: string;
  description?: string;
  systemImage: NonNullable<ContentUnavailableViewProps["systemImage"]>;
};

export function ContentUnavailable({
  title,
  description,
  systemImage,
}: ContentUnavailableProps) {
  return (
    <ContentUnavailableView
      title={title}
      systemImage={systemImage}
      description={description}
    />
  );
}

type EmptyStateProps = {
  children: ReactNode;
};

export function EmptyState({ children }: EmptyStateProps) {
  return <Group>{children}</Group>;
}
