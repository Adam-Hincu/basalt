import { NativeModule, requireNativeModule } from 'expo';

declare class NavigationStackModule extends NativeModule<{}> {}

export default requireNativeModule<NavigationStackModule>('NavigationStack');
