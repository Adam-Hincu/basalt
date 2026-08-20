import { useTranslation } from "@/i18n";
import { Text, View, StyleSheet } from "react-native";

export default function Index() {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text>{t("home.placeholder")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
