import { useTranslation } from "@/i18n";
import { Stack } from "expo-router";

export type HomeToolbarProps = {
  onOpenTrash: () => void;
};

export function HomeToolbar({ onOpenTrash }: HomeToolbarProps) {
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
        <Stack.Toolbar.Button icon="gearshape" />
      </Stack.Toolbar>
    </>
  );
}
