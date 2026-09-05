const upstream = require("@expo/metro-config/babel-transformer");

function transform(args) {
  if (args.filename.endsWith(".md")) {
    return upstream.transform({
      ...args,
      filename: `${args.filename}.js`,
      src: `module.exports = ${JSON.stringify(args.src)};`,
    });
  }

  return upstream.transform(args);
}

module.exports.transform = transform;
module.exports.getCacheKey = upstream.getCacheKey;
