import ExpoModulesCore
import UIKit

public class ProgressiveBlurModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ProgressiveBlur")

    View(ProgressiveBlurView.self) {
      Prop("color") { (view: ProgressiveBlurView, color: UIColor?) in
        view.setColor(color)
      }

      Prop("edge", BlurEdge.bottom) { (view: ProgressiveBlurView, edge: BlurEdge) in
        view.setEdge(edge)
      }

      Prop("radius", 0) { (view: ProgressiveBlurView, radius: Double) in
        view.setRadius(CGFloat(radius))
      }

      Prop("ramp") { (view: ProgressiveBlurView, ramp: Double?) in
        view.setRamp(ramp.map { CGFloat($0) })
      }
    }
  }
}
