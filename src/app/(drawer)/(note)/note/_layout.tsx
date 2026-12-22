import { useTranslation } from "@/i18n";
import { InlineStack } from "@/navigation/inline-stack";

export default function NoteLayout() {
  const { t } = useTranslation();
  return <InlineStack title={t("note.title")} />;
}
