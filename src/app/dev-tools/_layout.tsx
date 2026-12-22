import { color, stackScreenOptions } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Stack, useRouter } from "expo-router";

function devToolsBackButton(label: string, onPress: () => void) {
  return (
    <Stack.Toolbar placement="left">
      <Stack.Toolbar.Button
        icon="chevron.backward"
        tintColor={color.label}
        onPress={onPress}
      >
        {label}
      </Stack.Toolbar.Button>
    </Stack.Toolbar>
  );
}

/**
 * Dev tools stack — sibling of `(drawer)`, so it covers the
 * sidebar with one native root push.
 */
export default function DevToolsLayout() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerLargeTitleEnabled: false,
        headerBackVisible: false,
        animation: "ios_from_right",
        contentStyle: { backgroundColor: color.groupedBackground },
      }}
    >
      <Stack.Screen name="index" options={{ title: t("devTools.title") }}>
        {devToolsBackButton(t("actions.back"), () => router.back())}
      </Stack.Screen>
    </Stack>
  );
}
