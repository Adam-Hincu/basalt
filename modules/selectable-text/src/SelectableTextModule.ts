import { NativeModule, requireNativeModule } from "expo";

declare class SelectableTextModule extends NativeModule<{}> {}

export default requireNativeModule<SelectableTextModule>("SelectableText");
