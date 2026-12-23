import { SheetStatusBar } from "@/components/ui/sheet-status-bar";
import { color, stackScreenOptions } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { sheetCloseButton } from "@/navigation/sheet-close-button";
import { Stack, useRouter } from "expo-router";

/** Dev tools, in a full-height sheet over the sidebar. */
export default function DevToolsLayout() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <>
      <SheetStatusBar />
      <Stack
        screenOptions={{
          ...stackScreenOptions,
          headerLargeTitleEnabled: false,
          headerBackVisible: false,
          contentStyle: { backgroundColor: color.groupedBackground },
        }}
      >
        <Stack.Screen name="index" options={{ title: t("devTools.title") }}>
          {sheetCloseButton(t("actions.close"), () => router.back())}
        </Stack.Screen>
      </Stack>
    </>
  );
}
