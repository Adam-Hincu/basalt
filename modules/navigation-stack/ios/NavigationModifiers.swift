import ExpoModulesCore
import ExpoUI
import SwiftUI

struct NavigationTitleModifier: ViewModifier, Record {
  @Field var title: String = ""

  func body(content: Content) -> some View {
    content.navigationTitle(title)
  }
}

struct NavigationBarTitleDisplayModeModifier: ViewModifier, Record {
  @Field var displayMode: TitleDisplayMode = .automatic

  func body(content: Content) -> some View {
    content.navigationBarTitleDisplayMode(displayMode.toNative())
  }
}

struct ToolbarTitleDisplayModeModifier: ViewModifier, Record {
  @Field var displayMode: ToolbarTitleDisplayModeOption = .automatic

  func body(content: Content) -> some View {
    if #available(iOS 17.0, tvOS 17.0, *) {
      switch displayMode {
      case .automatic:
        content.toolbarTitleDisplayMode(.automatic)
      case .inline:
        content.toolbarTitleDisplayMode(.inline)
      case .large:
        content.toolbarTitleDisplayMode(.large)
      case .inlineLarge:
        content.toolbarTitleDisplayMode(.inlineLarge)
      }
    } else {
      content
    }
  }
}

struct NavigationBarBackButtonHiddenModifier: ViewModifier, Record {
  @Field var hidden: Bool = true

  func body(content: Content) -> some View {
    content.navigationBarBackButtonHidden(hidden)
  }
}

struct ToolbarVisibilityModifier: ViewModifier, Record {
  @Field var visibility: VisibilityOption = .automatic
  @Field var bar: ToolbarBarKind = .navigationBar

  func body(content: Content) -> some View {
    content.toolbar(visibility.toNative(), for: bar.toNative())
  }
}

struct ToolbarBackgroundVisibilityModifier: ViewModifier, Record {
  @Field var visibility: VisibilityOption = .automatic
  @Field var bar: ToolbarBarKind = .navigationBar

  func body(content: Content) -> some View {
    content.toolbarBackground(visibility.toNative(), for: bar.toNative())
  }
}

struct ToolbarBackgroundModifier: ViewModifier, Record {
  @Field var color: Color?
  @Field var bar: ToolbarBarKind = .navigationBar

  func body(content: Content) -> some View {
    if let color {
      content.toolbarBackground(color, for: bar.toNative())
    } else {
      content
    }
  }
}

struct ToolbarColorSchemeModifier: ViewModifier, Record {
  @Field var colorScheme: ColorSchemeOption?
  @Field var bar: ToolbarBarKind = .navigationBar

  func body(content: Content) -> some View {
    if let colorScheme {
      content.toolbarColorScheme(colorScheme.toNative(), for: bar.toNative())
    } else {
      content
    }
  }
}

struct ToolbarRoleModifier: ViewModifier, Record {
  @Field var role: ToolbarRoleOption = .automatic

  func body(content: Content) -> some View {
    content.toolbarRole(role.toNative())
  }
}

/// Turns off the fade the system draws under a bar, for a scroll view that has
/// one of its own. On the scroll view itself: UIKit's switch needs to find it, and
/// does not find one that SwiftUI adds later.
struct ScrollEdgeEffectHiddenModifier: ViewModifier, Record {
  @Field var hidden: Bool = true

  func body(content: Content) -> some View {
    #if !os(tvOS)
    if #available(iOS 26.0, *) {
      content.scrollEdgeEffectHidden(hidden, for: .top)
    } else {
      content
    }
    #else
    content
    #endif
  }
}

struct NavigationChromeModifier: ViewModifier {
  let chrome: NavigationChrome

  func body(content: Content) -> some View {
    var view = AnyView(content)
    let bar = (chrome.toolbarBar ?? .navigationBar).toNative()

    if let title = chrome.title {
      view = AnyView(view.navigationTitle(title))
    }
    if let titleDisplayMode = chrome.titleDisplayMode {
      view = AnyView(view.navigationBarTitleDisplayMode(titleDisplayMode.toNative()))
    }
    if let toolbarTitleDisplayMode = chrome.toolbarTitleDisplayMode {
      view = applyToolbarTitleDisplayMode(view, toolbarTitleDisplayMode)
    }
    if let backButtonHidden = chrome.backButtonHidden {
      view = AnyView(view.navigationBarBackButtonHidden(backButtonHidden))
    }
    if let toolbarVisibility = chrome.toolbarVisibility {
      view = AnyView(view.toolbar(toolbarVisibility.toNative(), for: bar))
    }
    if let toolbarBackgroundVisibility = chrome.toolbarBackgroundVisibility {
      view = AnyView(view.toolbarBackground(toolbarBackgroundVisibility.toNative(), for: bar))
    }
    if let toolbarBackground = chrome.toolbarBackground {
      view = AnyView(view.toolbarBackground(toolbarBackground, for: bar))
    }
    if let toolbarColorScheme = chrome.toolbarColorScheme {
      view = AnyView(view.toolbarColorScheme(toolbarColorScheme.toNative(), for: bar))
    }
    if let toolbarRole = chrome.toolbarRole {
      view = AnyView(view.toolbarRole(toolbarRole.toNative()))
    }

    return view
  }

  private func applyToolbarTitleDisplayMode(
    _ view: AnyView,
    _ displayMode: ToolbarTitleDisplayModeOption
  ) -> AnyView {
    if #available(iOS 17.0, tvOS 17.0, *) {
      switch displayMode {
      case .automatic:
        return AnyView(view.toolbarTitleDisplayMode(.automatic))
      case .inline:
        return AnyView(view.toolbarTitleDisplayMode(.inline))
      case .large:
        return AnyView(view.toolbarTitleDisplayMode(.large))
      case .inlineLarge:
        return AnyView(view.toolbarTitleDisplayMode(.inlineLarge))
      }
    }
    return view
  }
}
