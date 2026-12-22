import ExpoModulesCore
import UIKit

public class NativeWindowModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NativeWindow")

    AsyncFunction("getDisplayCornerRadius") { () -> Double? in
      MainActor.assumeIsolated {
        displayCornerRadius().map { Double($0) }
      }
    }
    .runOnQueue(.main)

    AsyncFunction("dismissKeyboard") {
      MainActor.assumeIsolated {
        _ = UIApplication.shared.sendAction(
          #selector(UIResponder.resignFirstResponder),
          to: nil,
          from: nil,
          for: nil
        )
      }
    }
    .runOnQueue(.main)
  }
}

/// Radius of the physical display's corners, or nil where the system does not
/// tell (before iOS 26).
///
/// A view that fills the window and is concentric with its container gets the
/// display's own corners. This asks such a view for the radius it resolved to.
@MainActor
private func displayCornerRadius() -> CGFloat? {
  guard #available(iOS 26.0, *) else {
    return nil
  }
  let windows = UIApplication.shared.connectedScenes
    .compactMap { $0 as? UIWindowScene }
    .flatMap { $0.windows }
  guard let window = windows.first(where: { $0.isKeyWindow }) ?? windows.first else {
    return nil
  }

  let probe = UIView(frame: window.bounds)
  probe.isUserInteractionEnabled = false
  probe.cornerConfiguration = .corners(radius: .containerConcentric())
  window.insertSubview(probe, at: 0)
  defer { probe.removeFromSuperview() }
  window.layoutIfNeeded()

  let radius = probe.effectiveRadius(corner: .topLeft)
  return radius > 0 ? radius : nil
}
