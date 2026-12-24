import {
  ContentUnavailableView,
  type ContentUnavailableViewProps,
} from "@expo/ui/swift-ui";

import { PillButton } from "./pill-button";

export type ContentUnavailableProps = {
  title: string;
  description?: string;
  systemImage: NonNullable<ContentUnavailableViewProps["systemImage"]>;
  /** A way out, as a button below the text. */
  action?: { label: string; onPress: () => void };
};

/** What a whole screen or list shows when there is nothing, or it did not load. */
export function ContentUnavailable({
  title,
  description,
  systemImage,
  action,
}: ContentUnavailableProps) {
  return (
    <ContentUnavailableView
      title={title}
      systemImage={systemImage}
      description={description}
      actions={
        action ? (
          <PillButton label={action.label} onPress={action.onPress} />
        ) : undefined
      }
    />
  );
}
