"""Render the page strips listed in a parts file (build_ocr_biology.py) to WebP.

    python3 render_crops.py parts.json out_dir prefix

Each strip (page, top, bottom) of a question paper or mark scheme is cut at
full text width, trimmed of white margins and saved once, named by a hash of
its source and coordinates. The parts file is rewritten with, for each
region list, the strips' keys and pixel sizes ("stem", "own", "scheme").
A multiple-choice answer's scheme strip gets the table's header row above it
and is cut after its last filled column (answer_crop). Strips on a page that
redraw_figures.py changed (the paper's "redrawn" pages) get a key of their own.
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
        # QP_RIGHT: Pearson frames its pages with a box at 0.94 of the width
        left, right = 0.06 * W, float(os.environ.get("QP_RIGHT", 0.95)) * W
        frame = page_frame(pages, path, pno) if os.environ.get("QP_FRAME") else None
        if frame:                                   # inside the page's drawn frame, wherever it sits
            left, right = (frame[0] + 3) * ZOOM, (frame[1] - 3) * ZOOM
    box = (int(left), int(max(0, top * ZOOM)), int(right), int(min(H, bottom * ZOOM)))
    if box[3] - box[1] < 6:
        return None
    # Mark-scheme tables have full-width rules that are not page bars.
    return trim(page.crop(box), bars=kind != "scheme")


def page_frame(pages, path, pno):
    """(x0, x1) of a box drawn round the page's text area, if there is one (Pearson's papers)."""
    page = pages.docs.setdefault(path, pymupdf.open(path))[pno]
    W, H = page.rect.width, page.rect.height
    boxes = [d["rect"] for d in page.get_drawings() if d["rect"].height > 0.6 * H and d["rect"].width > 0.7 * W]
    return (boxes[0].x0, boxes[0].x1) if boxes else None


def rule_ys(page):
    """y of a page's long horizontal rules, in its displayed orientation."""
    M = page.rotation_matrix
    W = (page.rect * M).width
    ys = []
    for d in page.get_drawings():
        for it in d["items"]:
            if it[0] == "l":
                a, b = it[1] * M, it[2] * M
                if abs(a.y - b.y) < 1 and abs(a.x - b.x) > 0.25 * W:
                    ys.append(a.y)
            elif it[0] == "re":
                r = it[1] * M
                if r.height < 2.5 and r.width > 0.25 * W:
                    ys.append(r.y0)
    return sorted(ys)


def header_region(pages, path, pno):
    """The mark-scheme table's header row ("Question  Answer  Marks  Guidance") on a page."""
    page = pages.docs.setdefault(path, pymupdf.open(path))[pno]
    M = page.rotation_matrix
    words = [(pymupdf.Rect(w[:4]) * M, w[4]) for w in page.get_text("words")]
    for r, text in words:
        if text == "Question" and any(t == "Answer" and abs(q.y0 - r.y0) < 4 for q, t in words):
            ys = rule_ys(page)
            above = [y for y in ys if r.y0 - 20 <= y <= r.y0]
            # The header ends at the rule above the first row's label, in the
            # question column (other header cells can run to two lines).
            labels = [q.y0 for q, t in words if q.y0 > r.y1 - 2.5 and abs(q.y0 - r.y0) > 3 and q.x0 < r.x1 + 8]
            first = min(labels) if labels else r.y1 + 25
            below = [y for y in ys if r.y1 <= y <= first]
            bottom = max(below) + 1.5 if below else first - 2
            return (pno, min(r.y0 - 2.5, (max(above) if above else r.y0 - 3) - 1), bottom)
    return None


def answer_crop(header, row):
    """A multiple-choice answer: the table's header row over the answer's row,
    cut after the last column that has anything in it, so it reads at a
    useful size instead of as a thin full-width strip."""
    if header is not None:
        w = max(header.width, row.width)
        img = Image.new("RGB", (w, header.height + row.height), (255, 255, 255))
        img.paste(header, (0, 0)); img.paste(row, (0, header.height))
        row_top = header.height
    else:
        img, row_top = row, 0
    g = img.convert("L"); px = g.load(); W, H = g.size
    rh = H - row_top
    def dark(x, y0, y1):
        return sum(1 for y in range(y0, y1) if px[x, y] < 140)
    # Columns of the table: vertical rules run (nearly) the full height.
    lines = [x for x in range(W) if dark(x, 0, H) > 0.8 * H]
    # Leave out the table's horizontal rules: rows of pixels that are mostly dark.
    rules = {y for y in range(row_top, H) if sum(1 for x in range(0, W, 3) if px[x, y] < 140) > 0.5 * W / 3}
    keep = [y for y in range(row_top, H) if all(abs(y - r) > 1 for r in rules)]
    line_set = set(lines)
    text = [x for x in range(W) if x not in line_set and all(abs(x - l) > 2 for l in lines if abs(x - l) < 4)
            and any(px[x, y] < 140 for y in keep)]
    if not text:
        return img
    right = next((x for x in lines if x > max(text)), max(text) + 8)
    left = max(0, min([x for x in lines] + [min(text)]) - 2)
    return img.crop((left, 0, min(W, right + 3), H))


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
            answer = kind == "scheme" and part.get("format") == "multiple-choice"
            for region in part.get(field, []):
                redrawn = paper.get("redrawn") if kind in ("stem", "own") else None
                rev = f"|{redrawn['rev']}" if redrawn and region[0] in redrawn["pages"] else ""
                if os.environ.get("QP_FRAME") and kind != "scheme":
                    rev += "|frame"
                key = hashlib.sha1((f"{src}|{region[0]}|{region[1]:.1f}|{region[2]:.1f}" + ("|answer" if answer else "") + rev).encode()).hexdigest()[:16]
                file = os.path.join(out_dir, key + ".webp")
                size_file = file + ".size"
                if os.path.exists(size_file):
                    w, h = map(int, open(size_file).read().split())
                else:
                    img = strip(pages, path, region, kind)
                    if img is None:
                        continue
                    if answer:
                        head = header_region(pages, path, region[0])
                        img = answer_crop(head and strip(pages, path, head, kind), img)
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
