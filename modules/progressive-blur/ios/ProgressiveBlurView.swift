import ExpoModulesCore
import UIKit

/// Edge of the view where its blur is strongest.
enum BlurEdge: String, Enumerable {
  case top
  case bottom
}

/// Lets content dissolve into the background toward one edge, like the system's
/// soft scroll edge effect.
///
/// The color does most of the work and the blur only softens what is left. The
/// other way around, a strong blur turns text into gray smears. Both follow one
/// curve, flat at its two ends, so neither has a visible start or stop.
public final class ProgressiveBlurView: ExpoView {
  /// The color at full strength. Not quite opaque: content stays noticeable.
  private static let coverage: CGFloat = 0.96

  private let blur = VariableBlurView()
  private let colorView = UIView()
  private let colorMask = CAGradientLayer()

  private var edge = BlurEdge.bottom
  private var radius: CGFloat = 0
  private var ramp: CGFloat?

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isUserInteractionEnabled = false
    clipsToBounds = true
    addSubview(blur)
    colorView.isUserInteractionEnabled = false
    colorView.layer.mask = colorMask
    addSubview(colorView)

    updateTransparency()
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(updateTransparency),
      name: UIAccessibility.reduceTransparencyStatusDidChangeNotification,
      object: nil
    )
  }

  func setColor(_ color: UIColor?) {
    colorView.backgroundColor = color
  }

  func setEdge(_ edge: BlurEdge) {
    self.edge = edge
    setNeedsLayout()
  }

  func setRadius(_ radius: CGFloat) {
    self.radius = radius
    setNeedsLayout()
  }

  func setRamp(_ ramp: CGFloat?) {
    self.ramp = ramp
    setNeedsLayout()
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    guard bounds.width > 0, bounds.height > 0 else {
      return
    }
    let curve = EdgeCurve(
      edge: edge,
      rampShare: min(1, max(0.01, (ramp ?? bounds.height) / bounds.height))
    )

    blur.frame = bounds
    blur.configure(radius: radius, curve: curve)

    colorView.frame = bounds
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    colorMask.frame = colorView.bounds
    colorMask.colors = curve.samples.map {
      UIColor.black.withAlphaComponent($0 * Self.coverage).cgColor
    }
    CATransaction.commit()
  }

  /// Inside SwiftUI this sits in a container view of its own, which would take
  /// the touches meant for what is behind the blur. React Native's own parents
  /// already leave them alone.
  public override func didMoveToSuperview() {
    super.didMoveToSuperview()
    let isReactView = NSSelectorFromString("mountChildComponentView:index:")
    if let superview, !superview.responds(to: isReactView) {
      superview.isUserInteractionEnabled = false
    }
  }

  /// With Reduce Transparency on, the color fades the content out by itself.
  @objc private func updateTransparency() {
    blur.isHidden = UIAccessibility.isReduceTransparencyEnabled
  }
}

/// How strong the effect is from the top of the view to its bottom, 0 to 1.
private struct EdgeCurve: Equatable {
  var edge: BlurEdge
  /// Part of the height it takes to get to full strength. The rest is even.
  var rampShare: CGFloat

  /// Enough steps for straight lines between them to look like the curve.
  private static let steps = 32

  func strength(at position: CGFloat) -> CGFloat {
    let fromStart = edge == .bottom ? position : 1 - position
    let progress = min(1, max(0, fromStart / rampShare))
    return progress * progress * (3 - 2 * progress)
  }

  var samples: [CGFloat] {
    (0...Self.steps).map { strength(at: CGFloat($0) / CGFloat(Self.steps)) }
  }
}

/// Blurs what is behind it, by an amount that follows a curve.
///
/// The effect is UIKit's own, made for its bars, but not public. As it is the
/// view's real effect, UIKit keeps it through every rebuild; a filter swapped
/// into a regular blur gets lost, and leaves that blur's gray. Without it nothing
/// is drawn, and the color over it still makes a smooth edge.
private final class VariableBlurView: UIVisualEffectView {
  private var radius: CGFloat?
  private var curve: EdgeCurve?

  init() {
    super.init(effect: nil)
    isUserInteractionEnabled = false
  }

  required init?(coder: NSCoder) {
    nil
  }

  func configure(radius: CGFloat, curve: EdgeCurve) {
    guard radius != self.radius || curve != self.curve else {
      return
    }
    self.radius = radius
    self.curve = curve
    effect = Self.variableBlur(radius: radius, mask: Self.mask(for: curve))
  }

  private static func variableBlur(radius: CGFloat, mask: UIImage) -> UIBlurEffect? {
    let make = NSSelectorFromString("effectWithVariableBlurRadius:imageMask:")
    guard UIBlurEffect.responds(to: make) else {
      return nil
    }
    typealias Make = @convention(c) (AnyClass, Selector, Double, UIImage) -> UIBlurEffect?
    let implementation = unsafeBitCast(UIBlurEffect.method(for: make), to: Make.self)
    return implementation(UIBlurEffect.self, make, Double(radius), mask)
  }

  /// The curve as opacity, one row per step. The effect stretches it to fit.
  private static func mask(for curve: EdgeCurve) -> UIImage {
    let size = CGSize(width: 16, height: 256)
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = false
    format.preferredRange = .standard
    return UIGraphicsImageRenderer(size: size, format: format).image { context in
      let rows = Int(size.height)
      for row in 0..<rows {
        let strength = curve.strength(at: CGFloat(row) / CGFloat(rows - 1))
        UIColor.black.withAlphaComponent(strength).setFill()
        context.fill(CGRect(x: 0, y: CGFloat(row), width: size.width, height: 1))
      }
    }
  }
}
