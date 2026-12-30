#!/usr/bin/env python3
"""
Batch image ingestion pipeline for real artwork photographs.

Usage:
  1. Place up to 20 images in raw_artworks/ (sorted naturally by filename, e.g., 01_xxx.jpg ... 20_xxx.png).
  2. Run: python3 scripts/prepare_images.py
  3. Automatically fixes EXIF rotation, outputs mobile-safe WebP textures (wall <= 1024px, full <= 2200px),
     infers aspect-accurate wall dimensions & suggested mount type, and updates src/data/exhibits.json.
"""

import json
import sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "raw_artworks"
MANIFEST = ROOT / "src" / "data" / "exhibits.json"
WALL_DIR = ROOT / "public" / "artworks" / "wall"
FULL_DIR = ROOT / "public" / "artworks" / "full"

SUPPORTED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}


def resize_max(img: Image.Image, max_side: int) -> Image.Image:
    w, h = img.size
    if max(w, h) <= max_side:
        return img.copy()
    scale = max_side / float(max(w, h))
    return img.resize((max(1, int(round(w * scale))), max(1, int(round(h * scale)))), Image.Resampling.LANCZOS)


def infer_wall_size_and_mount(w: int, h: int, current_mount: str) -> tuple[float, float, str]:
    aspect = w / float(h)
    if aspect <= 0.62:
        # Tall vertical scroll
        height_m = 1.92
        width_m = max(0.68, min(1.25, height_m * aspect))
        return round(width_m, 2), round(height_m, 2), "vertical_scroll"
    elif aspect >= 1.75:
        # Wide horizontal scroll
        width_m = 1.95
        height_m = max(0.65, min(1.15, width_m / aspect))
        return round(width_m, 2), round(height_m, 2), "horizontal_scroll"
    elif 0.88 <= aspect <= 1.14:
        # Near square (doufang / panel)
        side = 1.28
        return round(side * min(1.08, aspect), 2), round(side, 2), current_mount if current_mount in ("wood_frame", "gallery_panel") else "gallery_panel"
    elif aspect < 1.0:
        height_m = 1.58
        width_m = height_m * aspect
        return round(width_m, 2), round(height_m, 2), current_mount if current_mount in ("vertical_scroll", "wood_frame") else "wood_frame"
    else:
        width_m = 1.62
        height_m = width_m / aspect
        return round(width_m, 2), round(height_m, 2), "wood_frame"


def main():
    if not RAW_DIR.exists():
        print("raw_artworks/ directory not found. Create it and add artwork images first.")
        sys.exit(1)

    files = sorted(
        [p for p in RAW_DIR.iterdir() if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS],
        key=lambda p: p.name.lower(),
    )
    if not files:
        print("No supported image files found in raw_artworks/.")
        sys.exit(1)

    WALL_DIR.mkdir(parents=True, exist_ok=True)
    FULL_DIR.mkdir(parents=True, exist_ok=True)
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    exhibits = data["exhibits"]

    count = min(len(files), len(exhibits))
    print(f"Processing {count} artworks into WebP wall & full textures...")
    for idx in range(count):
        src = files[idx]
        ex = exhibits[idx]
        slot = ex["slot"]

        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            w, h = im.size
            wall_im = resize_max(im, 1024)
            full_im = resize_max(im, 2200)

            wall_im.save(WALL_DIR / f"work_{slot:02d}.webp", "WEBP", quality=84, method=4)
            full_im.save(FULL_DIR / f"work_{slot:02d}.webp", "WEBP", quality=90, method=4)

        wm, hm, suggested_mount = infer_wall_size_and_mount(w, h, ex["mountType"])
        ex["widthM"] = wm
        ex["heightM"] = hm
        ex["mountType"] = suggested_mount
        ex["isPlaceholder"] = False
        if ex["title"].startswith("展位 "):
            ex["title"] = src.stem
        print(f"  [{slot:02d}] {src.name} ({w}x{h}) -> {wm}m x {hm}m ({suggested_mount})")

    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Updated src/data/exhibits.json successfully.")


if __name__ == "__main__":
    main()
