import { useTranslation } from "@/i18n";
import { ListStack } from "@/navigation/list-stack";

export default function DraftsLayout() {
  const { t } = useTranslation();
  return <ListStack title={t("drafts.title")} />;
}
