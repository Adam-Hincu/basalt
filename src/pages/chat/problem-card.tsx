import { PillButton } from "@/components/ui/pill-button";
import { StatusCard, type StatusCardProps } from "@/components/ui/status-card";
import { useTranslation } from "@/i18n";

import type { ChatProblem } from "./chat-problem";

const icons = {
  stopped: "stop.circle",
  failed: "exclamationmark.triangle",
  cut: "exclamationmark.triangle",
  offline: "wifi.slash",
  busy: "clock",
  limit: "clock",
  length: "text.append",
} as const satisfies Record<ChatProblem, StatusCardProps["icon"]>;

/** Under an answer that stopped or failed. Only the newest can be tried again. */
export function ProblemCard({
  problem,
  onResolve,
}: {
  problem: ChatProblem;
  onResolve?: () => void;
}) {
  const { t } = useTranslation();

  return (
    <StatusCard quiet icon={icons[problem]} title={t(`chat.problem.${problem}`)}>
      {onResolve ? (
        <PillButton
          label={
            problem === "length" ? t("actions.continue") : t("actions.tryAgain")
          }
          onPress={onResolve}
        />
      ) : null}
    </StatusCard>
  );
}
