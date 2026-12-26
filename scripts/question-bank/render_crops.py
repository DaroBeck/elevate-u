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
import re
from collections import Counter
import sys

import pymupdf
from PIL import Image, ImageChops, ImageDraw
from crop_quality import possible_clipped_edges

ZOOM = 2.0


class Pages:
    def __init__(self):
        self.docs, self.cache, self.lines, self.draws, self.marks = {}, {}, {}, {}, {}

    def page(self, path, pno):
        if path not in self.docs:
            self.docs[path] = pymupdf.open(path)
        return self.docs[path][pno]

    def furniture(self, path, pno):
        if (path, pno) not in self.marks:
            self.marks[path, pno] = furniture(self.page(path, pno))
        return self.marks[path, pno]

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
        # ...or a page frame's grey rule running (nearly) the strip's full width
        grey = sum(1 for x in range(0, w, 4) if px[x, y] < 200)
        return dark > 0.6 * (w / 4) or grey > 0.9 * (w / 4)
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
    # (a page frame's sides, running down the strip's outer edges, are not content)
    side = int(0.015 * img.width)
    box = diff.crop((side, 0, img.width - side, img.height)).getbbox()
    if not box or box[3] - box[1] < 22 * ZOOM / 2 and box[2] - box[0] < 60 * ZOOM or box[3] - box[1] <= 6 * ZOOM:
        return None                     # nothing, or only a stray question number
    pad = int(5 * ZOOM)
    return img.crop((0, max(0, box[1] - pad), img.width, min(img.height, box[3] + pad)))


PAPER_CODE = re.compile(r"\d{4}/\d{2}/")


def barcode(text):
    """Whether a tiny line of "text" is really a barcode: a run of control and accented characters."""
    return len(text) >= 8 and sum(ord(c) < 32 or ord(c) > 126 for c in text) > len(text) / 2


def footer_line(r, text, H):
    """A Cambridge page's footer: the © line, the paper's code, "[Turn over", a barcode."""
    return r.y0 > 0.9 * H and bool(FOOTER.search(text) or "Turn over" in text or PAPER_CODE.match(text)
                                   or (r.height < 9 and barcode(text)))


def furniture(page):
    """What a Cambridge page prints around its questions: the footer and, from 2024, marks
    for the scanners (corner brackets, a black square, lines of barcode set as text)."""
    W, H = page.rect.width, page.rect.height
    found = []
    for d in page.get_drawings():
        r = d["rect"]
        corner = (r.y0 < 0.04 * H or r.y1 > 0.96 * H) and (r.x0 < 0.07 * W or r.x1 > 0.93 * W)
        if corner and min(r.width, r.height) < 2 and 15 < max(r.width, r.height) < 25:
            pen = d.get("width") or 0       # (a heavy stroke reaches past its path)
            found.append(r + (-pen, -pen, pen, pen))
        if r.y1 < 0.08 * H and r.x0 > 0.88 * W and 8 < r.width < 20 and 8 < r.height < 20:
            found.append(r)
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            r = pymupdf.Rect(l["bbox"])
            text = "".join(sp["text"] for sp in l["spans"]).strip()
            if text and (footer_line(r, text, H) or (r.y1 < 0.13 * H and r.height < 9 and barcode(text))):
                found.append(r)
    return found


def widen(pages, path, pno, image, box):
    """A Cambridge figure's labels and table borders can sit outside the usual margins: take
    them in, but not the "do not write" strip down the edge of the page."""
    left, top, right, bottom = box
    page = pages.page(path, pno)
    lo, hi = 12 * ZOOM, image.width - 12 * ZOOM
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            if "DO NOT WRITE" in "".join(sp["text"] for sp in l["spans"]):
                x0, x1 = l["bbox"][0], l["bbox"][2]
                if x0 > page.rect.width / 2:
                    hi = min(hi, (x0 - 8) * ZOOM)
                else:
                    lo = max(lo, (x1 + 8) * ZOOM)
    lo, hi = int(lo), int(hi)
    ink = image.crop((lo, top, hi, bottom)).convert("L").point(lambda v: 255 if v < 160 else 0).getbbox()
    if ink:
        if lo + ink[0] < left:
            left = max(lo, lo + ink[0] - int(9 * ZOOM))
        if lo + ink[2] > right:
            right = min(hi, lo + ink[2] + int(9 * ZOOM))
    return left, top, right, bottom


def strip(pages, path, region, kind, cambridge=False):
    """cambridge: a Cambridge question paper, which has no page frames or page bars. Looking
    for them cuts into the question: a large graph is taken for a frame, a table's border
    for a bar."""
    pno, top, bottom = region
    page = pages.image(path, pno)
    W, H = page.size
    if kind == "scheme":
        left, right = 0.04 * W, 0.96 * W
    else:
        # QP_RIGHT: Pearson frames its pages with a box at 0.94 of the width
        left, right = 0.06 * W, float(os.environ.get("QP_RIGHT", 0.95)) * W
        frame = page_frame(pages, path, pno) if os.environ.get("QP_FRAME") and not cambridge else None
        if frame:                                   # inside the page's drawn frame, wherever it sits
            left, right = (frame[0] + 3) * ZOOM, (frame[1] - 3) * ZOOM
    box = (int(left), int(max(0, top * ZOOM)), int(right), int(min(H, bottom * ZOOM)))
    if box[3] - box[1] < 6:
        return None
    if cambridge:
        marks = pages.furniture(path, pno)
        if marks:                                   # paint them out, wherever the strip ends
            page = page.copy()
            for r in marks:
                ImageDraw.Draw(page).rectangle(
                    [r.x0 * ZOOM - 2, r.y0 * ZOOM - 2, r.x1 * ZOOM + 2, r.y1 * ZOOM + 2], fill="white")
        box = widen(pages, path, pno, page, box)
    # Mark-scheme tables have full-width rules that are not page bars.
    return trim(page.crop(box), bars=kind != "scheme" and not cambridge)


FOOTER = re.compile(r"\*P\d{4,}[A-Z0-9]*\*|^Turn over$|^©|^END OF QUESTION PAPER$|^Turn over for the next question$|^END OF QUESTIONS$")


def edges(pages, path, region, kind, cambridge=False):
    """A strip's top and bottom moved off anything they would slice: a question strip
    stops above the page's footer (Pearson's barcode and page number, "Turn over",
    the copyright line), and an edge that would show only a sliver of a line beyond it
    moves to leave that line out."""
    pno, top, bottom = region
    page = pages.docs.setdefault(path, pymupdf.open(path))[pno]
    M = page.rotation_matrix
    W, H = page.rect.width, page.rect.height
    cache = pages.lines
    if (path, pno) not in cache:
        found = []
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                r = pymupdf.Rect(l["bbox"]) * M
                text = "".join(sp["text"] for sp in l["spans"]).strip()
                if text and r.height < 40 and r.width < 0.98 * W:
                    found.append((r, text))
        cache[path, pno] = found
    lines = cache[path, pno]
    if cambridge:   # the footer is painted out of the picture, so it neither limits nor slices it
        lines = [(r, t) for r, t in lines if not footer_line(r, t, H)]
    if kind == "scheme":
        # Pearson's registered-office line at the foot of a mark scheme's last page
        foot = [r.y0 for r, t in lines if r.y0 > 0.8 * H and t.startswith("Pearson Education Limited")]
        if foot and min(foot) < bottom:
            bottom = min(foot) - 2
    if kind != "scheme":
        foot = [r.y0 for r, t in lines if r.y0 > 0.85 * H and FOOTER.search(t)]
        # WJEC's footer: a barcode drawn as thin bars, under a rule
        draws = pages.draws.get((path, pno))
        if draws is None:
            draws = pages.draws[path, pno] = [d["rect"] * M for d in page.get_drawings()]
        bars = [r for r in draws if r.y0 > 0.86 * H and r.width < 4 and 10 < r.height < 60]
        # a barcode's bars all share one top edge (a mark box's sides beside an answer do not)
        tops = Counter(round(r.y0) for r in bars)
        # (not on Cambridge's pages, where it is a table's column borders that match)
        if tops and tops.most_common(1)[0][1] >= 8 and not cambridge:
            y = tops.most_common(1)[0][0] - 0.5
            rules = [r.y0 for r in draws if y - 25 <= r.y0 < y and r.height < 2.5 and r.width > 0.5 * W]
            foot.append(min(rules + [y]))
        # ocr_split stops a page that a question runs on from at 91.5% of its height. Cambridge's
        # footer is lower, so a table's last rows or a figure's caption can lie below that.
        if cambridge and abs(region[2] - 0.915 * H) < 0.5:
            pics = [pymupdf.Rect(i["bbox"]) * M for i in page.get_image_info()]
            rest = [r.y1 for r, t in lines if top <= r.y0 < 0.94 * H and bottom < r.y1 <= 0.955 * H and r.height >= 7]
            rest += [r.y1 for r in draws + pics
                     if r.y0 >= top and bottom < r.y1 <= 0.945 * H and 0.1 * W < r.x1 and r.x0 < 0.9 * W]
            if rest:
                bottom = max(rest) + 1
        if foot and min(foot) < bottom:
            bottom = min(bottom, min(foot) - 2)
        # The paper's end, or a page left blank, is not part of any question
        end = [r.y0 for r, t in lines if re.fullmatch(r"END OF (THE )?(PAPER|QUESTIONS|EXAMINATION)|BLANK PAGE", t.strip(" .").upper())]
        if cambridge:       # nor is the publisher's notice after a paper's last question, or the rule above it
            notice = [r.y0 for r, t in lines if t.startswith("Permission to reproduce")]
            end += notice + [r.y0 for r, t in lines if t.upper().startswith("TURN OVER FOR QUESTION")]
            end += [d.y0 for d in draws if d.height < 2 and d.width > 0.7 * W and any(0 <= n - d.y0 < 25 for n in notice)]
        if any(re.fullmatch(r"BLANK PAGE", t.strip(" .").upper()) for r, t in lines):
            return top, top
        if cambridge:       # (a strip that starts on the notice holds no question at all)
            end = [y for y in end if y > top - 8]
        if end and top - (8 if cambridge else 0) < min(end) < bottom:
            bottom = max(top, min(end) - 2) if cambridge else min(end) - 2
        # A running header (a centred page number, the paper's code, "Examiner only",
        # a black bar) at the top of the page is not part of any question.
        HEADER = r"\d{1,2}|\(?\d{4}[A-Z0-9]{2,4}(-\d+)?\)?|Examiner(\s+only)?|only"
        # Cambridge's page number is right at the top: a centred number further down is a figure's
        # label, and starting below it loses the question's opening.
        depth = 0.08 if cambridge else 0.13
        head = [r.y1 for r, t in lines if r.y1 < depth * H and re.fullmatch(HEADER, t) and (
            not t.isdigit() or abs((r.x0 + r.x1) / 2 - W / 2) < 0.1 * W) and "Examiner" not in t and t != "only"]
        if cambridge:
            # From 2024: a barcode set in a font of its own (its "text" is control characters)
            # and a black scanning square in the corner, where they reach into the strip.
            # Cambridge has no header bars.
            marks = [r for r, t in lines if r.y1 < 0.13 * H and r.height < 9 and barcode(t)]
            marks += [r for r in draws if r.y1 < 0.08 * H and r.x0 > 0.88 * W and 8 < r.width < 20 and 8 < r.height < 20]
            head += [r.y1 for r in marks if r.y1 > top]
        else:
            head += [r.y1 for r in draws if r.y1 < 0.1 * H and r.width > 0.5 * W and r.height > 4]
        if head and top < max(head) + 1:
            top = max(head) + 1
        # A strip at the top of a page with nothing in it but the running header
        # ("Examiner only") holds no question: leave it empty.
        if top < 0.15 * H and bottom < 0.2 * H:
            pics = [pymupdf.Rect(i["bbox"]) * M for i in page.get_image_info()]
            real = [r for r, t in lines if r.y0 >= top - 1 and r.y1 <= bottom + 1 and not re.fullmatch(HEADER, t)]
            real += [r for r in pics + draws if r.y0 >= top - 1 and r.y1 <= bottom + 1 and r.height > 6 and r.width > 6]
            if not real:
                return top, top
        # The previous question's "(Total for Question 9 = 11 marks)" at the top of a strip
        total = [r.y1 for r, t in lines if re.fullmatch(r"\(Total for Question \d+ = \d+ marks?\)", t)
                 and top - 4 <= r.y0 < top + 30 and r.y1 < bottom]
        if total:
            top = max(total) + 1
        # The bottom of the line above (a part label sitting a little high) poking in at the top
        poke = [r.y1 for r, t in lines if r.y0 < top - 2 and top < r.y1 - 0.2 * r.height <= top + 6]
        if poke:
            top = max(poke) + 0.5
        # A marks label ("[2]") cut through by the bottom edge: take all of it in
        cut = [r.y1 for r, t in lines if re.search(r"\[\d{1,2}\]$", t) and r.y0 + 0.3 * r.height < bottom < r.y1 - 0.2 * r.height]
        if cut:
            bottom = max(cut) + 1
    # A sliver of the next line (its first few points) under the bottom edge, or of the
    # line before over the top edge, is left out. Deeper cuts are left alone: a tall
    # formula's box reaches well past its own line.
    # A line's box has blank padding over and under its letters (about a fifth).
    def inside(r):          # a piece of a formula on a line above (a denominator, a limit)
        return any(q.y0 < r.y0 - 3 and q.y1 > r.y0 + 0.5 * r.height for q, _ in lines)
    sliced = [r.y0 for r, t in lines if r.y0 + 1 < bottom <= r.y0 + 0.22 * r.height + 4
              and r.y0 > top + 8 and not inside(r)]       # (a line the strip starts on is its own)
    if sliced:
        bottom = min(sliced) - 1
    # A formula on the strip's own lines (a fraction, an integral) can hang below its edge:
    # the strip reaches down to take it in.
    if kind != "scheme":
        hang = [r.y1 for r, t in lines if top - 2 <= r.y0 < bottom - 5 and bottom < r.y1 <= bottom + 20]
        # ...unless that would take in the top of the next line (the next part's label)
        if hang and not any(bottom - 3 <= r.y0 < max(hang) for r, t in lines):
            bottom = max(hang) + 1
    for r, t in sorted(lines, key=lambda lt: lt[0].y0) if kind == "scheme" else ():
        ink = r.y1 - 0.22 * r.height    # (a question strip starts at its label: leave its top)
        if ink - 4 <= top < ink:
            top = r.y1 + 1
    return top, bottom


def page_frame(pages, path, pno):
    """(x0, x1) of a box drawn round the page's text area, if there is one (Pearson's papers)."""
    page = pages.docs.setdefault(path, pymupdf.open(path))[pno]
    W, H = page.rect.width, page.rect.height
    drawings = page.get_drawings()
    # on the page: the Sample Assessment Materials also carry boxes drawn off it (9MA0 specimens)
    boxes = [d["rect"] for d in drawings if d["rect"].height > 0.6 * H and d["rect"].width > 0.7 * W
             and d["rect"].x0 > -2 and d["rect"].x1 < W + 2]
    if boxes:
        return (boxes[0].x0, boxes[0].x1)
    # AQA draws the frame as four separate rules: its two tall sides.
    sides = sorted(d["rect"].x0 for d in drawings if d["rect"].height > 0.6 * H and d["rect"].width < 3)
    if len(sides) >= 2 and sides[-1] - sides[0] > 0.7 * W:
        return (sides[0], sides[-1])
    return None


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


def place(pages, path, src, region, kind, rev, cambridge=False):
    """A strip's region after edges(), and the key that names its image."""
    top, bottom = edges(pages, path, region, kind, cambridge)
    if (round(top, 1), round(bottom, 1)) != (round(region[1], 1), round(region[2], 1)):
        rev += f"|edges {top:.1f} {bottom:.1f}"       # a new key: the old image stays as it was
        region = [region[0], top, bottom]
    return region, hashlib.sha1((f"{src}|{region[0]}|{region[1]:.1f}|{region[2]:.1f}" + rev).encode()).hexdigest()[:16]


def place_cambridge(pages, path, src, region, kind, rev):
    """A Cambridge question strip. The bank was first drawn with the other boards' clean-ups,
    which cut into tables, figures and opening lines. A strip that comes out the same without
    them keeps its name; one that differs is named anew, so no stored image is overwritten."""
    old_region, old_key = place(pages, path, src, region, kind, rev)
    new_region, new_key = place(pages, path, src, region, kind, rev + "|whole", cambridge=True)
    old = strip(pages, path, old_region, kind)
    new = strip(pages, path, new_region, kind, cambridge=True)
    same = (old is None and new is None) or (
        old is not None and new is not None and old.size == new.size and old.tobytes() == new.tobytes())
    return new_region, old_key if same else new_key


def main(parts_path, out_dir, prefix):
    parts = json.load(open(parts_path))
    papers = {p["qp"]: p for p in json.load(open(os.environ.get("PAPERS", "qb/papers.json")))}
    os.makedirs(out_dir, exist_ok=True)
    pages = Pages()
    made = 0
    edge_checks = {}
    cambridge = prefix.rsplit("/", 1)[-1].startswith("cambridge-")
    for n, part in enumerate(parts):
        paper = papers[part["qp"]]
        part["cropQuality"] = []
        for field, kind, path, src in (("stemRegions", "stem", paper["qp_file"], paper["qp"]),
                                       ("ownRegions", "own", paper["qp_file"], paper["qp"]),
                                       ("schemeRegions", "scheme", paper["ms_file"], paper["ms"]),
                                       ("insertRegions", "insert", paper.get("insert_file"), paper.get("insert"))):
            out = []
            answer = kind == "scheme" and part.get("format") == "multiple-choice"
            for region in part.get(field, []):
                redrawn = paper.get("redrawn") if kind in ("stem", "own") else None
                rev = f"|{redrawn['rev']}" if redrawn and region[0] in redrawn["pages"] else ""
                whole = cambridge and kind != "scheme"
                # (Cambridge's names include "|frame": the bank was first drawn with QP_FRAME set)
                if (os.environ.get("QP_FRAME") or cambridge) and kind != "scheme":
                    rev += "|frame"
                if whole:
                    region, key = place_cambridge(pages, path, src, region, kind, rev)
                else:
                    region, key = place(pages, path, src, region, kind, ("|answer" if answer else "") + rev)
                file = os.path.join(out_dir, key + ".webp")
                size_file = file + ".size"
                img = None
                if os.path.exists(size_file):
                    w, h = map(int, open(size_file).read().split())
                    if os.environ.get("RECHECK"):
                        # Trimming changed since the image was made: if it now comes out
                        # differently, it gets a key of its own (the old image stays as it was).
                        img = strip(pages, path, region, kind, whole)
                        if img is not None and answer:
                            head = header_region(pages, path, region[0])
                            img = answer_crop(head and strip(pages, path, head, kind), img)
                        if img is not None and img.size == (w, h):
                            img = None
                        else:
                            key = hashlib.sha1((key + "|trim2").encode()).hexdigest()[:16]
                            file = os.path.join(out_dir, key + ".webp")
                            size_file = file + ".size"
                            if img is None:
                                continue
                            img.save(file, "WEBP", quality=78, method=6)
                            w, h = img.size
                            open(size_file, "w").write(f"{w} {h}")
                            made += 1
                else:
                    img = strip(pages, path, region, kind, whole)
                    if img is None:
                        continue
                    if answer:
                        head = header_region(pages, path, region[0])
                        img = answer_crop(head and strip(pages, path, head, kind), img)
                    img.save(file, "WEBP", quality=78, method=6)
                    w, h = img.size
                    open(size_file, "w").write(f"{w} {h}")
                    made += 1
                if kind in ("stem", "own", "insert") and os.path.exists(file):
                    if key not in edge_checks:
                        with Image.open(file) as saved:
                            edge_checks[key] = possible_clipped_edges(saved)
                    part["cropQuality"].extend(f"{key} {edge}" for edge in edge_checks[key])
                out.append([f"{prefix}/{key}.webp", w, h])
            part[kind] = out
        if n % 200 == 0:
            print(n, "parts,", made, "images", file=sys.stderr)
    json.dump(parts, open(parts_path, "w"), indent=1)
    print(made, "new images")


if __name__ == "__main__":
    main(*sys.argv[1:4])
