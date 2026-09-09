import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Resvg } from "@resvg/resvg-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const splashDir = join(root, "assets", "splash-screen");
const logoDir = join(root, "assets", "logo");

// Supersample for crisp edges with soft anti-aliasing, then downscale to 1024.
const OUTPUT_SIZE = 1024;
const RENDER_WIDTH = OUTPUT_SIZE * 4;

function renderSplash(svgPath, outputPath) {
  const svg = readFileSync(svgPath, "utf8");
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: RENDER_WIDTH },
    background: "rgba(0,0,0,0)",
  });
  const rendered = resvg.render();
  const png = rendered.asPng();

  return sharp(png)
    .resize(OUTPUT_SIZE, OUTPUT_SIZE, {
      kernel: sharp.kernel.lanczos3,
    })
    .png()
    .toBuffer()
    .then((optimized) => {
      writeFileSync(outputPath, optimized);
      return {
        outputPath,
        width: OUTPUT_SIZE,
        height: OUTPUT_SIZE,
        bytes: optimized.length,
      };
    });
}

const results = await Promise.all([
  renderSplash(
    join(logoDir, "basalt-dark.svg"),
    join(splashDir, "basalt-dark.png"),
  ),
  renderSplash(
    join(logoDir, "basalt-light.svg"),
    join(splashDir, "basalt-light.png"),
  ),
]);

for (const result of results) {
  console.log(
    `${result.outputPath}: ${result.width}x${result.height}, ${result.bytes} bytes`,
  );
}
