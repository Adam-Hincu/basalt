const { createRunOncePlugin, withInfoPlist } = require("expo/config-plugins");

const IDENTIFIER = "com.adamhincu.basalt.generate";

function withBackgroundWork(config) {
  return withInfoPlist(config, (config) => {
    if (!Array.isArray(config.modResults.UIBackgroundModes)) {
      config.modResults.UIBackgroundModes = [];
    }
    if (!config.modResults.UIBackgroundModes.includes("processing")) {
      config.modResults.UIBackgroundModes.push("processing");
    }
    if (!Array.isArray(config.modResults.BGTaskSchedulerPermittedIdentifiers)) {
      config.modResults.BGTaskSchedulerPermittedIdentifiers = [];
    }
    if (!config.modResults.BGTaskSchedulerPermittedIdentifiers.includes(IDENTIFIER)) {
      config.modResults.BGTaskSchedulerPermittedIdentifiers.push(IDENTIFIER);
    }
    return config;
  });
}

module.exports = createRunOncePlugin(withBackgroundWork, "background-work", "1.0.0");
