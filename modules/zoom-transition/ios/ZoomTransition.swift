import ExpoModulesCore
import ExpoUI
import SwiftUI

/// Namespaces by scope id. Expo UI keeps its own registry internal, so the
/// zoom modifiers look theirs up here.
@MainActor
final class ZoomTransitionRegistry {
  static let shared = ZoomTransitionRegistry()

  private var namespaces: [String: Namespace.ID] = [:]

  func set(_ namespace: Namespace.ID, for scope: String) {
    namespaces[scope] = namespace
  }

  func namespace(for scope: String) -> Namespace.ID? {
    namespaces[scope]
  }
}

final class ZoomTransitionScopeProps: ExpoSwiftUI.ViewProps {
  /// Not `id`: Expo turns that into `nativeID`, so it never gets here.
  @Field var scope: String = ""
}

/// Owns the namespace that ties a button to the sheet it opens.
struct ZoomTransitionScopeView: ExpoSwiftUI.View {
  @ObservedObject var props: ZoomTransitionScopeProps
  @Namespace private var namespace

  init(props: ZoomTransitionScopeProps) {
    self.props = props
  }

  var body: some View {
    // Registered while rendering, so the children find it straight away. Never
    // removed: a screen pushed on top makes this one disappear, and the button
    // still needs its namespace when it comes back.
    ZoomTransitionRegistry.shared.set(namespace, for: props.scope)

    return Children()
  }
}

/// The view a sheet grows out of and shrinks back into. iOS 18 and later.
struct ZoomTransitionSourceModifier: ViewModifier, Record {
  @Field var scope: String = ""

  func body(content: Content) -> some View {
    if #available(iOS 18.0, tvOS 18.0, *),
      let namespace = ZoomTransitionRegistry.shared.namespace(for: scope) {
      content.matchedTransitionSource(id: scope, in: namespace)
    } else {
      content
    }
  }
}

/// Goes on the sheet's content. Without a source it slides up as usual.
struct ZoomTransitionModifier: ViewModifier, Record {
  @Field var scope: String = ""

  func body(content: Content) -> some View {
    if #available(iOS 18.0, tvOS 18.0, *),
      let namespace = ZoomTransitionRegistry.shared.namespace(for: scope) {
      content.navigationTransition(.zoom(sourceID: scope, in: namespace))
    } else {
      content
    }
  }
}
