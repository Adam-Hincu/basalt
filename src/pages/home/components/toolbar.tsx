import { useTranslation } from "@/i18n";
import { Stack } from "expo-router";

export type HomeToolbarProps = {
  onTrashPress: () => void;
};

export function HomeToolbar({ onTrashPress }: HomeToolbarProps) {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="trash"
          accessibilityLabel={t("home.trash")}
          onPress={onTrashPress}
        />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="gearshape" />
      </Stack.Toolbar>
    </>
  );
}
