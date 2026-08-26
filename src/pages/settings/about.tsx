import { hostStyle, stackTitle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, List } from "@expo/ui/swift-ui";
import { frame, listStyle } from "@expo/ui/swift-ui/modifiers";
import { Stack, useRouter } from "expo-router";
import { View } from "react-native";

/** About stack page. Empty for now. */
export function About() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <>
      <View collapsable={false} style={hostStyle.screen}>
        <Host style={hostStyle.screen} useViewportSizeMeasurement>
          <List
            modifiers={[
              listStyle("insetGrouped"),
              frame({ maxWidth: Infinity, maxHeight: Infinity }),
            ]}
          />
        </Host>
      </View>
      <Stack.Title style={stackTitle.style}>{t("settings.about")}</Stack.Title>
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
