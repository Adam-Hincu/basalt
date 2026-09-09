import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const splashDir = join(root, "assets", "splash-screen");
const logoDir = join(root, "assets", "logo");

// Native SVG canvas — 1:1 with the 1024 viewBox, lossless raster.
const RENDER_WIDTH = 1024;

function renderSplash(svgPath, outputPath) {
  const svg = readFileSync(svgPath, "utf8");
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: RENDER_WIDTH },
    background: "rgba(0,0,0,0)",
  });
  const rendered = resvg.render();
  const png = rendered.asPng();

  writeFileSync(outputPath, png);

  return {
    outputPath,
    width: rendered.width,
    height: rendered.height,
    bytes: png.length,
  };
}

const results = [
  renderSplash(
    join(logoDir, "basalt-dark.svg"),
    join(splashDir, "basalt-dark.png"),
  ),
  renderSplash(
    join(logoDir, "basalt-light.svg"),
    join(splashDir, "basalt-light.png"),
  ),
];

for (const result of results) {
  console.log(
    `${result.outputPath}: ${result.width}x${result.height}, ${result.bytes} bytes`,
  );
}
