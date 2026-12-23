import ExpoModulesCore
import ExpoUI

public class NavigationStackModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NavigationStack")

    OnCreate {
      ViewModifierRegistry.register("navigationTitle") { params, appContext, _ in
        try NavigationTitleModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("navigationBarTitleDisplayMode") { params, appContext, _ in
        try NavigationBarTitleDisplayModeModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("toolbarTitleDisplayMode") { params, appContext, _ in
        try ToolbarTitleDisplayModeModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("navigationBarBackButtonHidden") { params, appContext, _ in
        try NavigationBarBackButtonHiddenModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("toolbarVisibility") { params, appContext, _ in
        try ToolbarVisibilityModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("toolbarBackgroundVisibility") { params, appContext, _ in
        try ToolbarBackgroundVisibilityModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("toolbarBackground") { params, appContext, _ in
        try ToolbarBackgroundModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("toolbarColorScheme") { params, appContext, _ in
        try ToolbarColorSchemeModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("toolbarRole") { params, appContext, _ in
        try ToolbarRoleModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("scrollEdgeEffectHidden") { params, appContext, _ in
        try ScrollEdgeEffectHiddenModifier(from: params, appContext: appContext)
      }
    }

    OnDestroy {
      ViewModifierRegistry.unregister("navigationTitle")
      ViewModifierRegistry.unregister("navigationBarTitleDisplayMode")
      ViewModifierRegistry.unregister("toolbarTitleDisplayMode")
      ViewModifierRegistry.unregister("navigationBarBackButtonHidden")
      ViewModifierRegistry.unregister("toolbarVisibility")
      ViewModifierRegistry.unregister("toolbarBackgroundVisibility")
      ViewModifierRegistry.unregister("toolbarBackground")
      ViewModifierRegistry.unregister("toolbarColorScheme")
      ViewModifierRegistry.unregister("toolbarRole")
      ViewModifierRegistry.unregister("scrollEdgeEffectHidden")
    }

    ExpoUIView(NavigationStackView.self)
    View(NavigationHeaderView.self)
    View(ToolbarItemView.self)
  }
}
