import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useTranslation } from "@/i18n";
import { NotesListView } from "@/pages/shared/notes-list";
import placeholderItems from "@/pages/shared/trash-place-holder-item-data.json";
import { Group } from "@expo/ui/swift-ui";
import {
  presentationDetents,
  presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

/** Shared trash list — used inside the trash sheet. */
export function TrashPage() {
  const { t } = useTranslation();

  return (
    <NotesListView
      items={placeholderItems}
      empty={{
        title: t("trash.empty.title"),
        description: t("trash.empty.description"),
        systemImage: "trash",
      }}
    />
  );
}

type TrashSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
  anchor?: ReactNode;
};

/** Full-height sheet presentation of `TrashPage`. */
export function TrashSheet({
  isPresented,
  onIsPresentedChange,
  anchor,
}: TrashSheetProps) {
  const { t } = useTranslation();

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={onIsPresentedChange}
      anchor={anchor}
      title={t("trash.title")}
    >
      <Group
        modifiers={[
          presentationDetents(["large"], { selection: "large" }),
          presentationDragIndicator("visible"),
        ]}
      >
        <TrashPage />
      </Group>
    </BottomSheet>
  );
}
