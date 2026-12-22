import { useTranslation } from "@/i18n";
import { InlineStack } from "@/navigation/inline-stack";

export default function RecordingLayout() {
  const { t } = useTranslation();
  return <InlineStack title={t("recording.title")} />;
}
