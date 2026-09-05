const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

config.resolver.platforms = ["ios", "native"];
config.resolver.sourceExts.push("md");
config.resolver.assetExts = config.resolver.assetExts.filter(
  (ext) => ext !== "md",
);
config.transformer.babelTransformerPath = require.resolve(
  "./metro.transformer.js",
);

module.exports = config;
