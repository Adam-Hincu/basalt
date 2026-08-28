import { FormRow } from "@/components/ui/form-row";
import {
  appIcon,
  appIconShadow,
  avatar,
  clipSquircle,
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Form,
  Host,
  Image,
  Section,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  aspectRatio,
  frame,
  listRowInsets,
  multilineTextAlignment,
  resizable,
} from "@expo/ui/swift-ui/modifiers";
import { useAssets } from "expo-asset";
import Constants from "expo-constants";
import { Stack } from "expo-router";
import { useColorScheme } from "react-native";

const appIconLight = require("@/assets/images/app-icon/app-icon-light.png");
const appIconDark = require("@/assets/images/app-icon/app-icon-dark.png");

function AboutHero() {
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const [assets] = useAssets([appIconLight, appIconDark]);
  const uri =
    colorScheme === "dark" ? assets?.[1]?.localUri : assets?.[0]?.localUri;
  const size = appIcon.header;
  const iconFrame = frame({ width: size, height: size });

  return (
    <VStack
      alignment="center"
      spacing={space.sm}
      modifiers={[
        frame({ maxWidth: Infinity }),
        listRowInsets({
          top: space.xxl,
          leading: avatar.profileInset,
          bottom: space.lg,
          trailing: avatar.profileInset,
        }),
      ]}
    >
      <VStack alignment="center" spacing={space.md}>
        {uri ? (
          <VStack
            alignment="center"
            modifiers={[iconFrame, appIconShadow(size)]}
          >
            <Image
              uiImage={uri}
              modifiers={[
                resizable(),
                aspectRatio({ ratio: 1, contentMode: "fill" }),
                iconFrame,
                clipSquircle("control"),
              ]}
            />
          </VStack>
        ) : (
          <VStack modifiers={[iconFrame]} />
        )}
        <Text
          modifiers={[
            fontStyle("title2", { weight: "semibold" }),
            fg.primary,
            multilineTextAlignment("center"),
          ]}
        >
          {t("settings.about.appName")}
        </Text>
      </VStack>
      <Text
        modifiers={[
          fontStyle("subheadline"),
          fg.secondary,
          multilineTextAlignment("center"),
        ]}
      >
        {t("settings.about.version", {
          version: Constants.expoConfig?.version ?? "",
        })}
      </Text>
      <Text
        modifiers={[
          fontStyle("footnote"),
          fg.tertiary,
          multilineTextAlignment("center"),
        ]}
      >
        {t("settings.about.copyright", {
          year: new Date().getFullYear(),
        })}
      </Text>
    </VStack>
  );
}

function LegalRow({ title }: { title: string }) {
  return (
    <FormRow onPress={() => {}}>
      <Text modifiers={[flexLeading]}>{title}</Text>
      <Image
        systemName="arrow.up.right"
        color={color.tertiaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
    </FormRow>
  );
}

export function AboutPage() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section>
            <AboutHero />
          </Section>
          <Section>
            <LegalRow title={t("settings.about.termsOfService")} />
            <LegalRow title={t("settings.about.privacyPolicy")} />
          </Section>
        </Form>
      </Host>
    </>
  );
}
