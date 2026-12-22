import ExpoModulesCore
import UIKit

/// Edge of the view where its blur is strongest.
enum BlurEdge: String, Enumerable {
  case top
  case bottom
}

/// Blur that grows from nothing at one edge to its strongest at the other.
/// Described below as growing toward the bottom; `top` mirrors it.
///
/// UIKit has no public variable-radius blur. This stacks a few blurs of rising
/// strength, each fading in lower than the one before. Every layer also blurs
/// the ones under it, so the strength adds up smoothly.
///
/// The blurs carry no color of their own, so the only one ever seen is `color`,
/// which follows light and dark by itself.
public final class ProgressiveBlurView: ExpoView {
  /// Share of a full system blur for each layer, from top to bottom.
  private static let strengths: [CGFloat] = [0.04, 0.08, 0.16, 0.3, 0.5]

  private let blurs: [BlurLayerView]
  private let tintLayerView = UIView()
  private let tintMask = GradientView(stops: [(0, 0), (0.4, 0.35), (1, 0.85)])
  private let watcher = AnimationWatcher()

  public required init(appContext: AppContext? = nil) {
    let count = CGFloat(ProgressiveBlurView.strengths.count)
    blurs = ProgressiveBlurView.strengths.enumerated().map { index, strength in
      BlurLayerView(
        strength: strength,
        from: CGFloat(index) / count,
        to: CGFloat(index + 1) / count
      )
    }
    super.init(appContext: appContext)

    isUserInteractionEnabled = false
    clipsToBounds = true
    blurs.forEach { addSubview($0) }
    tintLayerView.mask = tintMask
    addSubview(tintLayerView)

    // Without its paused animation a blur jumps to full strength. The system
    // drops them when a navigation push moves the screen to another parent,
    // which no view callback reports.
    watcher.onDrop = { [weak self] in
      guard let self, self.window != nil else {
        return
      }
      self.refresh()
    }

    // It also drops them in the background.
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(refresh),
      name: UIApplication.willEnterForegroundNotification,
      object: nil
    )
  }

  func setColor(_ color: UIColor) {
    tintLayerView.backgroundColor = color
  }

  func setEdge(_ edge: BlurEdge) {
    blurs.forEach { $0.setEdge(edge) }
    tintMask.setEdge(edge)
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    blurs.forEach { $0.frame = bounds }
    tintLayerView.frame = bounds
    tintMask.frame = bounds
  }

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    if window != nil {
      refresh()
    }
  }

  @objc private func refresh() {
    blurs.forEach { $0.refresh() }
    watcher.watch(tintLayerView.layer)
  }
}

/// Tells when the system drops the animations of a layer tree, by keeping a
/// paused animation of its own there that changes nothing.
private final class AnimationWatcher: NSObject, CAAnimationDelegate {
  private static let key = "progressiveBlurWatcher"

  var onDrop: (() -> Void)?

  func watch(_ layer: CALayer) {
    // Replacing a live one would report a drop, and refresh forever.
    guard layer.animation(forKey: AnimationWatcher.key) == nil else {
      return
    }
    let animation = CABasicAnimation(keyPath: "opacity")
    animation.fromValue = 1
    animation.toValue = 1
    animation.duration = 1
    animation.speed = 0
    animation.delegate = self
    layer.add(animation, forKey: AnimationWatcher.key)
  }

  func animationDidStop(_ animation: CAAnimation, finished: Bool) {
    onDrop?()
  }
}

/// One colorless blur of a fixed strength, faded in between two heights.
private final class BlurLayerView: UIVisualEffectView {
  private let strength: CGFloat
  private let gradient: GradientView
  private var animator: UIViewPropertyAnimator?

  init(strength: CGFloat, from: CGFloat, to: CGFloat) {
    self.strength = strength
    gradient = GradientView(stops: [(from, 0), (to, 1)])
    super.init(effect: nil)
    // On the effect view itself: a mask on a parent would switch the blur off.
    mask = gradient
  }

  required init?(coder: NSCoder) {
    nil
  }

  deinit {
    animator?.stopAnimation(true)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    gradient.frame = bounds
    hideMaterial()
  }

  func setEdge(_ edge: BlurEdge) {
    gradient.setEdge(edge)
  }

  /// Leaves only the blur. A system effect also lays a material color over it,
  /// which made this area lighter than the screen around it.
  private func hideMaterial() {
    let layers = subviews.filter { $0 !== contentView }
    layers.dropFirst().forEach { $0.isHidden = true }
  }

  /// A blur animation paused part way is the public way to get a weaker blur.
  func refresh() {
    animator?.stopAnimation(true)
    effect = nil
    let animator = UIViewPropertyAnimator(duration: 1, curve: .linear) { [weak self] in
      // Not an adaptive style: those also shift the brightness behind them.
      self?.effect = UIBlurEffect(style: .light)
    }
    animator.pausesOnCompletion = true
    animator.fractionComplete = strength
    self.animator = animator
    hideMaterial()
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

  /// Runs the stops toward `edge`.
  func setEdge(_ edge: BlurEdge) {
    guard let gradient = layer as? CAGradientLayer else {
      return
    }
    gradient.startPoint = CGPoint(x: 0.5, y: edge == .top ? 1 : 0)
    gradient.endPoint = CGPoint(x: 0.5, y: edge == .top ? 0 : 1)
  }

  required init?(coder: NSCoder) {
    nil
  }
}
