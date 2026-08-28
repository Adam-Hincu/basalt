import { color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button } from "@expo/ui/swift-ui";
import { buttonStyle, labelStyle, tint } from "@expo/ui/swift-ui/modifiers";
import { NavigationStack as NativeNavigationStack } from "../../../modules/navigation-stack";

function CloseButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();

  return (
    <Button
      label={t("actions.close")}
      systemImage="xmark"
      onPress={onPress}
      modifiers={[labelStyle("iconOnly"), buttonStyle("plain"), tint(color.label)]}
    />
  );
}

export const NavigationStack = Object.assign(NativeNavigationStack, {
  CloseButton,
});

export {
    navigationBarBackButtonHidden,
    navigationBarTitleDisplayMode,
    navigationTitle,
    toolbarBackground,
    toolbarBackgroundVisibility,
    toolbarColorScheme,
    toolbarRole,
    toolbarTitleDisplayMode,
    toolbarVisibility
} from "../../../modules/navigation-stack";
export type {
    NavigationChromeProps,
    NavigationHeaderProps,
    NavigationStackProps,
    NavigationToolbarProps,
    TitleDisplayMode,
    ToolbarBar,
    ToolbarColorScheme,
    ToolbarPlacement,
    ToolbarRole,
    ToolbarTitleDisplayMode,
    Visibility
} from "../../../modules/navigation-stack";

