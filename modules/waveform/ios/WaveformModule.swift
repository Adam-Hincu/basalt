import ExpoModulesCore
import ExpoUI

public class WaveformModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Waveform")

    ExpoUIView(WaveformView.self)
  }
}
