import {
    ContentUnavailableView,
    Group,
    type ContentUnavailableViewProps,
    type CommonViewModifierProps,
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
} & CommonViewModifierProps;

export function EmptyState({ children, modifiers }: EmptyStateProps) {
  return <Group modifiers={modifiers}>{children}</Group>;
}
