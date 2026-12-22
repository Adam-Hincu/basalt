import ExpoModulesCore
import UIKit

public class ProgressiveBlurModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ProgressiveBlur")

    View(ProgressiveBlurView.self) {
      Prop("color") { (view: ProgressiveBlurView, color: UIColor) in
        view.setColor(color)
      }

      Prop("edge", BlurEdge.bottom) { (view: ProgressiveBlurView, edge: BlurEdge) in
        view.setEdge(edge)
      }
    }
  }
}
