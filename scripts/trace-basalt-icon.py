"""Trace the basalt logo bitmap into smooth SVG bezier paths."""

from __future__ import annotations

import subprocess
from pathlib import Path

import numpy as np
import potrace
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LOGO_DIR = ROOT / "assets" / "logo"
APP_ICON_DIR = ROOT / "assets" / "app-icon" / "AppIcon.icon" / "Assets"
VIEWBOX = 1024
PAD = 64


def curve_bounds(curve) -> tuple[float, float, float, float]:
    xs = [curve.start_point.x, *[seg.end_point.x for seg in curve.segments]]
    ys = [curve.start_point.y, *[seg.end_point.y for seg in curve.segments]]
    return min(xs), min(ys), max(xs), max(ys)


def is_canvas_curve(curve, width: int, height: int) -> bool:
    min_x, min_y, max_x, max_y = curve_bounds(curve)
    return (
        min_x <= 1
        and min_y <= 1
        and max_x >= width - 1
        and max_y >= height - 1
        and len(curve.segments) <= 4
    )


def curve_to_path(curve, offset_x: float = 0, offset_y: float = 0) -> str:
    start = curve.start_point
    parts = [f"M {start.x + offset_x:.4f},{start.y + offset_y:.4f}"]
    for segment in curve.segments:
        if segment.is_corner:
            parts.append(
                f"L {segment.c.x + offset_x:.4f},{segment.c.y + offset_y:.4f} "
                f"L {segment.end_point.x + offset_x:.4f},{segment.end_point.y + offset_y:.4f}"
            )
        else:
            parts.append(
                f"C {segment.c1.x + offset_x:.4f},{segment.c1.y + offset_y:.4f} "
                f"{segment.c2.x + offset_x:.4f},{segment.c2.y + offset_y:.4f} "
                f"{segment.end_point.x + offset_x:.4f},{segment.end_point.y + offset_y:.4f}"
            )
    parts.append("Z")
    return " ".join(parts)


def load_mask_from_svg(svg_path: Path) -> np.ndarray:
    script = f"""
const {{ Resvg }} = require("@resvg/resvg-js");
const fs = require("fs");
const svg = fs.readFileSync({repr(str(svg_path))});
const png = new Resvg(svg, {{
  fitTo: {{ mode: "width", value: {VIEWBOX} }},
  background: "rgba(0,0,0,0)",
}}).render().asPng();
fs.writeFileSync({repr(str(ROOT / "scripts" / ".trace-mask.png"))}, png);
"""
    subprocess.run(["node", "-e", script], cwd=ROOT, check=True)
    image = np.array(Image.open(ROOT / "scripts" / ".trace-mask.png").convert("RGBA"))
    return (image[:, :, 3] > 128) & np.all(image[:, :, :3] < 30, axis=2)


def mask_to_paths(mask: np.ndarray) -> str:
    padded = np.pad(mask.astype(bool), PAD, constant_values=False)
    height, width = padded.shape
    traced = potrace.Bitmap(padded).trace(
        turdsize=2,
        turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY,
        alphamax=1.0,
        opticurve=True,
        opttolerance=0.2,
    )
    paths = [
        curve_to_path(curve, -PAD, -PAD)
        for curve in traced.curves
        if not is_canvas_curve(curve, width, height)
    ]
    if len(paths) < 3:
        raise RuntimeError(f"Expected at least 3 traced subpaths, got {len(paths)}")
    return " ".join(paths)


def write_svgs(path_data: str) -> None:
    targets = {
        LOGO_DIR / "basalt-dark.svg": "#1C1C1C",
        LOGO_DIR / "basalt-light.svg": "#FFFFFF",
        APP_ICON_DIR / "basalt-white.svg": "#FFFFFF",
    }
    for target, fill in targets.items():
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{VIEWBOX}" height="{VIEWBOX}" '
            f'viewBox="0 0 {VIEWBOX} {VIEWBOX}" fill="{fill}">\n'
            f'  <path fill-rule="evenodd" d="{path_data}"/>\n'
            f"</svg>\n"
        )
        target.write_text(svg, encoding="utf-8")
        print(f"wrote {target} ({len(path_data)} chars)")


def main() -> None:
    source = LOGO_DIR / "basalt-dark.svg"
    mask = load_mask_from_svg(source)
    path_data = mask_to_paths(mask)
    write_svgs(path_data)
    (ROOT / "scripts" / ".trace-mask.png").unlink(missing_ok=True)


if __name__ == "__main__":
    main()
