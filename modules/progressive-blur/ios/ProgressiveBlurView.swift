import ExpoModulesCore
import UIKit

/// Blur that grows from nothing at the top edge to its strongest at the bottom.
///
/// UIKit has no public variable-radius blur. This stacks a few blurs of rising
/// strength, each fading in lower than the one before. Every layer also blurs
/// the ones under it, so the strength adds up smoothly.
public final class ProgressiveBlurView: ExpoView {
  /// Share of a full system blur for each layer, from top to bottom.
  private static let strengths: [CGFloat] = [0.04, 0.08, 0.16, 0.3, 0.5]

  private let blurs: [BlurLayerView]
  private let tintLayerView = UIView()
  private let tintMask = GradientView(stops: [(0, 0), (0.4, 0.35), (1, 0.85)])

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

    // The system drops paused animations in the background.
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(refresh),
      name: UIApplication.willEnterForegroundNotification,
      object: nil
    )
  }

  func setTint(_ tint: UIColor) {
    tintLayerView.backgroundColor = tint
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

  public override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    if traitCollection.hasDifferentColorAppearance(comparedTo: previous) {
      refresh()
    }
  }

  @objc private func refresh() {
    blurs.forEach { $0.refresh() }
  }
}

/// One blur of a fixed strength, faded in between two heights.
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
  }

  /// A blur animation paused part way is the public way to get a weaker blur.
  func refresh() {
    animator?.stopAnimation(true)
    effect = nil
    let animator = UIViewPropertyAnimator(duration: 1, curve: .linear) { [weak self] in
      self?.effect = UIBlurEffect(style: .regular)
    }
    animator.pausesOnCompletion = true
    animator.fractionComplete = strength
    self.animator = animator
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
}
