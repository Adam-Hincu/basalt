import ExpoModulesCore
import ExpoUI

public class SwiftUIExtrasModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SwiftUIExtras")

    OnCreate {
      ViewModifierRegistry.register("zoomTransitionSource") { params, appContext, _ in
        try ZoomTransitionSourceModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("zoomTransition") { params, appContext, _ in
        try ZoomTransitionModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("dismissKeyboardOnTap") { params, appContext, _ in
        try DismissKeyboardOnTapModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("scrollToEnd") { params, appContext, eventDispatcher in
        try ScrollToEndModifier(from: params, appContext: appContext, eventDispatcher: eventDispatcher)
      }
    }

    OnDestroy {
      ViewModifierRegistry.unregister("zoomTransitionSource")
      ViewModifierRegistry.unregister("zoomTransition")
      ViewModifierRegistry.unregister("dismissKeyboardOnTap")
      ViewModifierRegistry.unregister("scrollToEnd")
    }

    View(ZoomTransitionScopeView.self)
  }
}
