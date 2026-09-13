const { withInfoPlist } = require("expo/config-plugins");

const TASK_IDENTIFIER = "$(PRODUCT_BUNDLE_IDENTIFIER).task.*";

function withContinuedProcessing(config) {
  return withInfoPlist(config, (config) => {
    const plist = config.modResults;
    const identifiers = uniqueStrings(plist.BGTaskSchedulerPermittedIdentifiers);
    identifiers.add(TASK_IDENTIFIER);
    plist.BGTaskSchedulerPermittedIdentifiers = [...identifiers];

    const modes = uniqueStrings(plist.UIBackgroundModes);
    modes.add("processing");
    plist.UIBackgroundModes = [...modes];
    return config;
  });
}

function uniqueStrings(value) {
  return new Set(Array.isArray(value) ? value.filter((item) => typeof item === "string") : []);
}

module.exports = withContinuedProcessing;
