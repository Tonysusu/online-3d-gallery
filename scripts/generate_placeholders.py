#!/usr/bin/env python3
"""
Generate tasteful, blank museum-grade placeholder artwork textures (xuan paper / warm linen canvas)
for all 20 slots in src/data/exhibits.json so the 3D gallery can be previewed cleanly before
real artwork photographs arrive.
"""

import json
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "src" / "data" / "exhibits.json"
WALL_DIR = ROOT / "public" / "artworks" / "wall"
FULL_DIR = ROOT / "public" / "artworks" / "full"

WALL_DIR.mkdir(parents=True, exist_ok=True)
FULL_DIR.mkdir(parents=True, exist_ok=True)

MOUNT_LABELS = {
    "vertical_scroll": "CALLIGRAPHY SCROLL",
    "horizontal_scroll": "HORIZONTAL SCROLL",
    "wood_frame": "FRAMED PAINTING",
    "gallery_panel": "GALLERY PANEL",
}


def load_font(size: int):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_paper_canvas(width: int, height: int, is_calligraphy: bool, seed: int) -> Image.Image:
    rng = random.Random(seed)
    # Warm xuan paper tone for calligraphy, soft museum linen tone for paintings
    base = (244, 238, 224) if is_calligraphy else (238, 234, 226)
    img = Image.new("RGB", (width, height), base)
    draw = ImageDraw.Draw(img)

    # Subtle paper fiber / linen weave speckles
    step = max(3, min(width, height) // 220)
    for _ in range(int(width * height / (step * step * 10))):
        x = rng.randint(0, width - 1)
        y = rng.randint(0, height - 1)
        delta = rng.randint(-9, 6)
        c = tuple(max(0, min(255, ch + delta)) for ch in base)
        if is_calligraphy:
            draw.line([(x, y), (x + rng.randint(-8, 8), y + rng.randint(-2, 2))], fill=c, width=1)
        else:
            draw.point((x, y), fill=c)

    # Gentle edge vignette for tactile depth
    margin = int(min(width, height) * 0.055)
    inner_border = (212, 200, 178) if is_calligraphy else (202, 194, 180)
    draw.rectangle(
        [margin, margin, width - margin, height - margin],
        outline=inner_border,
        width=max(2, min(width, height) // 320),
    )
    inner_margin = int(margin * 1.35)
    draw.rectangle(
        [inner_margin, inner_margin, width - inner_margin, height - inner_margin],
        outline=(226, 217, 200),
        width=1,
    )

    # Minimal corner ornaments
    corner_len = int(min(width, height) * 0.03)
    accent = (168, 146, 114)
    for cx, cy, dx, dy in [
        (margin, margin, 1, 1),
        (width - margin, margin, -1, 1),
        (margin, height - margin, 1, -1),
        (width - margin, height - margin, -1, -1),
    ]:
        draw.line([(cx, cy), (cx + dx * corner_len, cy)], fill=accent, width=2)
        draw.line([(cx, cy), (cx, cy + dy * corner_len)], fill=accent, width=2)

    return img


def render_placeholder(exhibit: dict, max_dim: int) -> Image.Image:
    w_m = exhibit["widthM"]
    h_m = exhibit["heightM"]
    if w_m >= h_m:
        w = max_dim
        h = max(320, int(round(max_dim * (h_m / w_m))))
    else:
        h = max_dim
        w = max(320, int(round(max_dim * (w_m / h_m))))

    is_calligraphy = exhibit["category"] == "書法"
    img = make_paper_canvas(w, h, is_calligraphy, seed=1000 + exhibit["slot"])
    draw = ImageDraw.Draw(img)

    slot_str = f"NO. {exhibit['slot']:02d}"
    mount_str = MOUNT_LABELS.get(exhibit["mountType"], "ARTWORK SLOT")
    dim_str = f"{w_m:.2f}m x {h_m:.2f}m"

    base_unit = min(w, h)
    font_num = load_font(max(24, int(base_unit * 0.11)))
    font_sub = load_font(max(14, int(base_unit * 0.042)))
    font_small = load_font(max(12, int(base_unit * 0.034)))

    ink_main = (72, 62, 52)
    ink_muted = (138, 126, 110)

    # Center text cleanly
    cx, cy = w // 2, h // 2
    draw.text((cx, cy - int(base_unit * 0.09)), slot_str, fill=ink_main, font=font_num, anchor="mm")
    draw.text((cx, cy + int(base_unit * 0.03)), mount_str, fill=ink_muted, font=font_sub, anchor="mm")
    draw.text((cx, cy + int(base_unit * 0.10)), f"RESERVED  |  {dim_str}", fill=ink_muted, font=font_small, anchor="mm")

    # Small vermilion seal square (traditional gallery mark) in lower-left inner corner
    seal_size = max(24, int(base_unit * 0.055))
    sx = int(w * 0.12)
    sy = int(h * 0.86) - seal_size
    seal_color = (166, 54, 42)
    draw.rectangle([sx, sy, sx + seal_size, sy + seal_size], outline=seal_color, width=max(2, seal_size // 14))
    inset = max(4, seal_size // 5)
    draw.line([(sx + inset, sy + seal_size // 2), (sx + seal_size - inset, sy + seal_size // 2)], fill=seal_color, width=max(1, seal_size // 18))
    draw.line([(sx + seal_size // 2, sy + inset), (sx + seal_size // 2, sy + seal_size - inset)], fill=seal_color, width=max(1, seal_size // 18))

    return img


def main():
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    for ex in data["exhibits"]:
        slot = ex["slot"]
        wall_img = render_placeholder(ex, max_dim=800)
        full_img = render_placeholder(ex, max_dim=1400)

        wall_path = WALL_DIR / f"work_{slot:02d}.webp"
        full_path = FULL_DIR / f"work_{slot:02d}.webp"
        wall_img.save(wall_path, "WEBP", quality=86, method=4)
        full_img.save(full_path, "WEBP", quality=90, method=4)

    print(f"Generated {len(data['exhibits'])} placeholder pairs in public/artworks/{{wall,full}}/")


if __name__ == "__main__":
    main()
