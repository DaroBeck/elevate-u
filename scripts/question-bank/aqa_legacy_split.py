"""Split a legacy AQA A-level question paper (specification 2410, BIOL units, 2009-2017) into parts.

These papers label each part in full at the left margin, the question number in bold:
"1 (b) (i)" (from 2013), or a bold "1" beside "(a)" and "(i)" set as separate pieces (earlier).
Each part's marks close it at the right: "[2 marks]" or "(2 marks)". Parts are assembled as
ocr_split assembles OCR's, so crops, stems and scheme rows work the same way.
"""
import re

import pymupdf

import ocr_split

MARKS = re.compile(r"[\[(]\s*(\d{1,2})\s*marks?\s*[\])]", re.I)
LABEL = re.compile(r"(\d{1,2})?\s*(?:\(([a-h])\))?\s*(?:\(([ivx]+)\))?")
SKIP_PAGE = re.compile(r"END OF QUESTIONS|Copyright Information|ACKNOWLEDGEMENT", re.I)


def _line_heads(page):
    """(x0, y0, y1, text, bold) for the left margin's pieces, joined by line."""
    W = page.rect.width
    pieces = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l["spans"]:
                if s["text"].strip() and s["bbox"][0] < 0.2 * W:
                    pieces.append((s["bbox"][0], s["bbox"][1], s["bbox"][3], s["text"], "Bold" in s["font"] or s["flags"] & 16))
    pieces.sort(key=lambda p: (round(p[1] / 3), p[0]))
    rows = []
    for p in pieces:
        if rows and abs(rows[-1][1] - p[1]) < 3.5:
            x0, y0, y1, t, bold = rows[-1]
            rows[-1] = (x0, y0, max(y1, p[2]), t + " " + p[3], bold or p[4])
        else:
            rows.append(p)
    return rows


def split_paper(path, extra=()):
    doc = pymupdf.open(path)
    m = re.search(r"maximum mark for this paper is\s*(\d+)", doc[0].get_text(), re.I)
    total = int(m.group(1)) if m else None
    events, q, a, i = [], None, None, None
    for pno in range(1, doc.page_count):
        page = doc[pno]
        H, W = page.rect.height, page.rect.width
        text = page.get_text()
        if SKIP_PAGE.search(text) and not MARKS.search(text):
            continue
        for x0, y0, y1, t, bold in _line_heads(page):
            if y0 < 0.05 * H or y0 > 0.93 * H or not bold:
                continue
            head = re.match(r"\s*(\d{1,2}(?:\s*\([a-h]\))?(?:\s*\([ivx]+\))?)(?=\s|$)", t)
            if not head or x0 > 0.13 * W:
                continue
            lab = LABEL.fullmatch(head.group(1).strip())
            if not lab or not lab.group(1):
                continue
            qn, al, rn = lab.group(1), lab.group(2), lab.group(3)
            if q is not None and int(qn) < int(q):
                continue                                   # a number in a figure or table
            if q is not None and int(qn) > int(q) + 1:
                continue
            if qn != q:
                events.append((pno, y0, y1, "q", qn)); q, a, i = qn, None, None
            if al and al != a:
                events.append((pno, y0, y1, "a", al)); a, i = al, None
            if rn and rn != i:
                events.append((pno, y0, y1, "i", rn)); i = rn
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = "".join(s["text"] for s in l["spans"]).strip()
                mk = MARKS.search(t)
                if mk and l["bbox"][2] > 0.7 * W and t.endswith(mk.group(0)) and l["bbox"][1] < 0.95 * H:
                    events.append((pno, l["bbox"][1], l["bbox"][3], "m", int(mk.group(1))))
    events = ocr_split.with_marks(events, extra)
    parts = ocr_split.assemble(events)
    got = sum(x["marks"] for x in parts)
    last = [x for x in parts if parts and x["q"] == parts[-1]["q"]]
    if total and len(last) == 2 and last[0]["marks"] == last[1]["marks"] == got - total:
        total = got           # Unit 5's essay: "Write about one of the following topics", both kept
    return doc, parts, total


SCHEME_TOKEN = re.compile(r"^(?:Question\s*)?(\d{1,2})?\s*(?:\(?([a-h])\))?\s*(?:\(?([ivx]{1,4})\))?$")
GUIDE = re.compile(r"Marking\s+[Gg]uid(?:ance|elines)")
FOOT = re.compile(r"^(?:\d{1,2}|klm|Copyright.*|.*AQA.*Mark Scheme.*|Mark Scheme.*|Biology.*Mark Scheme.*)$")


def _spans(page):
    M = page.rotation_matrix
    out = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l["spans"]:
                t = s["text"].strip()
                if t:
                    out.append((pymupdf.Rect(s["bbox"]) * M, t))
    return out


def split_scheme(path):
    """The mark scheme's rows by part: (doc, {ref: [(page, top, bottom)]}). A row starts at its
    label in the Question column ("1(a)(i)"; "1", "(a)" and "(i)" in columns of their own; or a
    "Question 1" heading over "(a)" rows) and runs to the next label; a row cut by the page
    carries on at the top of the next. Coordinates are the page as shown (rotation applied)."""
    doc = pymupdf.open(path)
    ms, last, guide_x = {}, None, None
    essay = key = None
    q = a = r = None
    for pno, page in enumerate(doc):
        if pno == 0:
            continue
        spans = _spans(page)
        W, H = page.rect.width, page.rect.height
        lead = " ".join(t for b, t in sorted(spans, key=lambda s: s[0].y0)[:6])
        if q and not essay and re.search(r"\bessay\b|marking Question \d|^Question \d+$", lead, re.I) \
                and not any(re.fullmatch(r"Question\b.*|Part|Sub ?Part", t) and re.search(r"Marking", " ".join(x for _, x in spans)) for b, t in spans[:12]):
            essay = str(int(q) + 1) if not re.search(r"Question (\d+)", lead) else re.search(r"Question (\d+)", lead).group(1)
            if essay == q:
                essay = q
            key = essay
        if essay:
            # Unit 5's essay pages: notes on the essay go under the question, each title's own under (a) or (b)
            pat = re.compile(r"Essay ([AB])\b|%s\s*\(([ab])\)$" % essay)
            marks = []
            for b, t in spans:
                m = pat.match(t)
                if m and b.x0 < 0.3 * W:
                    marks.append((b.y0, f"{essay}({(m.group(1) or m.group(2)).lower()})"))
            marks.sort()
            foot = [b.y0 for b, t in spans if b.y0 > 0.9 * H]
            bottom = min(foot + [0.96 * H]) - 2
            ink = [b.y1 for b, t in spans if 0.08 * H <= b.y0 < bottom]
            bottom = min(bottom, max(ink) + 4) if ink else bottom
            top = max([b.y1 + 2 for b, t in spans if b.y0 < 0.09 * H] + [0.06 * H])
            if not marks or marks[0][0] - top > 40:
                if not marks and key != essay:
                    key = essay
                ms.setdefault(key if not marks else key, []).append((pno, top, (marks[0][0] - 3) if marks else bottom))
            for k, (y, ref) in enumerate(marks):
                ms.setdefault(ref, []).append((pno, y - 3, marks[k + 1][0] - 3 if k + 1 < len(marks) else bottom))
                key = ref
            continue
        guides = [b for b, t in spans if GUIDE.search(t)]
        qrow = [b.y0 for b, t in spans if b.y0 < 0.3 * H and re.fullmatch(r"Question\b.*", t) and not re.match(r"Question\s+\d", t)]
        heads = [b for b, t in spans if qrow and abs(b.y0 - qrow[0]) < 8
                 and (GUIDE.search(t) or re.match(r"(Question|Part|Sub ?Part|Marks?|Comments|Notes|Additional)\b", t))]
        cols = [b.x0 + (b.x1 - b.x0) * min(1, 8 / len(t)) if t.startswith("Question") and "Part" not in t else b.x1 for b, t in spans
                if b.y0 < 0.3 * H and re.fullmatch(r"Question\b.*|Part|Sub ?Part", t) and not re.match(r"Question\s+\d", t)]
        if cols:
            guide_x = max(cols) + 4
        elif guide_x is None:
            if not any(re.match(r"Question\s+\d", t) for b, t in spans):
                continue
            guide_x = 0.17 * W + 2
        top = max(b.y1 for b in heads) + 1 if heads else 0.08 * H
        foot = [b.y0 for b, t in spans if b.y0 > 0.9 * H]
        bottom = min(foot + [0.96 * H]) - 2
        left = sorted((b.y0, b.x0, t) for b, t in spans if top <= b.y0 < bottom and b.x0 < guide_x - 2)
        rows = []
        for y, x, t in left:
            if rows and abs(rows[-1][0] - y) < 4:
                rows[-1] = (rows[-1][0], rows[-1][1] + " " + t)
            else:
                rows.append((y, t))
        labels = []
        for y, t in rows:
            note = re.search(r"marking Question (\d{1,2})$", t)
            m = SCHEME_TOKEN.match(note.group(1) if note else re.sub(r"(?<=[\d)])\s+(?=\()", "", t.strip()))
            if not m or not any(m.groups()):
                continue
            nq, na, nr = m.groups()
            if nq:
                q, a, r = nq, na, nr
            elif na:
                a, r = na, nr
            else:
                r = nr
            if not q:
                continue
            labels.append((y, q + (f"({a})" if a else "") + (f"({r})" if r else "")))
        ink = [b.y1 for b, t in spans if top <= b.y0 < bottom]
        bottom = min(bottom, max(ink) + 4) if ink else bottom
        first = labels[0][0] if labels else bottom
        if last and any(top <= b.y0 < first - 4 for b, t in spans):
            ms[last].append((pno, top, first - 3))
        for k, (y, ref) in enumerate(labels):
            end = labels[k + 1][0] - 3 if k + 1 < len(labels) else bottom
            if ref == last and ms.get(ref) and ms[ref][-1][0] == pno:
                ms[ref][-1] = (pno, ms[ref][-1][1], end)
            else:
                ms.setdefault(ref, []).append((pno, y - 3, end))
            last = ref
    return doc, ms
