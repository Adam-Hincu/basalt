import { color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useSideDrawer } from "@/navigation/side-drawer";
import { Stack, useRouter } from "expo-router";

/** The sidebar button, and a way out: the swipe back opens the sidebar here. */
export function PlaygroundToolbar() {
  const { t } = useTranslation();
  const router = useRouter();
  const { open } = useSideDrawer();

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="line.3.horizontal"
          separateBackground
          tintColor={color.label}
          onPress={open}
        >
          {t("sidebar.open")}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="xmark"
          tintColor={color.label}
          onPress={() => router.dismissTo("/dev-tools")}
        >
          {t("actions.close")}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
    </>
  );
}
