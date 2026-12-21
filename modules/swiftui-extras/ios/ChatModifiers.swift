import ExpoModulesCore
import ExpoUI
import SwiftUI
import UIKit

/// A tap anywhere in the view closes the keyboard. It runs alongside the
/// view's own gestures, so links, buttons and text selection keep working.
struct DismissKeyboardOnTapModifier: ViewModifier, Record {
  func body(content: Content) -> some View {
    content
      .contentShape(Rectangle())
      .simultaneousGesture(
        TapGesture().onEnded {
          UIApplication.shared.sendAction(
            #selector(UIResponder.resignFirstResponder),
            to: nil,
            from: nil,
            for: nil
          )
        }
      )
  }
}

/// Scrolls to the end each time `trigger` changes, and reports when the end
/// is more than `threshold` points away. iOS 18 and later.
struct ScrollToEndModifier: ViewModifier, Record {
  @Field var trigger: Int = 0
  @Field var threshold: Double = 0
  var eventDispatcher: EventDispatcher?

  init() {}

  init(from params: Dict, appContext: AppContext, eventDispatcher: EventDispatcher) throws {
    try self = .init(from: params, appContext: appContext)
    self.eventDispatcher = eventDispatcher
  }

  func body(content: Content) -> some View {
    if #available(iOS 18.0, tvOS 18.0, *) {
      ScrollToEndView(
        trigger: trigger,
        threshold: threshold,
        eventDispatcher: eventDispatcher
      ) {
        content
      }
    } else {
      content
    }
  }
}

@available(iOS 18.0, tvOS 18.0, *)
private struct ScrollToEndView<Content: View>: View {
  let trigger: Int
  let threshold: Double
  let eventDispatcher: EventDispatcher?
  let content: Content

  @State private var position = ScrollPosition(idType: String.self)

  init(
    trigger: Int,
    threshold: Double,
    eventDispatcher: EventDispatcher?,
    @ViewBuilder content: () -> Content
  ) {
    self.trigger = trigger
    self.threshold = threshold
    self.eventDispatcher = eventDispatcher
    self.content = content()
  }

  var body: some View {
    let limit = CGFloat(threshold)

    content
      .scrollPosition($position, anchor: nil)
      .onChange(of: trigger) {
        withAnimation {
          position.scrollTo(edge: .bottom)
        }
      }
      .onScrollGeometryChange(for: Bool.self) { geometry in
        // The bottom inset holds the keyboard while it shows.
        let end = geometry.contentSize.height + geometry.contentInsets.bottom
        let visible = geometry.contentOffset.y + geometry.containerSize.height
        return end - visible > limit
      } action: { [eventDispatcher] _, away in
        eventDispatcher?(["scrollToEnd": ["away": away]])
      }
  }
}
