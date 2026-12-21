import ExpoModulesCore
import UIKit

public class ProgressiveBlurModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ProgressiveBlur")

    View(ProgressiveBlurView.self) {
      Prop("tint") { (view: ProgressiveBlurView, tint: UIColor) in
        view.setTint(tint)
      }
    }
  }
}
