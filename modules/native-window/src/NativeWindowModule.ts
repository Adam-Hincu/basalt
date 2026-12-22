import { NativeModule, requireNativeModule } from "expo";

declare class NativeWindowModule extends NativeModule<{}> {
  /** Radius of the physical display's corners. Null before iOS 26. */
  getDisplayCornerRadius(): Promise<number | null>;
  /** Unlike React Native's `Keyboard.dismiss`, also works for SwiftUI fields. */
  dismissKeyboard(): Promise<void>;
}

export default requireNativeModule<NativeWindowModule>("NativeWindow");
