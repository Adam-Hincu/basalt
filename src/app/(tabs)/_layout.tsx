import { RecordSheet } from "@/components/record-sheet/record-sheet";
import { color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { useState } from "react";

export const unstable_settings = {
  initialRouteName: "(notes)",
};

export default function TabsLayout() {
  const { t } = useTranslation();
  const [composeOpen, setComposeOpen] = useState(false);

  return (
    <>
      <NativeTabs tintColor={color.tint} minimizeBehavior="onScrollDown">
        <NativeTabs.Trigger name="(notes)">
          <NativeTabs.Trigger.Label>{t("tabs.notes")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="note.text" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="drafts">
          <NativeTabs.Trigger.Label>{t("tabs.drafts")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="square.dashed" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Label>
            {t("tabs.settings")}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: "gearshape", selected: "gearshape.fill" }}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="compose"
          role="search"
          disabled
          accessibilityLabel={t("compose.title")}
          listeners={{
            tabPress: () => setComposeOpen(true),
          }}
        >
          <NativeTabs.Trigger.Icon sf="plus" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
      </NativeTabs>
      <RecordSheet
        isPresented={composeOpen}
        onIsPresentedChange={setComposeOpen}
      />
    </>
  );
}
