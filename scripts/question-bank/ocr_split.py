"""Split an OCR question paper (and its mark scheme) into answerable parts.

OCR papers mark every answerable part with a bold "[n]" at the right margin,
number questions in bold at the left margin, and indent "(a)" and "(i)".
Each part ends at its marks token; its picture is the question's stem, the
part's stem (for "(i)" under "(a)") and the part itself, cut from the page.
"""
import re
import pymupdf

ROMAN = {"i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"}
LABEL = re.compile(r"(\d{1,2})?\s*(?:\(([a-h])\)\*?)?\s*(?:\(([ivx]+)\))?\*?")
SKIP_PAGE = re.compile(r"BLANK PAGE|ADDITIONAL ANSWER SPACE|END OF QUESTION PAPER|Copyright Information", re.I)


def _spans(page):
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l["spans"]:
                t = s["text"].strip()
                if t:
                    yield t, s["bbox"], "Bold" in s["font"] or s["flags"] & 16


def split_paper(path):
    doc = pymupdf.open(path)
    events = []                     # (page, y0, y1, kind, value)
    total = None
    last_q = 0
    for pno in range(doc.page_count):
        page = doc[pno]
        text = page.get_text()
        if pno == 0:
            m = re.search(r"total mark for this paper is\s*(\d+)", text, re.I)
            total = int(m.group(1)) if m else None
            continue
        if SKIP_PAGE.search(text) and "[" not in text.split("ADDITIONAL ANSWER SPACE")[0][-50:]:
            if re.search(r"ADDITIONAL ANSWER SPACE|BLANK PAGE|END OF QUESTION PAPER", text) and not re.search(r"\[\d+\]", text):
                continue
        H, W = page.rect.height, page.rect.width
        for t, (x0, y0, x1, y1), bold in _spans(page):
            if y0 < 0.06 * H or y0 > 0.95 * H:
                continue
            if y0 > 0.915 * H and not (re.fullmatch(r"[.…\s]*\[\d{1,2}\]", t) or (bold and re.fullmatch(r"\([a-h]\)\*?", t))):
                continue                     # footer; a marks token or a part's letter can sit just above it
            if bold and not LABEL.fullmatch(t):
                head = (re.match(r"((?:\d{1,2}\s*)?\([a-h]\)\*?(?:\s*\([ivx]+\))?)\s+\S", t)
                        or re.match(r"(\([ivx]+\)\*?)\s+\S", t))
                if head:
                    t = head.group(1)
            lab = LABEL.fullmatch(t)
            if lab and lab.group(0).strip() and (bold or not lab.group(1)):
                qn, al, rn = lab.group(1), lab.group(2), lab.group(3)
                if qn and not (bold and x0 < 0.125 * W):
                    continue
                if qn and x0 >= 0.11 * W and int(qn) != last_q + 1:
                    continue                 # a numbered list just inside the margin, not a question
                if al and not bold:
                    continue
                if rn and (rn not in ROMAN or x0 > 0.26 * W):
                    continue
                if al and not qn and x0 > 0.17 * W:
                    continue
                if qn:
                    events.append((pno, y0, y1, "q", qn))
                    last_q = max(last_q, int(qn))
                if al:
                    events.append((pno, y0, y1, "a", al))
                if rn:
                    events.append((pno, y0, y1, "i", rn))
            elif x1 > 0.8 * W and (mk := re.fullmatch(r"[.…\s]*\[(\d{1,2})\]", t)) and (x0 > 0.8 * W or t[0] != "["
                                                                                     or x1 - x0 < 0.75 * W):
                # the marks token, on its own or at the end of an answer line's dots
                events.append((pno, y0, y1, "m", int(mk.group(1))))
    events.sort(key=lambda e: (e[0], e[1], {"q": 0, "a": 1, "i": 2, "m": 3}[e[3]]))

    # Where each question's and each lettered part's lead-in text ends: at the
    # first label below it.
    intro_end = {}
    q = a = None
    for pno, y0, y1, kind, val in events:
        if kind == "q":
            q, a = val, None
        elif kind == "a" and q:
            intro_end.setdefault((q, None), (pno, y0))
            a = val
        elif kind == "i" and q:
            intro_end.setdefault((q, None), (pno, y0))
            if a:
                intro_end.setdefault((q, a), (pno, y0))

    parts, q, a, i = [], None, None, None
    q_start = a_start = i_start = None
    last_end = None
    for pno, y0, y1, kind, val in events:
        if kind == "q":
            q, a, i = val, None, None
            q_start = (pno, y0); a_start = i_start = None
        elif kind == "a" and q:
            a, i = val, None
            a_start = (pno, y0); i_start = None
        elif kind == "i" and q:
            i = val
            i_start = (pno, y0)
        elif kind == "m" and q:
            own = i_start or a_start or q_start
            if last_end and own < last_end:          # several marks tokens in one part
                own = last_end
            ref = q + (f"({a})" if a else "") + (f"({i})" if i else "")
            if parts and parts[-1]["ref"] == ref:    # same part, marks given in pieces
                parts[-1]["marks"] += val
                parts[-1]["end"] = (pno, y1)
                last_end = (pno, y1)
                continue
            stems = []
            q_intro = intro_end.get((q, None))
            if (a_start or i_start) and q_intro and q_start < q_intro:
                stems.append((q_start, q_intro))
            a_intro = intro_end.get((q, a)) if a else None
            if a_start and i_start and a_intro and a_start < a_intro:
                stems.append((a_start, a_intro))
            parts.append({"q": q, "a": a, "i": i, "ref": ref, "marks": val, "start": own, "end": (pno, y1),
                          "stems": stems, "qStart": q_start})
            last_end = (pno, y1)
    return doc, parts, total


def regions(doc, start, end, pad_top=4, pad_bottom=6):
    """Page strips from start (page, y) to end (page, y), skipping headers/footers."""
    out = []
    for pno in range(start[0], end[0] + 1):
        page = doc[pno]; H = page.rect.height
        top = start[1] - pad_top if pno == start[0] else 0.06 * H
        bottom = end[1] + pad_bottom if pno == end[0] else 0.915 * H
        if pno != end[0]:
            # stop above the page footer, and above empty trailing space
            ys = [b[3] for b in page.get_text("blocks") if top <= b[1] < 0.915 * H]
            bottom = min(bottom, (max(ys) + 6) if ys else bottom)
        if bottom - top > 8:
            out.append((pno, max(0, top), bottom))
    return out


def part_text(doc, regs):
    text = []
    for pno, top, bottom in regs:
        page = doc[pno]
        text.append(page.get_text("text", clip=pymupdf.Rect(0, top, page.rect.width, bottom)))
    return re.sub(r"\s+", " ", " ".join(text)).strip()


def is_instructions(page):
    return bool(re.search(r"Subject-specific Marking Instructions|INTRODUCTION|Annotations|PREPARATION FOR MARKING", page.get_text()))


def split_scheme(path):
    """Map each question reference in an OCR mark scheme to its table rows."""
    doc = pymupdf.open(path)
    rows = []                         # (page, y0, ref)
    def is_table(p):
        return re.search(r"^\s*Question\s*$", doc[p].get_text(), re.M)
    first = next((p for p in range(doc.page_count) if is_table(p)), doc.page_count)
    for pno in range(doc.page_count):
        if pno < first or (pno > first and not is_table(pno) and is_instructions(doc[pno])):
            continue
        page = doc[pno]; W, H = page.rect.width, page.rect.height
        line_items = []
        M = page.rotation_matrix
        qcol = 0.12 * W
        for t, bbox, bold in _spans(page):
            if t == "Question":
                qcol = max(qcol, (pymupdf.Rect(bbox) * M).x0 + 30)
        for t, bbox, bold in _spans(page):
            r = pymupdf.Rect(bbox) * M
            x0, y0 = r.x0, r.y0
            if x0 < 0.2 * W and 0.07 * H < y0 < 0.93 * H:
                line_items.append((round(y0), x0, t))
        line_items.sort()
        for y0, x0, t in line_items:
            t = re.sub(r"^(\d{1,2})\s+([a-h])$", r"\1 (\2)", t)          # "1 a" in some years
            if t in ROMAN and x0 < qcol + 50:
                t = f"({t})"
            lab = LABEL.fullmatch(t)
            if not lab or not lab.group(0).strip():
                continue
            qn, al, rn = lab.group(1), lab.group(2), lab.group(3)
            if rn and rn not in ROMAN:
                continue
            same = rows and rows[-1][0] == pno and abs(rows[-1][1] - y0) < 4
            if qn:
                if x0 >= qcol:
                    continue
                if same and rows[-1][2] == qn and rows[-1][3] is None:
                    rows[-1][3], rows[-1][4] = al, rn
                else:
                    rows.append([pno, y0, qn, al, rn])
            elif al and rows:
                if same:
                    rows[-1][3], rows[-1][4] = al, rn
                else:
                    rows.append([pno, y0, rows[-1][2], al, rn])
            elif rn and rows:
                if same:
                    rows[-1][4] = rn
                else:
                    rows.append([pno, y0, rows[-1][2], rows[-1][3], rn])
    out = {}
    for k, (pno, y0, q, a, i) in enumerate(rows):
        ref = q + (f"({a})" if a else "") + (f"({i})" if i else "")
        nxt = rows[k + 1] if k + 1 < len(rows) else None
        H = doc[pno].rect.height
        if nxt and nxt[0] == pno:
            end = (nxt[0], nxt[1])
        else:
            page = doc[pno]; M = page.rotation_matrix
            ys = [(pymupdf.Rect(b) * M).y1 for t, b, _ in _spans(page) if (pymupdf.Rect(b) * M).y1 < 0.9 * H]
            end = (pno, (max(ys) + 8) if ys else 0.92 * H)
        out.setdefault(ref, []).append((pno, y0 - 3, end[1] - 2))
    return doc, out


def scheme_answer(doc, regs):
    """The letter in a multiple-choice row's Answer cell (A-D), if that is all it holds."""
    for pno, top, bottom in regs:
        page = doc[pno]; W = page.rect.width
        M = page.rotation_matrix
        cell = []
        for t, bbox, bold in _spans(page):
            r = pymupdf.Rect(bbox) * M
            mid = (r.y0 + r.y1) / 2
            if 0.1 * W <= r.x0 < 0.5 * W and top + 3 <= mid < top + 3 + 14:
                cell.append((r.x0, re.sub(r"[^\x20-\x7e]", " ", t).strip()))
        t = " ".join(v for _, v in sorted(cell) if v and not re.fullmatch(r"\d{1,2}", v))
        if re.fullmatch(r"[A-D](\s*(,|and|&)?\s*[A-D])*", t):
            return re.sub(r"[^A-D]", "", t)
    return None


def scheme_rows_for(ms, ref):
    """Rows for a part: exact match, else the parent part, else its children."""
    if ref in ms:
        return ms[ref]
    parent = re.sub(r"\([^)]*\)$", "", ref)
    while parent and parent != ref:
        if parent in ms:
            return ms[parent]
        ref, parent = parent, re.sub(r"\([^)]*\)$", "", parent)
    kids = [k for k in ms if k.startswith(ref + "(")]
    return [r for k in kids for r in ms[k]]
