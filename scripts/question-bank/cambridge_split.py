"""Split a Cambridge International multiple-choice paper (9700 Paper 1) into its 40 questions.

Each question starts at its bold number in the left margin; it runs to the next question's
number, or to the last ink on its page when the next question starts on a later page (unless
the later page carries on above that number). Every question is worth 1 mark. Structured papers
(2, 4 and 5) split with ocr_split: they number and mark their parts the same way.
"""
import re

import pymupdf

import ocr_split

SKIP_PAGE = re.compile(r"^\s*BLANK PAGE\s*$", re.I | re.M)
COPYRIGHT = re.compile(r"Permission to reproduce items|Copyright Acknowledgements|To avoid the issue of disclosure", re.I)
FOOTER = re.compile(r"©\s*UCLES|Turn over|^\s*\d{1,2}\s*$|\d{4}/\d{2}/[A-Z]/[A-Z]/\d{2}", re.I)


def _numbers(page, want, bold=True):
    """(n, y) for the bold question numbers in the page's left margin, in order from want."""
    W, out = page.rect.width, []
    for b in page.get_text("dict")["blocks"]:
        for line in b.get("lines", []):
            spans = [s for s in line["spans"] if s["text"].strip()]
            if not spans:
                continue
            s = spans[0]
            t = s["text"].strip()
            if s["bbox"][0] < 0.12 * W and re.fullmatch(r"\d{1,2}", t) and (not bold or s["flags"] & 16 or "Bold" in s["font"]):
                out.append((int(t), s["bbox"][1]))
    out.sort(key=lambda v: v[1])
    found = []
    for n, y in out:
        if n == want:
            found.append((n, y))
            want += 1
    return found


def _ink_bottom(page, top):
    """The lowest ink below top on a page, above its footer."""
    H = page.rect.height
    blocks = page.get_text("blocks")
    H = min([H] + [(b[1] - 4) / 0.94 for b in blocks if b[1] > top and COPYRIGHT.search(b[4])])
    ys = [b[3] for b in blocks
          if b[1] >= top and b[3] < 0.94 * H and b[4].strip() and not FOOTER.search(b[4])]
    ys += [r.y1 for r in ocr_split.content_rects(page) if r.y0 >= top - 2 and r.y1 < 0.94 * H]
    return max(ys) if ys else top + 20


def split_mcq(path, count=40, bold=True):
    doc = pymupdf.open(path)
    starts, want = [], 1
    for pno, page in enumerate(doc):
        if pno == 0 or (SKIP_PAGE.search(page.get_text()) and len(page.get_text().split()) < 40):
            continue
        for n, y in _numbers(page, want, bold):
            starts.append((n, pno, y))
            want = n + 1
    parts = []
    for k, (n, pno, y) in enumerate(starts):
        if k + 1 < len(starts):
            _, npno, ny = starts[k + 1]
            if npno == pno:
                end = (pno, ny - 6)
            elif npno == pno + 1 and any(ocr_split.page_top(doc[npno]) < b[1] < ny - 10 and b[4].strip()
                                         and not FOOTER.search(b[4]) for b in doc[npno].get_text("blocks")):
                end = (npno, ny - 6)
            else:
                end = (pno, _ink_bottom(doc[pno], y))
        else:
            end = (pno, _ink_bottom(doc[pno], y))
        start = (pno, y)
        parts.append({"q": str(n), "a": None, "i": None, "ref": str(n), "marks": 1, "start": start, "end": end,
                      "stems": [], "qStart": start})
    if len(parts) != count and bold:
        return split_mcq(path, count, bold=False)
    total = count if len(parts) == count else None
    return doc, parts, total
