import { color, stackScreenOptions } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Stack, useRouter } from "expo-router";

function noteBackButton(label: string, onPress: () => void) {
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
 * Note detail stack — sibling of `(tabs)` so the tab dock slides away
 * with one native root push. First-route screens have no system back button,
 * so the screen provides a left toolbar item that calls `router.back()`.
 *
 * @see https://reactnavigation.org/docs/hiding-tabbar-in-screens/
 */
export default function NoteLayout() {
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
      <Stack.Screen name="[id]" options={{ title: t("note.title") }}>
        {noteBackButton(t("actions.back"), () => router.back())}
      </Stack.Screen>
    </Stack>
  );
}
