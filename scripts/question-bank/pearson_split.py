"""Split a Pearson Edexcel question paper into answerable parts.

Pearson papers number questions in bold at the left margin, start parts with
"(a)" and "(i)" at the start of a line (not bold), and end each answerable part
with its marks in bold brackets, "(2)", at the right; each question closes with
"(Total for Question 3 = 9 marks)". The parts are assembled as for OCR papers
(ocr_split.assemble), and cut from the page with the same regions.
"""
import re

import pymupdf

from ocr_split import _spans, assemble, content_rects

ROMAN = {"i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"}
SKIP_PAGE = re.compile(r"BLANK PAGE|Periodic Table of Elements", re.I)
PART = re.compile(r"\*?\s*\(([a-h])\)\*?(?=\s|$)")
LATE_PART = re.compile(r"\*?\s*\(([i-n])\)\*?(?=\s|$)")
SUB = re.compile(r"\*?\s*\(([ivx]+)\)\*?(?=\s|$)")
TOTAL = re.compile(r"\(Total\s+for\s+Question\s+(\d+)\s*(?:=|is)\s*(\d+)\s*marks?\)", re.I)


# Marks printed so faintly on a picture-only page that OCR cannot read them:
# (paper, session) -> [(page index, label it follows, marks)].
FAINT_MARKS = {
    ("9CH0/01", "June 2018"): [(20, "ii", 3)],          # 9(c)(ii), "(3)" in grey
}


def page_spans(page, ocr=False):
    """The page's text spans, read by OCR when the page is only a picture
    (a few reprinted pages are). OCR knows no bold: every span counts as bold.
    ocr: the paper is a scan given a text layer (ocr_scan.py)."""
    if ocr:
        spans = [(t, b, True) for t, b, _ in _spans(page)]
        W = page.rect.width
        out = []
        for k, (t, b, bold) in enumerate(spans):
            if t == "(Total":                  # an OCR layer has words, not lines: join the total line
                line = [u for u, c, _ in spans[k:] if abs(c[1] - b[1]) < 4]
                t = " ".join(line)
            elif 0.75 * W < b[0] < 0.9 * W and len(t) <= 4 and not re.fullmatch(r"\(\d{1,2}\)", t):
                n = _read_bracket(page, *b)    # a garbled "(2)": read the ink again
                if n is not None:
                    t = f"({n})"
            out.append((t, b, bold))
        for t, b in _strip_marks(page):        # faint grey "(1)" the OCR layer missed
            if not any(re.fullmatch(r"\(\d{1,2}\)", u) and abs(c[1] - b[1]) < 6 and c[0] > 0.75 * W for u, c, _ in out):
                out.append((t, b, True))
        return out, True
    spans = list(_spans(page))
    if spans or not page.get_images():
        return spans, False
    tp = page.get_textpage_ocr(dpi=300, full=True)
    out = []
    for b in page.get_text("dict", textpage=tp)["blocks"]:
        for l in b.get("lines", []):
            for sp in l["spans"]:
                if (t := sp["text"].strip()):
                    out.append((t, sp["bbox"], True))
    return out, True


def _strip_marks(page):
    """Marks tokens "(n)" read from the ink of the column they are printed in (a scan)."""
    import subprocess, tempfile, os
    W, H = page.rect.width, page.rect.height
    clip = pymupdf.Rect(0.75 * W, 0.05 * H, 0.95 * W, 0.93 * H)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(4, 4), clip=clip, colorspace=pymupdf.csGRAY)
    ink = bytes(0 if v < 200 else 255 for v in pix.samples)     # grey print to black
    pix = pymupdf.Pixmap(pymupdf.csGRAY, pix.width, pix.height, ink, False)
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, "s.png")
        pix.save(png)
        out = subprocess.run(["tesseract", png, "-", "--psm", "11", "-c", "tessedit_char_whitelist=()0123456789", "tsv"],
                             capture_output=True, text=True).stdout
    toks = []
    for line in out.splitlines()[1:]:
        f = line.split("\t")
        if len(f) == 12 and re.fullmatch(r"\(\d{1,2}\)", f[11].strip()):
            x, y, w, h = (int(v) / 4 for v in f[6:10])
            toks.append((f[11].strip(), (clip.x0 + x, clip.y0 + y, clip.x0 + x + w, clip.y0 + y + h)))
    return toks


def _read_bracket(page, x0, y0, x1, y1):
    """Read a marks token "(n)" from the page image (a scan's OCR layer garbles some)."""
    import subprocess, tempfile, os
    pix = page.get_pixmap(matrix=pymupdf.Matrix(6, 6), clip=pymupdf.Rect(x0 - 3, y0 - 3, x1 + 3, y1 + 3),
                          colorspace=pymupdf.csGRAY)
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, "m.png")
        pix.save(png)
        out = subprocess.run(["tesseract", png, "-", "--psm", "7", "-c", "tessedit_char_whitelist=()0123456789"],
                             capture_output=True, text=True).stdout
    m = re.fullmatch(r"\((\d{1,2})\)", out.strip())
    return int(m.group(1)) if m else None


def split_paper(path, faint=(), ocr=False, run_on=True):
    """(doc, parts, paper total, {question: its printed total}).

    faint: FAINT_MARKS entries for this paper. run_on: a part runs on past its
    marks (content_end); maths papers print the marks last, so need not."""
    doc = pymupdf.open(path)
    events, totals, closes = [], {}, []        # closes: "(Total for Question n = m marks)" lines
    total = None
    last_q = 0
    letter = None                              # the question's last part letter and where it stood
    dx = None
    marked = True                              # a mark seen since the last question number
    for pno in range(doc.page_count):
        page = doc[pno]
        text = page.get_text()
        if (m := re.search(r"total mark for this (?:paper|section) is\s*(\d+)|TOTAL FOR (?:PAPER|STATISTICS|MECHANICS|SECTION [AB])\s*(?:=|IS)\s*(\d+)", text, re.I)):
            total = total or int(m.group(1) or m.group(2))
        if pno == 0 or (SKIP_PAGE.search(text) and "(Total for Question" not in text):
            continue
        H, W = page.rect.height, page.rect.width
        spans, scanned = page_spans(page, ocr)
        if dx is None:                         # older papers sit further right on the page
            lefts = [b[0] for t, b, bold in spans if bold and re.fullmatch(r"\*?\d{1,2}\.?", t)
                     and 0.05 * H < b[1] < 0.9 * H and b[0] < 0.2 * W]
            dx = min(lefts) - 43 if lefts else None
        for t, (x0, y0, x1, y1), bold in spans:
            x0 -= dx or 0
            if y0 < 0.045 * H or y0 > 0.935 * H or x0 < 0.055 * W or x0 > 0.94 * W:
                continue                       # barcode, page number, "DO NOT WRITE IN THIS AREA"
            if (m := TOTAL.search(t)):
                totals[m.group(1)] = int(m.group(2))
                closes.append((pno, y0))
                if not marked:                 # a one-mark multiple-choice question: only its total
                    # placed just above the total line, so the part stops before it
                    events.append((pno, y0 - 14, y0 - 12, "m", int(m.group(2))))
                    marked = True
                continue
            if bold and x0 < 0.095 * W and (m := re.fullmatch(r"\*?(\d{1,2})\.?", t)):
                if int(m.group(1)) == last_q + 1:
                    events.append((pno, y0, y1, "q", m.group(1)))
                    last_q, marked, letter = int(m.group(1)), False, None
                continue
            if scanned and (m := re.match(r"\(([a-h])\)\s*\(([ivx]+)\)", t)) and x0 < 0.2 * W:
                events.append((pno, y0, y1, "a", m.group(1)))
                events.append((pno, y0, y1, "i", m.group(2)))
                continue
            # past (h) a part letter may look like a numeral: "(i)" after "(h)", level with it, is part (i)
            # (j) to (n) cannot be numerals: one follows (h) or its successor at any indent ("(i)" may have
            # been taken for a numeral; lone_late_part mends that)
            if (letter and x0 < 0.16 * W and (m := LATE_PART.match(t))
                    and (m.group(1) == chr(ord(letter[0]) + 1) and abs(x0 - letter[1]) < 6
                         or m.group(1) != "i" and ord(m.group(1)) - ord(letter[0]) in (1, 2) and letter[0] >= "h")):
                events.append((pno, y0, y1, "a", m.group(1)))
                letter = (m.group(1), x0)
                continue
            if x0 < 0.16 * W and (m := PART.match(t)):
                events.append((pno, y0, y1, "a", m.group(1)))
                letter = (m.group(1), x0)
                rest = t[m.end():].strip()
                if (s := SUB.match(rest)):
                    events.append((pno, y0, y1, "i", s.group(1)))
                continue
            if x0 < 0.2 * W and (m := SUB.match(t)) and m.group(1) in ROMAN:
                events.append((pno, y0, y1, "i", m.group(1)))
                continue
            if bold and x0 > 0.75 * W and (m := re.fullmatch(r"\((\d{1,2})\)", t)):
                events.append((pno, y0, y1, "m", int(m.group(1))))
                marked = True
    for pno, label, marks in faint:
        y = next(e[2] for e in events if e[0] == pno and e[3] in "ai" and e[4] == label)
        events.append((pno, y, y + 1, "m", marks))
    events = lone_late_part(events)
    bounds = sorted([(e[0], e[1]) for e in events if e[3] in "qai"] + closes)
    parts = assemble(events)
    for x in parts if run_on else ():
        x["end"] = content_end(doc, x["end"], next((b for b in bounds if b > tuple(x["end"])), None))
    return doc, parts, total, totals



def lone_late_part(events):
    """A "(i)" under part (h) with no "(ii)" after it is part (i), however it is indented
    (a sample paper indents (i) and (j) further than (h))."""
    out = list(events)
    letter = None
    for n, e in enumerate(out):
        if e[3] == "q":
            letter = None
        elif e[3] == "a":
            letter = e[4]
        elif e[3] == "i" and e[4] == "i" and letter == "h":
            rest = next((x for x in out[n + 1:] if x[3] in "qai"), None)
            if not (rest and rest[3] == "i" and rest[4] == "ii"):
                out[n] = e[:3] + ("a", "i")
                letter = "i"
    return out


DOTS = re.compile(r"[._\s…\uf000-\uf8ff]*")


def content_end(doc, mark, bound):
    """Pearson prints a part's marks under its question line, above the options,
    table or graph it asks about: the part runs on to its last text, drawing or
    picture before the next label, less the dotted answer lines."""
    if bound is None:
        return mark
    last = tuple(mark)
    for pno in range(mark[0], bound[0] + 1):
        page = doc[pno]; W, H = page.rect.width, page.rect.height
        top = mark[1] + 1 if pno == mark[0] else 0.045 * H
        bottom = bound[1] - 1 if pno == bound[0] else 0.935 * H
        ys = [b[3] for t, b, bold in _spans(page)
              if top <= b[1] and b[3] <= bottom + 2 and 0.055 * W <= b[0] <= 0.94 * W and not DOTS.fullmatch(t)]
        ys += [r.y1 for r in content_rects(page)
               if r.height < 0.5 * H and top <= r.y0 and r.y1 <= bottom + 2 and r.x0 >= 0.055 * W and r.x1 <= 0.945 * W and r.height > 1.5]
        if ys:
            last = max(last, (pno, max(ys) - 2))
    return last
