import { useTranslation } from "@/i18n";
import { Button } from "@expo/ui/swift-ui";
import { labelStyle } from "@expo/ui/swift-ui/modifiers";
import { NavigationStack as NativeNavigationStack } from "../../../modules/navigation-stack";

function CloseButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();

  return (
    <Button
      label={t("actions.close")}
      systemImage="xmark"
      onPress={onPress}
      modifiers={[labelStyle("iconOnly")]}
    />
  );
}

export const NavigationStack = Object.assign(NativeNavigationStack, {
  CloseButton,
});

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
  Visibility,
} from "../../../modules/navigation-stack";
export {
  navigationBarBackButtonHidden,
  navigationBarTitleDisplayMode,
  navigationTitle,
  toolbarBackground,
  toolbarBackgroundVisibility,
  toolbarColorScheme,
  toolbarRole,
  toolbarTitleDisplayMode,
  toolbarVisibility,
} from "../../../modules/navigation-stack";
