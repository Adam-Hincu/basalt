import { useTranslation } from "@/i18n";
import { useActiveItem } from "@/library";
import { InlineStack } from "@/navigation/inline-stack";

export default function ChatLayout() {
  const { t } = useTranslation();
  const active = useActiveItem();
  return <InlineStack title={active?.title ?? t("sidebar.title")} />;
}
