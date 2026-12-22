import ExpoModulesCore
import UIKit

public class ProgressiveBlurModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ProgressiveBlur")

    View(ProgressiveBlurView.self) {
      Prop("tint") { (view: ProgressiveBlurView, tint: UIColor) in
        view.setTint(tint)
      }

      Prop("edge", BlurEdge.bottom) { (view: ProgressiveBlurView, edge: BlurEdge) in
        view.setEdge(edge)
      }
    }
  }
}
