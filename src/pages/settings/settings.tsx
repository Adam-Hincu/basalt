import { color, flexLeading, fontStyle, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Form,
  Host,
  HStack,
  Image,
  Label,
  Section,
  Spacer,
} from "@expo/ui/swift-ui";
import {
  contentShape,
  onTapGesture,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter, type Href } from "expo-router";
import type { ComponentProps } from "react";

type SystemImage = NonNullable<ComponentProps<typeof Label>["systemImage"]>;

function SettingsLink({
  title,
  systemImage,
  href,
}: {
  title: string;
  systemImage: SystemImage;
  href: Href;
}) {
  const router = useRouter();

  return (
    <HStack
      modifiers={[
        contentShape(shapes.rectangle()),
        onTapGesture(() => router.push(href)),
      ]}
    >
      <Label
        title={title}
        systemImage={systemImage}
        modifiers={[flexLeading]}
      />
      <Spacer />
      <Image
        systemName="chevron.right"
        color={color.tertiaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
    </HStack>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();

  return (
    <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
      <Form>
        <Section>
          <SettingsLink
            title={t("settings.language.title")}
            systemImage="globe"
            href="/settings/language"
          />
          <SettingsLink
            title={t("settings.theme.title")}
            systemImage="circle.lefthalf.filled"
            href="/settings/theme"
          />
        </Section>
        <Section>
          <SettingsLink
            title={t("settings.about.title")}
            systemImage="info.circle"
            href="/settings/about"
          />
        </Section>
      </Form>
    </Host>
  );
}
