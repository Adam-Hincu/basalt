import { useTranslation } from "@/i18n";
import { ListStack } from "@/navigation/list-stack";

export default function PlaygroundAskLayout() {
  const { t } = useTranslation();
  return <ListStack title={t("devTools.playground.ask")} largeTitle={false} />;
}
