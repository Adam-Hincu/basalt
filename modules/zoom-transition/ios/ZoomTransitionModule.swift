import ExpoModulesCore
import ExpoUI

public class ZoomTransitionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ZoomTransition")

    OnCreate {
      ViewModifierRegistry.register("zoomTransitionSource") { params, appContext, _ in
        try ZoomTransitionSourceModifier(from: params, appContext: appContext)
      }
      ViewModifierRegistry.register("zoomTransition") { params, appContext, _ in
        try ZoomTransitionModifier(from: params, appContext: appContext)
      }
    }

    OnDestroy {
      ViewModifierRegistry.unregister("zoomTransitionSource")
      ViewModifierRegistry.unregister("zoomTransition")
    }

    View(ZoomTransitionScopeView.self)
  }
}
