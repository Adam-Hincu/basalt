import ExpoModulesCore
import ExpoUI
import SwiftUI

enum TitleDisplayMode: String, Enumerable {
  case automatic
  case inline
  case large

  func toNative() -> NavigationBarItem.TitleDisplayMode {
    switch self {
    case .automatic: return .automatic
    case .inline: return .inline
    case .large: return .large
    }
  }
}

enum ToolbarTitleDisplayModeOption: String, Enumerable {
  case automatic
  case inline
  case large
  case inlineLarge
}

enum VisibilityOption: String, Enumerable {
  case automatic
  case visible
  case hidden

  func toNative() -> Visibility {
    switch self {
    case .automatic: return .automatic
    case .visible: return .visible
    case .hidden: return .hidden
    }
  }
}

enum ToolbarItemPlacementOption: String, Enumerable {
  case automatic
  case principal
  case status
  case primaryAction
  case confirmationAction
  case cancellationAction
  case destructiveAction
  case navigationBarLeading
  case navigationBarTrailing
  case topBarLeading
  case topBarTrailing
  case bottomBar
  case keyboard

  func toNative() -> ToolbarItemPlacement {
    switch self {
    case .automatic: return .automatic
    case .principal: return .principal
    case .status:
#if os(macOS)
      return .status
#else
      return .automatic
#endif
    case .primaryAction: return .primaryAction
    case .confirmationAction: return .confirmationAction
    case .cancellationAction: return .cancellationAction
    case .destructiveAction: return .destructiveAction
    case .navigationBarLeading: return .navigationBarLeading
    case .navigationBarTrailing: return .navigationBarTrailing
    case .topBarLeading: return .topBarLeading
    case .topBarTrailing: return .topBarTrailing
    case .bottomBar: return .bottomBar
    case .keyboard:
#if os(iOS)
      return .keyboard
#else
      return .automatic
#endif
    }
  }
}

enum ToolbarRoleOption: String, Enumerable {
  case automatic
  case navigationStack
  case browser
  case editor

  func toNative() -> ToolbarRole {
    switch self {
    case .automatic: return .automatic
    case .navigationStack: return .navigationStack
    case .browser: return .browser
    case .editor: return .editor
    }
  }
}

enum ColorSchemeOption: String, Enumerable {
  case light
  case dark

  func toNative() -> ColorScheme {
    switch self {
    case .light: return .light
    case .dark: return .dark
    }
  }
}

enum ToolbarBarKind: String, Enumerable {
  case navigationBar
  case tabBar
  case bottomBar

  func toNative() -> SwiftUI.ToolbarPlacement {
    switch self {
    case .navigationBar: return .navigationBar
    case .tabBar: return .tabBar
    case .bottomBar: return .bottomBar
    }
  }
}

struct NavigationChrome {
  var title: String?
  var titleDisplayMode: TitleDisplayMode?
  var toolbarTitleDisplayMode: ToolbarTitleDisplayModeOption?
  var backButtonHidden: Bool?
  var toolbarVisibility: VisibilityOption?
  var toolbarBackgroundVisibility: VisibilityOption?
  var toolbarBackground: Color?
  var toolbarColorScheme: ColorSchemeOption?
  var toolbarRole: ToolbarRoleOption?
  var toolbarBar: ToolbarBarKind?
}

func unwrapExpoView<T: ExpoSwiftUI.View>(_ child: any ExpoSwiftUI.AnyChild, as type: T.Type) -> T? {
  if let view = child as? T {
    return view
  }
  if let wrapper = child as? ExpoSwiftUI.ViewWrapper {
    return wrapper.getWrappedView() as? T
  }
  return nil
}
