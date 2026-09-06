import ExpoModulesCore
import ExpoUI

public class SelectableTextModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SelectableText")

    ExpoUIView(SelectableTextView.self)
  }
}
