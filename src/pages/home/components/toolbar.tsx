import { useTranslation } from "@/i18n";
import { Stack } from "expo-router";

export type HomeToolbarProps = {
  onOpenTrash: () => void;
  onOpenImport: () => void;
  onOpenSettings: () => void;
};

export function HomeToolbar({
  onOpenTrash,
  onOpenImport,
  onOpenSettings,
}: HomeToolbarProps) {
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
          icon="square.and.arrow.down"
          accessibilityLabel={t("import.title")}
          onPress={onOpenImport}
        />
        <Stack.Toolbar.Button
          icon="gearshape"
          accessibilityLabel={t("settings.title")}
          onPress={onOpenSettings}
        />
      </Stack.Toolbar>
    </>
  );
}
