import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { color, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Toolbar } from "@/pages/shared/toolbar";
import { Host } from "@expo/ui/swift-ui";

export function DraftsPage() {
  const { t } = useTranslation();

  return (
    <>
      <Toolbar />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <ContentUnavailable
          systemImage="square.and.pencil"
          title={t("drafts.empty.title")}
          description={t("drafts.empty.description")}
        />
      </Host>
    </>
  );
}
