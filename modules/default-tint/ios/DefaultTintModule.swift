import ExpoModulesCore
import ExpoUI
import SwiftUI

public class DefaultTintModule: Module {
  public func definition() -> ModuleDefinition {
    Name("DefaultTint")

    OnCreate {
      ViewModifierRegistry.register("defaultTint") { params, appContext, _ in
        try DefaultTintModifier(from: params, appContext: appContext)
      }
    }

    OnDestroy {
      ViewModifierRegistry.unregister("defaultTint")
    }
  }
}

/// Takes away the tint of the views around it. Expo UI's own `tint` leaves an
/// inherited one in place when it gets no color.
struct DefaultTintModifier: ViewModifier, Record {
  func body(content: Content) -> some View {
    content.tint(Optional<Color>.none)
  }
}
