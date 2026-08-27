import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { color, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Toolbar } from "@/pages/shared/toolbar";
import { Host } from "@expo/ui/swift-ui";

export function NotesPage() {
  const { t } = useTranslation();

  return (
    <>
      <Toolbar />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <ContentUnavailable
          systemImage="note.text"
          title={t("notes.empty.title")}
          description={t("notes.empty.description")}
        />
      </Host>
    </>
  );
}
