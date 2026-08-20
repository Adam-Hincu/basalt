import { colors, spacing, textStyle, typography } from "@/constants/tokens";
import { useNativeTheme } from "@/hooks/use-native-theme";
import { useTranslation } from "@/i18n";
import { Host, Text, VStack } from "@expo/ui/swift-ui";

export default function Index() {
  useNativeTheme();
  const { t } = useTranslation();

  return (
    <Host style={{ flex: 1, backgroundColor: colors.systemBackground }}>
      <VStack
        alignment="center"
        modifiers={[spacing.padding()]}
      >
        <Text modifiers={[typography.body, textStyle.primary]}>
          {t("home.placeholder")}
        </Text>
      </VStack>
    </Host>
  );
}
