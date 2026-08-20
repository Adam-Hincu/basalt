import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "assets", "app-icon");
const iconPackageDir = path.join(outDir, "basalt.icon");
const iconAssetsDir = path.join(iconPackageDir, "Assets");
const logosDir = path.join(root, "assets", "icons", "logos", "basalt");

const ICON_SIZE = 1024;
const ICON_PADDING = 0.14;
const SPLASH_LOGO_SIZE = 512;

const logos = {
  lightShaded: path.join(logosDir, "basalt-light-shaded.svg"),
  darkFlat: path.join(logosDir, "basalt-dark-flat.svg"),
  lightFlat: path.join(logosDir, "basalt-light-flat.svg"),
};

async function renderLogoOnCanvas(svgPath, canvasSize, { grayscale = false } = {}) {
  const logoSize = Math.round(canvasSize * (1 - ICON_PADDING * 2));

  let logo = sharp(svgPath).resize(logoSize, logoSize, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });

  if (grayscale) {
    logo = logo.grayscale();
  }

  const logoBuffer = await logo.png().toBuffer();

  return sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: logoBuffer, gravity: "center" }])
    .png()
    .toBuffer();
}

async function writeAsset(filename, buffer) {
  const target = path.join(outDir, filename);
  await sharp(buffer).png().toFile(target);
  console.log(`Wrote ${path.relative(root, target)}`);
}

async function writeIconPackageAsset(filename, buffer) {
  const target = path.join(iconAssetsDir, filename);
  await sharp(buffer).png().toFile(target);
  console.log(`Wrote ${path.relative(root, target)}`);
}

function copySvgToIconPackage() {
  const source = logos.lightShaded;
  const target = path.join(iconAssetsDir, "basalt-light-shaded.svg");
  fs.copyFileSync(source, target);
  console.log(`Wrote ${path.relative(root, target)}`);
}

function writeIconJson() {
  const iconJson = {
    "fill-specializations": [
      {
        value: { solid: "extended-srgb:0.00000,0.00000,0.00000,1.00000" },
      },
      {
        appearance: "dark",
        value: { solid: "extended-srgb:0.00000,0.00000,0.00000,1.00000" },
      },
    ],
    groups: [
      {
        name: "Basalt",
        layers: [
          {
            name: "Mark",
            "image-name": "basalt-light-shaded.svg",
            glass: true,
            "image-name-specializations": [
              {
                appearance: "tinted",
                value: "basalt-light-shaded-tinted.png",
              },
            ],
          },
        ],
        shadow: { kind: "neutral", opacity: 0.35 },
        specular: true,
        translucency: { enabled: true, value: 0.15 },
      },
    ],
    "supported-platforms": { squares: ["iOS"] },
  };

  const target = path.join(iconPackageDir, "icon.json");
  fs.writeFileSync(target, `${JSON.stringify(iconJson, null, 2)}\n`);
  console.log(`Wrote ${path.relative(root, target)}`);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(iconAssetsDir, { recursive: true });

  const icon = await renderLogoOnCanvas(logos.lightShaded, ICON_SIZE);
  const iconTinted = await renderLogoOnCanvas(logos.lightShaded, ICON_SIZE, {
    grayscale: true,
  });
  const splashLight = await renderLogoOnCanvas(logos.darkFlat, SPLASH_LOGO_SIZE);
  const splashDark = await renderLogoOnCanvas(logos.lightFlat, SPLASH_LOGO_SIZE);

  await writeAsset("icon.png", icon);
  await writeAsset("icon-tinted.png", iconTinted);
  await writeAsset("splash-logo-light.png", splashLight);
  await writeAsset("splash-logo-dark.png", splashDark);

  copySvgToIconPackage();
  await writeIconPackageAsset(
    "basalt-light-shaded-tinted.png",
    await renderLogoOnCanvas(logos.lightShaded, ICON_SIZE, { grayscale: true }),
  );
  writeIconJson();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
