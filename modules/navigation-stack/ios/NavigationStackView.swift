import ExpoModulesCore
import ExpoUI
import SwiftUI

protocol NavigationChromeFields: AnyObject {
  var title: String? { get }
  var titleDisplayMode: TitleDisplayMode? { get }
  var toolbarTitleDisplayMode: ToolbarTitleDisplayModeOption? { get }
  var backButtonHidden: Bool? { get }
  var toolbarVisibility: VisibilityOption? { get }
  var toolbarBackgroundVisibility: VisibilityOption? { get }
  var toolbarBackground: Color? { get }
  var toolbarColorScheme: ColorSchemeOption? { get }
  var toolbarRole: ToolbarRoleOption? { get }
  var toolbarBar: ToolbarBarKind? { get }
}

extension NavigationChromeFields {
  var chrome: NavigationChrome {
    NavigationChrome(
      title: title,
      titleDisplayMode: titleDisplayMode,
      toolbarTitleDisplayMode: toolbarTitleDisplayMode,
      backButtonHidden: backButtonHidden,
      toolbarVisibility: toolbarVisibility,
      toolbarBackgroundVisibility: toolbarBackgroundVisibility,
      toolbarBackground: toolbarBackground,
      toolbarColorScheme: toolbarColorScheme,
      toolbarRole: toolbarRole,
      toolbarBar: toolbarBar
    )
  }
}

func mergeChrome(_ primary: NavigationChrome, over fallback: NavigationChrome) -> NavigationChrome {
  NavigationChrome(
    title: primary.title ?? fallback.title,
    titleDisplayMode: primary.titleDisplayMode ?? fallback.titleDisplayMode,
    toolbarTitleDisplayMode: primary.toolbarTitleDisplayMode ?? fallback.toolbarTitleDisplayMode,
    backButtonHidden: primary.backButtonHidden ?? fallback.backButtonHidden,
    toolbarVisibility: primary.toolbarVisibility ?? fallback.toolbarVisibility,
    toolbarBackgroundVisibility: primary.toolbarBackgroundVisibility ?? fallback.toolbarBackgroundVisibility,
    toolbarBackground: primary.toolbarBackground ?? fallback.toolbarBackground,
    toolbarColorScheme: primary.toolbarColorScheme ?? fallback.toolbarColorScheme,
    toolbarRole: primary.toolbarRole ?? fallback.toolbarRole,
    toolbarBar: primary.toolbarBar ?? fallback.toolbarBar
  )
}

final class NavigationStackViewProps: UIBaseViewProps, NavigationChromeFields {
  @Field var title: String?
  @Field var titleDisplayMode: TitleDisplayMode?
  @Field var toolbarTitleDisplayMode: ToolbarTitleDisplayModeOption?
  @Field var backButtonHidden: Bool?
  @Field var toolbarVisibility: VisibilityOption?
  @Field var toolbarBackgroundVisibility: VisibilityOption?
  @Field var toolbarBackground: Color?
  @Field var toolbarColorScheme: ColorSchemeOption?
  @Field var toolbarRole: ToolbarRoleOption?
  @Field var toolbarBar: ToolbarBarKind?
}

struct NavigationStackView: ExpoSwiftUI.View {
  @ObservedObject var props: NavigationStackViewProps

  init(props: NavigationStackViewProps) {
    self.props = props
  }

  var body: some View {
    let toolbars = collectedToolbars().filter { !$0.view.props.hidden }
    NavigationStack {
      stackContentViews(contentChildren())
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .modifier(NavigationChromeModifier(chrome: resolvedChrome))
        .modifier(ToolbarItemsModifier(items: toolbars))
    }
  }

  @ViewBuilder
  private func stackContentViews(_ children: [any ExpoSwiftUI.AnyChild]) -> some View {
    if children.count == 1, let child = children.first {
      let view: any View = child.childView
      AnyView(view)
    } else {
      ForEach(children, id: \.id) { child in
        let view: any View = child.childView
        AnyView(view)
      }
    }
  }

  private func contentChildren() -> [any ExpoSwiftUI.AnyChild] {
    (props.children ?? []).filter { child in
      unwrapExpoView(child, as: NavigationHeaderView.self) == nil
        && unwrapExpoView(child, as: ToolbarItemView.self) == nil
    }
  }

  private func collectedToolbars() -> [CollectedToolbarItem] {
    var items: [CollectedToolbarItem] = []
    for child in props.children ?? [] {
      appendToolbar(from: child, into: &items)
      if let header = unwrapExpoView(child, as: NavigationHeaderView.self) {
        for grandchild in header.props.children ?? [] {
          appendToolbar(from: grandchild, into: &items)
        }
      }
    }
    return items
  }

  private func appendToolbar(
    from child: any ExpoSwiftUI.AnyChild,
    into items: inout [CollectedToolbarItem]
  ) {
    guard let toolbar = unwrapExpoView(child, as: ToolbarItemView.self) else {
      return
    }
    items.append(CollectedToolbarItem(id: child.id, view: toolbar))
  }

  private var resolvedChrome: NavigationChrome {
    let header = (props.children ?? []).compactMap { unwrapExpoView($0, as: NavigationHeaderView.self) }.first
    guard let header else {
      return props.chrome
    }
    return mergeChrome(header.props.chrome, over: props.chrome)
  }

}

struct ToolbarItemsModifier: ViewModifier {
  let items: [CollectedToolbarItem]

  func body(content: Content) -> some View {
    items.reduce(AnyView(content)) { view, item in
      AnyView(
        view.toolbar {
          ToolbarItem(id: item.toolbarId, placement: item.view.props.placement.toNative()) {
            toolbarLabelViews(item.view.props.children ?? [])
          }
        }
      )
    }
  }
}

@ViewBuilder
func toolbarLabelViews(_ children: [any ExpoSwiftUI.AnyChild]) -> some View {
  if children.count == 1, let child = children.first {
    let view: any View = child.childView
    AnyView(view)
  } else {
    HStack(spacing: 0) {
      ForEach(children, id: \.id) { child in
        let view: any View = child.childView
        AnyView(view)
      }
    }
  }
}

struct CollectedToolbarItem: Identifiable {
  let id: ObjectIdentifier
  let view: ToolbarItemView

  var toolbarId: String {
    view.props.itemId ?? String(describing: id)
  }
}

final class NavigationHeaderViewProps: ExpoSwiftUI.ViewProps, NavigationChromeFields {
  @Field var title: String?
  @Field var titleDisplayMode: TitleDisplayMode?
  @Field var toolbarTitleDisplayMode: ToolbarTitleDisplayModeOption?
  @Field var backButtonHidden: Bool?
  @Field var toolbarVisibility: VisibilityOption?
  @Field var toolbarBackgroundVisibility: VisibilityOption?
  @Field var toolbarBackground: Color?
  @Field var toolbarColorScheme: ColorSchemeOption?
  @Field var toolbarRole: ToolbarRoleOption?
  @Field var toolbarBar: ToolbarBarKind?
}

struct NavigationHeaderView: ExpoSwiftUI.View {
  @ObservedObject var props: NavigationHeaderViewProps

  init(props: NavigationHeaderViewProps) {
    self.props = props
  }

  var body: some View {
    EmptyView()
  }
}

final class ToolbarItemViewProps: ExpoSwiftUI.ViewProps {
  @Field var placement: ToolbarItemPlacementOption = .automatic
  @Field var itemId: String?
  @Field var hidden: Bool = false
}

struct ToolbarItemView: ExpoSwiftUI.View {
  @ObservedObject var props: ToolbarItemViewProps

  init(props: ToolbarItemViewProps) {
    self.props = props
  }

  var body: some View {
    EmptyView()
  }
}
