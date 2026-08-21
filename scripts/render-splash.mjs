/**
 * Syncs AppIcon.icon assets from source logos and renders splash PNGs.
 * No padding or backgrounds — sizing is handled by icon.json scale and imageWidth.
 *
 * Usage: node scripts/render-splash.mjs
 */
import { copyFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const logoDir = join(root, "assets/icons/logos/basalt");
const appIconAssets = join(root, "assets/app-icon/AppIcon.icon/Assets");
const outDir = join(root, "assets/app-icon");

const SPLASH_SIZE = 538;

const variants = [
  { svg: "basalt-dark.svg", splash: "splash-light.png" },
  { svg: "basalt-light.svg", splash: "splash-dark.png" },
];

for (const { svg } of variants) {
  copyFileSync(join(logoDir, svg), join(appIconAssets, svg));
}

async function renderSplash(svgName, pngName) {
  const svg = readFileSync(join(logoDir, svgName));
  await sharp(svg, { density: 300 })
    .resize(SPLASH_SIZE, SPLASH_SIZE, { fit: "fill" })
    .png()
    .toFile(join(outDir, pngName));
}

for (const { svg, splash } of variants) {
  await renderSplash(svg, splash);
}

console.log("AppIcon assets synced and splash PNGs written to assets/app-icon/");
