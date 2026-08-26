import { useTranslation } from "@/i18n";
import { Stack } from "expo-router";

export type HomeToolbarProps = {
  onOpenTrash: () => void;
  onOpenSettings: () => void;
};

export function HomeToolbar({ onOpenTrash, onOpenSettings }: HomeToolbarProps) {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="trash"
          accessibilityLabel={t("trash.title")}
          onPress={onOpenTrash}
        />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="gearshape"
          accessibilityLabel={t("settings.title")}
          onPress={onOpenSettings}
        />
      </Stack.Toolbar>
    </>
  );
}
