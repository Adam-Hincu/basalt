import { brandTint, buttonBorder, glassButton } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import type { LibraryItem } from "@/library";
import { ItemPage } from "@/pages/note/components/item-page";
import { Button, Label } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  controlSize,
  frame,
} from "@expo/ui/swift-ui/modifiers";

/** A recording without notes yet: only the player, and a way to generate them. */
export function RecordingPage({ item }: { item: LibraryItem }) {
  const { t } = useTranslation();

  return (
    <ItemPage item={item}>
      {/* Does nothing until generating notes is connected. */}
      <Button
        onPress={() => {}}
        modifiers={[
          glassButton,
          controlSize("large"),
          brandTint,
          buttonBorder.automatic,
          accessibilityLabel(t("note.generateNotes")),
        ]}
      >
        <Label
          title={t("note.generateNotes")}
          systemImage="brain"
          modifiers={[frame({ maxWidth: Infinity, alignment: "center" })]}
        />
      </Button>
    </ItemPage>
  );
}
