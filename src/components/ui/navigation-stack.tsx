import { color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button } from "@expo/ui/swift-ui";
import { buttonStyle, labelStyle, tint } from "@expo/ui/swift-ui/modifiers";
import { useVerticalBarEdgeIOS } from "expo-status-bar";
import { NavigationStack as NativeNavigationStack } from "../../../modules/navigation-stack";

/**
 * For a button in the toolbar: its icon, without a style of its own. A vertical
 * bar only takes buttons that are left as they are.
 */
function useToolbarButton() {
  const vertical = useVerticalBarEdgeIOS() !== null;
  return vertical ? [] : [labelStyle("iconOnly"), buttonStyle("plain")];
}

function CloseButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const toolbarButton = useToolbarButton();

  return (
    <Button
      label={t("actions.close")}
      systemImage="xmark"
      onPress={onPress}
      modifiers={[...toolbarButton, tint(color.label)]}
    />
  );
}

export const NavigationStack = Object.assign(NativeNavigationStack, {
  CloseButton,
});

export { useToolbarButton };

export {
    navigationBarBackButtonHidden,
    navigationBarTitleDisplayMode,
    navigationTitle,
    scrollEdgeEffectHidden,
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

