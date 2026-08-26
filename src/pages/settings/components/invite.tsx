import { useTranslation } from "@/i18n";
import { SettingsRow } from "./row";

/** Invite a friend row. No-op. */
export function InviteRow() {
  const { t } = useTranslation();

  return (
    <SettingsRow
      title={t("settings.invite")}
      systemImage="person.badge.plus"
      branded
      onPress={() => {}}
    />
  );
}
