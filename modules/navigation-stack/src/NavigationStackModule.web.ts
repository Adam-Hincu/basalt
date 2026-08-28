import { registerWebModule, NativeModule } from 'expo';

// NavigationStackModule is not available on the web platform.
class NavigationStackModule extends NativeModule<{}> {}

export default registerWebModule(NavigationStackModule, 'NavigationStackModule');
