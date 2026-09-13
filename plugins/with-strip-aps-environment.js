const { withEntitlementsPlist } = require("expo/config-plugins");

/**
 * expo-widgets 57.0.19 always writes `aps-environment` during prebuild, even
 * when `enablePushNotifications` is false. That forces Push Notifications onto
 * the App ID and breaks Ad Hoc signing (`development` vs `production`).
 * Strip it unless Live Activity push is explicitly enabled.
 */
module.exports = function withStripApsEnvironment(config) {
  const widgetsPlugin = (config.plugins ?? []).find(
    (plugin) =>
      Array.isArray(plugin) && plugin[0] === "expo-widgets" && plugin[1],
  );
  const enablePushNotifications = Boolean(widgetsPlugin?.[1]?.enablePushNotifications);
  if (enablePushNotifications) {
    return config;
  }

  return withEntitlementsPlist(config, (mod) => {
    delete mod.modResults["aps-environment"];
    return mod;
  });
};
