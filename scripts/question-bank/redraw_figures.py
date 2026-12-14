"""Redraw figures that OCR removed from published papers for copyright.

    python3 redraw_figures.py papers.json out_dir

Some published question papers carry a grey or black box with "Item removed
due to third party copyright restrictions" where a graph, table or
micrograph was in the live exam. For each such figure listed in FIGURES,
this writes a copy of the paper to out_dir with the box replaced by a
figure drawn here from what the question and its mark scheme need (the
same data, curves or answer), plus a small caption saying it is redrawn.
papers.json is rewritten so those papers' qp_file points at the copy, and
their "redrawn" field lists the changed pages; render_crops.py then gives
strips on those pages new keys, so the old images are never reused.
"""
import json
import math
import os
import sys

import pymupdf

REV = "redrawn-1"
BLACK = (0, 0, 0)
GREY = (0.45, 0.45, 0.45)
FONT = "helv"
CAPTION = "Figure redrawn by ElevateU: OCR removed the original for copyright."


def text(page, x, y, s, size=9, align="left", color=BLACK, font=FONT, rotate=0):
    """Draw s with its baseline at y, aligned on x."""
    w = pymupdf.get_text_length(s, fontname=font, fontsize=size)
    if rotate:
        page.insert_text((x, y), s, fontsize=size, fontname=font, color=color, rotate=rotate)
        return
    if align == "center":
        x -= w / 2
    elif align == "right":
        x -= w
    page.insert_text((x, y), s, fontsize=size, fontname=font, color=color)


def caption(page, box):
    text(page, box.x1, box.y1 - 2, CAPTION, size=6.5, align="right", color=GREY, font="helv")


class Axes:
    """A plain exam-style graph: axes, ticks, grid and data lines."""

    def __init__(self, page, box, xr, yr, xstep, ystep, xlabel, ylabel, xticks=True, yticks=True):
        self.page, self.xr, self.yr = page, xr, yr
        self.plot = pymupdf.Rect(box.x0 + 58, box.y0 + 10, box.x1 - 16, box.y1 - 40)
        p = self.plot
        shape = page.new_shape()
        # Light grid, as on exam graph paper.
        for i in range(int(round((xr[1] - xr[0]) / xstep)) + 1):
            x = self.x(xr[0] + i * xstep)
            shape.draw_line((x, p.y0), (x, p.y1))
        for i in range(int(round((yr[1] - yr[0]) / ystep)) + 1):
            y = self.y(yr[0] + i * ystep)
            shape.draw_line((p.x0, y), (p.x1, y))
        shape.finish(color=(0.82, 0.82, 0.82), width=0.4, closePath=False)
        shape.draw_line((p.x0, p.y0), (p.x0, p.y1))
        shape.draw_line((p.x0, p.y1), (p.x1, p.y1))
        shape.finish(color=BLACK, width=0.9, closePath=False)
        shape.commit()
        if xticks:
            for i in range(int(round((xr[1] - xr[0]) / xstep)) + 1):
                v = xr[0] + i * xstep
                text(page, self.x(v), p.y1 + 11, fmt(v), size=8, align="center")
        if yticks:
            for i in range(int(round((yr[1] - yr[0]) / ystep)) + 1):
                v = yr[0] + i * ystep
                text(page, p.x0 - 4, self.y(v) + 3, fmt(v), size=8, align="right")
        text(page, (p.x0 + p.x1) / 2, p.y1 + 25, xlabel, size=9, align="center")
        w = pymupdf.get_text_length(ylabel, fontname=FONT, fontsize=9)
        page.insert_text((box.x0 + 14, (p.y0 + p.y1) / 2 + w / 2), ylabel, fontsize=9, fontname=FONT, rotate=90)

    def x(self, v):
        return self.plot.x0 + (v - self.xr[0]) / (self.xr[1] - self.xr[0]) * self.plot.width

    def y(self, v):
        return self.plot.y1 - (v - self.yr[0]) / (self.yr[1] - self.yr[0]) * self.plot.height

    def line(self, pts, width=1.3, dashes=None, marker=False):
        shape = self.page.new_shape()
        xy = [pymupdf.Point(self.x(a), self.y(b)) for a, b in pts]
        shape.draw_polyline(xy)
        shape.finish(color=BLACK, width=width, dashes=dashes, closePath=False)
        if marker:
            for p in xy[:: marker if isinstance(marker, int) and marker > 1 else 1]:
                shape.draw_rect(pymupdf.Rect(p.x - 1.8, p.y - 1.8, p.x + 1.8, p.y + 1.8))
            shape.finish(color=BLACK, fill=BLACK, width=0.5)
        shape.commit()


def fmt(v):
    return str(int(v)) if float(v).is_integer() else f"{v:g}"


def gas_exchange(page, box):
    """H420/01 June 2025 Q9: oxygen uptake and carbon dioxide output of an
    athlete against work rate. Both rise with work rate (answer C); CO2
    output climbs more steeply above about 300 W but never falls, so
    option B stays wrong."""
    ax = Axes(page, box, (0, 400), (0, 5), 50, 0.5, "Work rate / W",
              "Rate of gas exchange / dm³ min⁻¹")
    o2 = [(w, 0.55 + 0.0095 * w) for w in range(0, 401, 25)]
    co2 = [(w, 0.45 + 0.0085 * w + (0.000045 * (w - 250) ** 2 if w > 250 else 0)) for w in range(0, 401, 25)]
    ax.line(o2, marker=True)
    ax.line(co2, dashes="[4 2] 0", marker=False)
    # Key, top left inside the plot.
    k = ax.plot
    shape = page.new_shape()
    shape.draw_rect(pymupdf.Rect(k.x0 + 6, k.y0 + 2, k.x0 + 148, k.y0 + 31))
    shape.finish(color=BLACK, fill=(1, 1, 1), width=0.5)
    shape.draw_line((k.x0 + 12, k.y0 + 10), (k.x0 + 36, k.y0 + 10))
    shape.finish(color=BLACK, width=1.3, closePath=False)
    shape.draw_rect(pymupdf.Rect(k.x0 + 22.2, k.y0 + 8.2, k.x0 + 25.8, k.y0 + 11.8))
    shape.finish(color=BLACK, fill=BLACK)
    shape.draw_line((k.x0 + 12, k.y0 + 24), (k.x0 + 36, k.y0 + 24))
    shape.finish(color=BLACK, width=1.3, dashes="[4 2] 0", closePath=False)
    shape.commit()
    text(page, k.x0 + 42, k.y0 + 13, "oxygen uptake", size=8)
    text(page, k.x0 + 42, k.y0 + 27, "carbon dioxide output", size=8)
    caption(page, box)


def rf_table(page, box):
    """H020/02 June 2025 Q1(b): Rf values of known carbohydrates. The
    unknown is 4.34 / 8.50 = 0.51, which the mark scheme names as
    fructose; the other values are spread so no other sugar is close."""
    rows = [("Carbohydrate", "Rf value"), ("Lactose", "0.24"), ("Sucrose", "0.33"),
            ("Glucose", "0.42"), ("Fructose", "0.51"), ("Ribose", "0.62")]
    w0, w1, h = 120, 80, 17
    x0, y0 = box.x0 + 19, box.y0 + 4
    shape = page.new_shape()
    for i in range(len(rows) + 1):
        shape.draw_line((x0, y0 + i * h), (x0 + w0 + w1, y0 + i * h))
    for x in (x0, x0 + w0, x0 + w0 + w1):
        shape.draw_line((x, y0), (x, y0 + len(rows) * h))
    shape.finish(color=BLACK, width=0.7, closePath=False)
    shape.commit()
    for i, (a, b) in enumerate(rows):
        font = "hebo" if i == 0 else FONT
        text(page, x0 + w0 / 2, y0 + i * h + 12, a, size=9.5, align="center", font=font)
        text(page, x0 + w0 + w1 / 2, y0 + i * h + 12, b, size=9.5, align="center", font=font)
    caption(page, box)


def diffusion(page, box):
    """H020/02 June 2024 Q3(a): rate of uptake against concentration for two
    methods of diffusion. Method 2 rises then levels off as the carrier or
    channel proteins saturate (facilitated diffusion, the mark scheme's
    answer); method 1 keeps rising in proportion (simple diffusion)."""
    ax = Axes(page, box, (0, 10), (0, 10), 1, 1, "Concentration of particles outside the membrane / arbitrary units",
              "Rate of uptake / arbitrary units", xticks=True, yticks=True)
    m1 = [(c / 4, 0.85 * c / 4) for c in range(0, 41)]
    m2 = [(c / 4, 6.2 * (1 - math.exp(-0.55 * c / 4))) for c in range(0, 41)]
    ax.line(m1)
    ax.line(m2)
    text(page, ax.x(9.3) - 6, ax.y(8.5), "Method 1", size=9, align="right")
    text(page, ax.x(8.0), ax.y(6.1) + 14, "Method 2", size=9)
    caption(page, box)


def blood_cells(page, box):
    """H420/01 June 2019 Q4-5: a light micrograph of two kinds of blood cell,
    P and Q. The mark scheme's answer is C: P is an erythrocyte and Q a
    neutrophil. Drawn as a stained blood smear, with P and Q's existing
    label lines extended to the cells."""
    shape = page.new_shape()
    shape.draw_rect(box)
    shape.finish(color=None, fill=(0.93, 0.93, 0.93))
    shape.commit()

    def rbc(cx, cy, r):
        s = page.new_shape()
        s.draw_circle((cx, cy), r)
        s.finish(color=(0.55, 0.55, 0.55), fill=(0.72, 0.72, 0.72), width=0.8)
        s.draw_circle((cx, cy), r * 0.45)
        s.finish(color=None, fill=(0.85, 0.85, 0.85))
        s.commit()

    # Background red cells, clear of the two labelled cells.
    for cx, cy, r in [(100, 140, 17), (138, 128, 16), (122, 172, 17), (95, 210, 16), (140, 250, 17),
                      (104, 298, 16), (176, 300, 17), (196, 140, 16), (232, 128, 17), (176, 196, 16),
                      (226, 260, 16), (260, 304, 17), (300, 290, 16), (275, 128, 16), (318, 133, 16),
                      (162, 232, 16), (214, 182, 15)]:
        rbc(cx, cy, r)
    # P: the erythrocyte at the end of P's label line.
    rbc(398, 150, 18)
    # Q: a neutrophil, larger, with pale granular cytoplasm and a nucleus of 3 lobes.
    cx, cy = 352, 228
    s = page.new_shape()
    s.draw_circle((cx, cy), 31)
    s.finish(color=(0.5, 0.5, 0.5), fill=(0.83, 0.83, 0.83), width=0.8)
    s.commit()
    s = page.new_shape()
    for k in range(70):
        a, d = k * 2.399963, 27 * math.sqrt((k + 0.5) / 70)
        x, y = cx + d * math.cos(a), cy + d * math.sin(a)
        s.draw_circle((x, y), 0.7)
    s.finish(color=None, fill=(0.66, 0.66, 0.66))
    s.commit()
    # Lobes joined by thin strands of chromatin.
    lobes = [(-14, -5, 8.5), (0, 9, 9), (14, -6, 8)]
    s = page.new_shape()
    for (ax_, ay, _), (bx, by, _) in zip(lobes, lobes[1:]):
        s.draw_line((cx + ax_, cy + ay), (cx + bx, cy + by))
    s.finish(color=(0.25, 0.25, 0.25), width=3.2, closePath=False)
    for dx, dy, r in lobes:
        s.draw_oval(pymupdf.Rect(cx + dx - r, cy + dy - r * 0.8, cx + dx + r, cy + dy + r * 0.8))
    s.finish(color=None, fill=(0.25, 0.25, 0.25))
    s.commit()
    # Extend the printed label lines (just right of the box) to the cells.
    s = page.new_shape()
    s.draw_line((box.x1 + 4, 150.5), (398 + 18, 150.5))
    s.draw_line((box.x1 + 4, 223.5), (cx + 31, 223.5))
    s.finish(color=BLACK, width=0.6, closePath=False)
    s.commit()
    text(page, box.x0 + 4, box.y1 - 4, "Drawing of a stained blood smear", size=6.5, color=GREY)
    caption(page, box)


# (code, session, page index, figure). The box is the drawing OCR left in
# place of the figure; the notice is the text inside it.
FIGURES = [
    ("H420/01", "June 2025", 4, gas_exchange),
    ("H420/01", "June 2019", 3, blood_cells),
    ("H020/02", "June 2025", 1, rf_table),
    ("H020/02", "June 2024", 8, diffusion),
]


def removal_box(page):
    """The drawn box under OCR's "Item removed" notice."""
    notes = [b for b in page.get_text("blocks") if "Item removed" in b[4] or "copyright restrictions" in b[4]]
    if not notes:
        return None
    nb = pymupdf.Rect(notes[0][:4])
    boxes = [d["rect"] for d in page.get_drawings()
             if d["rect"].width > 100 and d["rect"].height > 40 and d["rect"].intersects(nb)]
    return max(boxes, key=lambda r: r.width * r.height) if boxes else None


def main(papers_path, out_dir):
    papers = json.load(open(papers_path))
    os.makedirs(out_dir, exist_ok=True)
    for code, session, pno, draw in FIGURES:
        paper = next(p for p in papers if p["code"] == code and p["session"] == session)
        src = paper.get("qp_original") or paper["qp_file"]
        doc = pymupdf.open(src)
        page = doc[pno]
        box = removal_box(page)
        if box is None:
            sys.exit(f"{code} {session}: no removal notice on page {pno + 1}")
        # Take the notice text and the box out, then draw the figure.
        page.add_redact_annot(box + (-1, -2, 1, 1), fill=(1, 1, 1))
        page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_REMOVE_IF_COVERED)
        draw(page, box)
        out = os.path.join(out_dir, os.path.basename(src))
        doc.save(out, garbage=3, deflate=True)
        paper["qp_original"] = src
        paper["qp_file"] = out
        paper["redrawn"] = {"rev": REV, "pages": sorted(set(paper.get("redrawn", {}).get("pages", [])) | {pno})}
        print(code, session, "page", pno + 1, "->", out)
    json.dump(papers, open(papers_path, "w"), indent=1)


if __name__ == "__main__":
    main(*sys.argv[1:3])
