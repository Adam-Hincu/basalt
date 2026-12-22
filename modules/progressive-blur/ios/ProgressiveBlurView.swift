import ExpoModulesCore
import UIKit

/// Edge of the view where its blur is strongest.
enum BlurEdge: String, Enumerable {
  case top
  case bottom
}

/// Blur that grows from nothing at one edge to its strongest at the other, and
/// a color that fades in with it.
public final class ProgressiveBlurView: ExpoView {
  private let blur = VariableBlurView()
  private let colorView = UIView()
  private let colorMask = GradientView(stops: [(0, 0), (0.4, 0.35), (1, 0.85)])

  private var edge = BlurEdge.bottom
  private var radius: CGFloat = 0
  private var ramp: CGFloat?

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isUserInteractionEnabled = false
    clipsToBounds = true
    addSubview(blur)
    colorView.mask = colorMask
    addSubview(colorView)
  }

  func setColor(_ color: UIColor?) {
    colorView.backgroundColor = color
  }

  func setEdge(_ edge: BlurEdge) {
    self.edge = edge
    colorMask.setEdge(edge)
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
    blur.frame = bounds
    colorView.frame = bounds
    colorMask.frame = bounds
    guard bounds.height > 0 else {
      return
    }
    blur.configure(
      radius: radius,
      edge: edge,
      rampShare: min(1, max(0.01, (ramp ?? bounds.height) / bounds.height))
    )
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
}

/// A system blur with its fixed radius swapped for one that follows a mask.
///
/// UIKit has no public variable blur. The public substitute, an effect animation
/// paused part way, does not last: the system finishes it when a screen moves to
/// another parent, which leaves a full-strength blur. This is a plain layer
/// property instead, so there is nothing to lose. The filter is the one the
/// system's own bars use. Should it ever be missing, the system blur stays and
/// fades out through the same mask.
private final class VariableBlurView: UIVisualEffectView {
  private struct Configuration: Equatable {
    var radius: CGFloat
    var edge: BlurEdge
    var rampShare: CGFloat
  }

  private var configuration: Configuration?
  private var filter: NSObject?

  init() {
    super.init(effect: UIBlurEffect(style: .regular))
    isUserInteractionEnabled = false
    // UIKit puts its own filter back when it rebuilds the effect.
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(apply),
      name: UIApplication.willEnterForegroundNotification,
      object: nil
    )
  }

  required init?(coder: NSCoder) {
    nil
  }

  func configure(radius: CGFloat, edge: BlurEdge, rampShare: CGFloat) {
    let next = Configuration(radius: radius, edge: edge, rampShare: rampShare)
    if next != configuration {
      configuration = next
      let image = Self.maskImage(edge: edge, rampShare: rampShare)
      filter = image.flatMap { Self.variableBlur(radius: radius, mask: $0) }
      if filter == nil {
        let fallback = UIImageView(image: image.map { UIImage(cgImage: $0) })
        mask = fallback
      }
    }
    mask?.frame = bounds
    apply()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    apply()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    apply()
  }

  override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    apply()
  }

  @objc private func apply() {
    guard let filter, let backdrop = subviews.first else {
      return
    }
    backdrop.layer.filters = [filter]
    if let window {
      // Full resolution: the barely blurred end would look pixelated otherwise.
      backdrop.layer.setValue(window.traitCollection.displayScale, forKey: "scale")
    }
    // The rest is the material's own gray.
    subviews.dropFirst().forEach { $0.alpha = 0 }
  }

  private static func variableBlur(radius: CGFloat, mask: CGImage) -> NSObject? {
    let make = NSSelectorFromString("filterWithType:")
    guard
      let filterClass = NSClassFromString("CAFilter") as? NSObject.Type,
      filterClass.responds(to: make),
      let filter = filterClass.perform(make, with: "variableBlur")?
        .takeUnretainedValue() as? NSObject
    else {
      return nil
    }
    filter.setValue(radius, forKey: "inputRadius")
    filter.setValue(mask, forKey: "inputMaskImage")
    filter.setValue(true, forKey: "inputNormalizeEdges")
    return filter
  }

  /// The radius at each height, as opacity. It is stretched over the view.
  private static func maskImage(edge: BlurEdge, rampShare: CGFloat) -> CGImage? {
    let size = CGSize(width: 64, height: 256)
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = false
    format.preferredRange = .standard
    let image = UIGraphicsImageRenderer(size: size, format: format).image { context in
      let rows = Int(size.height)
      for row in 0..<rows {
        let position = CGFloat(row) / CGFloat(rows - 1)
        let fromStart = edge == .bottom ? position : 1 - position
        let progress = min(1, fromStart / rampShare)
        // Squared, so there is no visible line where it starts.
        UIColor.black.withAlphaComponent(progress * progress).setFill()
        context.fill(CGRect(x: 0, y: CGFloat(row), width: size.width, height: 1))
      }
    }
    return image.cgImage
  }
}

/// Vertical alpha gradient, used as a mask.
private final class GradientView: UIView {
  override class var layerClass: AnyClass {
    CAGradientLayer.self
  }

  init(stops: [(location: CGFloat, alpha: CGFloat)]) {
    super.init(frame: .zero)
    guard let gradient = layer as? CAGradientLayer else {
      return
    }
    gradient.colors = stops.map { UIColor.black.withAlphaComponent($0.alpha).cgColor }
    gradient.locations = stops.map { NSNumber(value: Double($0.location)) }
  }

  required init?(coder: NSCoder) {
    nil
  }

  /// Runs the stops toward `edge`.
  func setEdge(_ edge: BlurEdge) {
    guard let gradient = layer as? CAGradientLayer else {
      return
    }
    gradient.startPoint = CGPoint(x: 0.5, y: edge == .top ? 1 : 0)
    gradient.endPoint = CGPoint(x: 0.5, y: edge == .top ? 0 : 1)
  }
}
