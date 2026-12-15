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
        return [(t, b, True) for t, b, _ in _spans(page)], True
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


def split_paper(path, faint=(), ocr=False, run_on=True):
    """(doc, parts, paper total, {question: its printed total}).

    faint: FAINT_MARKS entries for this paper. run_on: a part runs on past its
    marks (content_end); maths papers print the marks last, so need not."""
    doc = pymupdf.open(path)
    events, totals, closes = [], {}, []        # closes: "(Total for Question n = m marks)" lines
    total = None
    last_q = 0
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
                    last_q, marked = int(m.group(1)), False
                continue
            if scanned and (m := re.match(r"\(([a-h])\)\s*\(([ivx]+)\)", t)) and x0 < 0.2 * W:
                events.append((pno, y0, y1, "a", m.group(1)))
                events.append((pno, y0, y1, "i", m.group(2)))
                continue
            if x0 < 0.16 * W and (m := PART.match(t)):
                events.append((pno, y0, y1, "a", m.group(1)))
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
    bounds = sorted([(e[0], e[1]) for e in events if e[3] in "qai"] + closes)
    parts = assemble(events)
    for x in parts if run_on else ():
        x["end"] = content_end(doc, x["end"], next((b for b in bounds if b > tuple(x["end"])), None))
    return doc, parts, total, totals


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
