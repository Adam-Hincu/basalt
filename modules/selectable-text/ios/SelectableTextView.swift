import ExpoModulesCore
import ExpoUI
import SwiftUI
import UIKit

final class SelectableTextViewProps: UIBaseViewProps {
  @Field var text: String = ""
  @Field var markdownEnabled: Bool = false
  @Field var wrap: Bool = true
  @Field var textStyle: String = "body"
  @Field var weight: String?
  @Field var design: String?
  @Field var hierarchical: String?
  @Field var color: Color?
  @Field var alignment: String = "leading"

  var onLinkPress = EventDispatcher()
}

struct SelectableTextView: ExpoSwiftUI.View {
  @ObservedObject var props: SelectableTextViewProps

  init(props: SelectableTextViewProps) {
    self.props = props
  }

  var body: some View {
    SelectableTextUIView(props: props)
  }
}

private struct SelectableTextUIView: UIViewRepresentable {
  @ObservedObject var props: SelectableTextViewProps

  func makeCoordinator() -> Coordinator {
    Coordinator(props: props)
  }

  func makeUIView(context: Context) -> UITextView {
    let view = SelectableTextKitView()
    view.backgroundColor = .clear
    view.isEditable = false
    view.isSelectable = true
    view.isScrollEnabled = false
    view.isUserInteractionEnabled = true
    view.showsVerticalScrollIndicator = false
    view.showsHorizontalScrollIndicator = false
    view.textContainerInset = .zero
    view.textContainer.lineFragmentPadding = 0
    view.adjustsFontForContentSizeCategory = true
    view.autocorrectionType = .no
    view.spellCheckingType = .no
    view.dataDetectorTypes = []
    view.delegate = context.coordinator
    view.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
    view.setContentHuggingPriority(.required, for: .vertical)
    for gesture in view.gestureRecognizers ?? [] {
      gesture.delegate = context.coordinator
    }
    apply(to: view, context: context)
    return view
  }

  func updateUIView(_ view: UITextView, context: Context) {
    context.coordinator.props = props
    apply(to: view, context: context)
  }

  func sizeThatFits(
    _ proposal: ProposedViewSize,
    uiView: UITextView,
    context: Context
  ) -> CGSize? {
    if props.text.isEmpty {
      return .zero
    }

    let width: CGFloat
    if props.wrap {
      let proposed = proposal.width ?? uiView.bounds.width
      guard proposed.isFinite, proposed > 0 else {
        return .zero
      }
      width = proposed
    } else {
      width = .greatestFiniteMagnitude
    }

    let fitted = uiView.sizeThatFits(
      CGSize(width: width, height: .greatestFiniteMagnitude)
    )
    return CGSize(
      width: props.wrap ? width : ceil(fitted.width),
      height: ceil(fitted.height)
    )
  }

  private func apply(to view: UITextView, context: Context) {
    view.textContainer.widthTracksTextView = props.wrap
    view.textContainer.maximumNumberOfLines = 0
    view.tintColor = UIColor(context.environment.tint)
    let attributed = attributedText()
    if view.attributedText != attributed {
      view.attributedText = attributed
    }
  }

  private func attributedText() -> NSAttributedString {
    let font = resolvedFont()
    let color = resolvedColor()
    let paragraph = NSMutableParagraphStyle()
    paragraph.alignment = nsAlignment()
    paragraph.lineBreakMode = props.wrap ? .byWordWrapping : .byClipping

    if props.markdownEnabled,
       let markdown = markdownAttributed(
         props.text,
         font: font,
         color: color,
         paragraph: paragraph
       )
    {
      return markdown
    }

    return NSAttributedString(
      string: props.text,
      attributes: [
        .font: font,
        .foregroundColor: color,
        .paragraphStyle: paragraph,
      ]
    )
  }

  private func markdownAttributed(
    _ source: String,
    font: UIFont,
    color: UIColor,
    paragraph: NSParagraphStyle
  ) -> NSAttributedString? {
    var options = AttributedString.MarkdownParsingOptions()
    options.interpretedSyntax = .inlineOnlyPreservingWhitespace
    guard let parsed = try? AttributedString(markdown: source, options: options) else {
      return nil
    }

    let merged = NSMutableAttributedString(attributedString: NSAttributedString(parsed))
    let full = NSRange(location: 0, length: merged.length)
    merged.enumerateAttributes(in: full, options: []) { attributes, range, _ in
      var next = attributes
      next[.paragraphStyle] = paragraph
      next[.font] = mergedFont(existing: attributes[.font] as? UIFont, base: font)

      if attributes[.link] != nil {
        next[.foregroundColor] = UIColor.link
      } else {
        next[.foregroundColor] = color
      }

      merged.setAttributes(next, range: range)
    }
    return merged
  }

  private func mergedFont(existing: UIFont?, base: UIFont) -> UIFont {
    guard let existing else { return base }

    let traits = existing.fontDescriptor.symbolicTraits
    if traits.contains(.traitMonoSpace) {
      return UIFont.monospacedSystemFont(ofSize: base.pointSize, weight: .regular)
    }

    var adding = UIFontDescriptor.SymbolicTraits()
    if traits.contains(.traitBold) { adding.insert(.traitBold) }
    if traits.contains(.traitItalic) { adding.insert(.traitItalic) }
    guard !adding.isEmpty,
          let descriptor = base.fontDescriptor.withSymbolicTraits(
            base.fontDescriptor.symbolicTraits.union(adding)
          )
    else {
      return base
    }
    return UIFont(descriptor: descriptor, size: base.pointSize)
  }

  private func resolvedFont() -> UIFont {
    let style = uiTextStyle(props.textStyle)
    let base = UIFont.preferredFont(forTextStyle: style)
    var descriptor = base.fontDescriptor

    if let design = uiDesign(props.design) {
      descriptor = descriptor.withDesign(design) ?? descriptor
    }

    if let weight = uiWeight(props.weight) {
      descriptor = descriptor.addingAttributes([
        .traits: [UIFontDescriptor.TraitKey.weight: weight],
      ])
    }

    return UIFont(descriptor: descriptor, size: base.pointSize)
  }

  private func resolvedColor() -> UIColor {
    switch props.hierarchical {
    case "secondary":
      return .secondaryLabel
    case "tertiary":
      return .tertiaryLabel
    case "quaternary", "quinary":
      return .quaternaryLabel
    case "primary":
      return .label
    default:
      break
    }

    if let color = props.color {
      return UIColor(color)
    }
    return .label
  }

  private func nsAlignment() -> NSTextAlignment {
    switch props.alignment {
    case "center":
      return .center
    case "trailing":
      return .right
    default:
      return .natural
    }
  }

  private func uiTextStyle(_ name: String) -> UIFont.TextStyle {
    switch name {
    case "largeTitle": return .largeTitle
    case "title": return .title1
    case "title2": return .title2
    case "title3": return .title3
    case "headline": return .headline
    case "subheadline": return .subheadline
    case "callout": return .callout
    case "footnote": return .footnote
    case "caption": return .caption1
    case "caption2": return .caption2
    default: return .body
    }
  }

  private func uiWeight(_ name: String?) -> UIFont.Weight? {
    switch name {
    case "ultraLight": return .ultraLight
    case "thin": return .thin
    case "light": return .light
    case "regular": return .regular
    case "medium": return .medium
    case "semibold": return .semibold
    case "bold": return .bold
    case "heavy": return .heavy
    case "black": return .black
    default: return nil
    }
  }

  private func uiDesign(_ name: String?) -> UIFontDescriptor.SystemDesign? {
    switch name {
    case "rounded": return .rounded
    case "serif": return .serif
    case "monospaced": return .monospaced
    case "default": return .default
    default: return nil
    }
  }

  final class Coordinator: NSObject, UITextViewDelegate, UIGestureRecognizerDelegate {
    var props: SelectableTextViewProps

    init(props: SelectableTextViewProps) {
      self.props = props
    }

    func textView(
      _ textView: UITextView,
      shouldInteractWith URL: URL,
      in characterRange: NSRange,
      interaction: UITextItemInteraction
    ) -> Bool {
      if interaction == .invokeDefaultAction {
        props.onLinkPress(["url": URL.absoluteString])
      }
      return true
    }

    func gestureRecognizer(
      _ gestureRecognizer: UIGestureRecognizer,
      shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer
    ) -> Bool {
      true
    }
  }
}

/// UITextView that reports a content-sized intrinsic height so SwiftUI layout
/// does not give it a single-line default.
private final class SelectableTextKitView: UITextView {
  override var intrinsicContentSize: CGSize {
    let width = bounds.width > 0 ? bounds.width : UIView.layoutFittingExpandedSize.width
    return sizeThatFits(CGSize(width: width, height: .greatestFiniteMagnitude))
  }
}
