"""Render the page strips listed in a parts file (build_ocr_biology.py) to WebP.

    python3 render_crops.py parts.json out_dir prefix

Each strip (page, top, bottom) of a question paper or mark scheme is cut at
full text width, trimmed of white margins and saved once, named by a hash of
its source and coordinates. The parts file is rewritten with, for each
region list, the strips' keys and pixel sizes ("stem", "own", "scheme").
"""
import hashlib
import io
import json
import os
import sys

import pymupdf
from PIL import Image, ImageChops

ZOOM = 2.0


class Pages:
    def __init__(self):
        self.docs, self.cache = {}, {}

    def image(self, path, pno):
        key = (path, pno)
        if key not in self.cache:
            if len(self.cache) > 40:
                self.cache.clear()
            doc = self.docs.setdefault(path, pymupdf.open(path))
            pix = doc[pno].get_pixmap(matrix=pymupdf.Matrix(ZOOM, ZOOM), alpha=False)
            self.cache[key] = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
        return self.cache[key]


def drop_bars(img):
    """Cut OCR's full-width page bars (and anything past them) off the strip's edges."""
    g = img.convert("L")
    w, h = g.size
    px = g.load()
    def bar(y):
        dark = sum(1 for x in range(0, w, 4) if px[x, y] < 120)
        return dark > 0.6 * (w / 4)
    top, bottom = 0, h
    for y in range(min(h, int(30 * ZOOM))):
        if bar(y):
            top = y + 1
    for y in range(h - 1, max(-1, h - int(40 * ZOOM)), -1):
        if bar(y):
            bottom = y
    return img.crop((0, top, w, bottom)) if bottom - top > 4 else img


def trim(img, bars=True):
    """Crop white space above and below, keeping the full width (so strips line up)."""
    if bars:
        img = drop_bars(img)
    bg = Image.new("RGB", img.size, (255, 255, 255))
    diff = ImageChops.difference(img, bg).convert("L").point(lambda v: 255 if v > 24 else 0)
    box = diff.getbbox()
    if not box or box[3] - box[1] < 22 * ZOOM / 2 and box[2] - box[0] < 60 * ZOOM:
        return None                     # nothing, or only a stray question number
    pad = int(5 * ZOOM)
    return img.crop((0, max(0, box[1] - pad), img.width, min(img.height, box[3] + pad)))


def strip(pages, path, region, kind):
    pno, top, bottom = region
    page = pages.image(path, pno)
    W, H = page.size
    if kind == "scheme":
        left, right = 0.04 * W, 0.96 * W
    else:
        left, right = 0.06 * W, 0.95 * W
    box = (int(left), int(max(0, top * ZOOM)), int(right), int(min(H, bottom * ZOOM)))
    if box[3] - box[1] < 6:
        return None
    # Mark-scheme tables have full-width rules that are not page bars.
    return trim(page.crop(box), bars=kind != "scheme")


def main(parts_path, out_dir, prefix):
    parts = json.load(open(parts_path))
    papers = {p["qp"]: p for p in json.load(open(os.environ.get("PAPERS", "qb/papers.json")))}
    os.makedirs(out_dir, exist_ok=True)
    pages = Pages()
    made = 0
    for n, part in enumerate(parts):
        paper = papers[part["qp"]]
        for field, kind, path, src in (("stemRegions", "stem", paper["qp_file"], paper["qp"]),
                                       ("ownRegions", "own", paper["qp_file"], paper["qp"]),
                                       ("schemeRegions", "scheme", paper["ms_file"], paper["ms"]),
                                       ("insertRegions", "insert", paper.get("insert_file"), paper.get("insert"))):
            out = []
            for region in part.get(field, []):
                key = hashlib.sha1(f"{src}|{region[0]}|{region[1]:.1f}|{region[2]:.1f}".encode()).hexdigest()[:16]
                file = os.path.join(out_dir, key + ".webp")
                size_file = file + ".size"
                if os.path.exists(size_file):
                    w, h = map(int, open(size_file).read().split())
                else:
                    img = strip(pages, path, region, kind)
                    if img is None:
                        continue
                    img.save(file, "WEBP", quality=78, method=6)
                    w, h = img.size
                    open(size_file, "w").write(f"{w} {h}")
                    made += 1
                out.append([f"{prefix}/{key}.webp", w, h])
            part[kind] = out
        if n % 200 == 0:
            print(n, "parts,", made, "images", file=sys.stderr)
    json.dump(parts, open(parts_path, "w"), indent=1)
    print(made, "new images")


if __name__ == "__main__":
    main(*sys.argv[1:4])
