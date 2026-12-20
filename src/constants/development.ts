/**
 * In-app development tools (toolbar entry and dev-tools screen). On in debug
 * builds, and in release builds made with `EXPO_PUBLIC_DEV_TOOLS=1` (preview
 * and simulator test builds). Off in production.
 */
export const DEVELOPMENT_MODE = __DEV__ || process.env.EXPO_PUBLIC_DEV_TOOLS === "1";
