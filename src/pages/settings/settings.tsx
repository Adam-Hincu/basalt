import { hostStyle, stackTitle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host } from "@expo/ui/swift-ui";
import { Stack, useRouter } from "expo-router";
import { useColorScheme, View } from "react-native";
import { SettingsForm } from "./components";

/** Settings stack page. Large title, inset grouped list. */
export function Settings() {
  useColorScheme();
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <>
      {/*
        Keep the list on the first-child path from the screen root so
        UIKit large-title scroll linking stays intact (Expo Router / HIG).
      */}
      <View collapsable={false} style={hostStyle.screen}>
        <Host style={hostStyle.screen} useViewportSizeMeasurement>
          <SettingsForm />
        </Host>
      </View>
      <Stack.Title
        large
        style={stackTitle.style}
        largeStyle={stackTitle.largeStyle}
      >
        {t("settings.title")}
      </Stack.Title>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="chevron.backward"
          accessibilityLabel={t("note.back")}
          onPress={() => {
            router.back();
          }}
        />
      </Stack.Toolbar>
    </>
  );
}
