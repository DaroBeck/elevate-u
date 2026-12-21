"""Split an AQA question paper (and its mark scheme) into answerable parts.

AQA prints a question's number in bold at the left margin, inside the page's
frame: maths and the humanities number questions "4" with parts "(a)" and
"(i)" beside them; the sciences use boxed digits, "0 4" for a question's lead-in
and "0 4 . 2" for each part. Every answerable part ends with its marks in bold,
"[2 marks]", at the right. A part runs from its label to its marks, as in
ocr_split (whose `assemble`, `regions` and friends are reused); its pictures are
the question's lead-in, the lettered part's lead-in (for "(i)" under "(a)") and
the part itself.

References: "4(a)(i)" for numbered questions, "04.2" for the sciences'.
Mark schemes print one small table per part, each under its own header row
("Q" or "Question"), labelled "4(a)", "4a", "4(a)(i)" or "04.2".
"""
import re

import pymupdf

import ocr_split

MARKS = re.compile(r"\[\s*(\d{1,2})\s*marks?\s*(?:\]|$)", re.I)
SCIENCE = re.compile(r"(\d)\s+(\d)(?:\s*\.?\s*(\d)(?:\s*(\d))?)?")          # "0 1" / "0 1 . 2" / "1 0 . 1 2" / "0 2 . 10"
NUMBERED = re.compile(r"(\d{1,2})(?:\s*\(([a-h])\))?(?:\s*\(([ivx]+)\))?")   # "4", "4 (a)", "4(a)(i)"
PART = re.compile(r"\(([a-h])\)(?:\s*\(([ivx]+)\))?|\(([ivx]+)\)")
SKIP = re.compile(r"There are no questions printed on this page|Additional page, if required|"
                  r"Question\s+number\s+Additional page|Copyright information|DO\s+NOT\s+WRITE\s+ON\s+THIS\s+PAGE", re.I)
NUMERALS = ocr_split.NUMERALS


def spans(page, join=True):
    """A page's text spans in reading order (some pages store them out of order)."""
    out = sorted(ocr_split._spans(page), key=lambda s: (round(s[1][1] / 3), s[1][0]))
    if not join:
        return out
    # a label drawn in pieces: "0 8" ". 2", "0" "4 . 1", "0" "6" "1", "0 6 ." "3" (a point lower)
    W = page.rect.width
    pieces = [list(x) for x in out]
    piece = lambda t: re.fullmatch(r"[\d\s.]+", t)
    used = set()
    for a, (t, box, bold) in enumerate(pieces):
        if a in used or not bold or not piece(t) or box[0] >= 0.12 * W:
            continue
        while True:
            nxt = [b for b, (t2, box2, bold2) in enumerate(pieces) if b != a and b not in used and piece(t2)
                   and (bold2 or t2.strip() == ".") and abs(box2[1] - pieces[a][1][1]) < 3
                   and 0 <= box2[0] - pieces[a][1][2] < 25]
            if not nxt:
                break
            b = min(nxt, key=lambda k: pieces[k][1][0])
            t2, box2, _ = pieces[b]
            pb = pieces[a][1]
            pieces[a] = [pieces[a][0].rstrip() + " " + t2.strip(), (pb[0], min(pb[1], box2[1]), box2[2], max(pb[3], box2[3])), True]
            used.add(b)
    merged = [tuple(x) for k, x in enumerate(pieces) if k not in used]
    return merged


def total_marks(doc):
    for pno in range(min(2, doc.page_count)):
        m = re.search(r"maximum mark for this paper is\s*(\d+)|There are\s*(\d+)\s*marks available", doc[pno].get_text(), re.I)
        if m:
            return int(m.group(1) or m.group(2))
    return None


WITHHELD_PAGE = re.compile(r"\b(?:cannot|not)\s+(?:be\s+|been\s+)?reproduced\s+here\s+due\s+to\s+third[-\s]party\s+copyright", re.I)


def split_paper(path, first_page=1):
    """(doc, parts, total). Each part: q, a, i, ref, marks, start, end, stems, qStart (as ocr_split)."""
    doc = pymupdf.open(path)
    events = []
    science = False
    last_q, last_a, last_i = 0, "", 0
    gap_ok = False
    for pno in range(first_page, doc.page_count):
        page = doc[pno]
        text = page.get_text()
        if SKIP.search(text) and not MARKS.search(text):
            continue
        if WITHHELD_PAGE.search(text) and not MARKS.search(text):
            gap_ok = True            # a page AQA withheld for copyright may have carried the next label (8700/1 Nov 2022 02)
            continue
        W, H = page.rect.width, page.rect.height
        for t, (x0, y0, x1, y1), bold in spans(page):
            if y0 < 0.06 * H or y0 > 0.93 * H:
                continue
            mk = MARKS.search(t)
            if mk and x1 > 0.7 * W and re.search(r"marks?\s*\]?\s*$", t):     # "[1 mark" with its "]" drawn apart
                events.append((pno, y0, y1, "m", int(mk.group(1))))
                continue
            if y0 > 0.915 * H:          # below the last line of text: only a mark (specimen 8035/2) sits this low
                continue
            if not bold or x0 > 0.2 * W:
                continue
            t = t.strip()
            sc = SCIENCE.fullmatch(t)
            if sc and x0 < 0.12 * W:
                qn = str(int(sc.group(1) + sc.group(2)))
                part = (sc.group(3) or "") + (sc.group(4) or "")
                if gap_ok and int(qn) == last_q + 2 and not part:
                    last_q, gap_ok = last_q + 1, False
                if int(qn) not in (last_q, last_q + 1) or (part and int(qn) == last_q and last_a and int(part) <= int(last_a)):
                    continue
                science = True
                if int(qn) != last_q:
                    events.append((pno, y0, y1, "q", qn))
                    last_q, last_a, last_i = int(qn), "", 0
                if part:
                    events.append((pno, y0, y1, "a", part))
                    last_a = part
                continue
            nb = NUMBERED.fullmatch(t)
            if nb and x0 < 0.12 * W:
                qn, al, rn = nb.group(1), nb.group(2), nb.group(3)
                if int(qn) == last_q + 1 or (gap_ok and int(qn) == last_q + 2):
                    gap_ok = False
                    events.append((pno, y0, y1, "q", qn))
                    last_q, last_a, last_i = int(qn), "", 0
                elif int(qn) != last_q:
                    continue                     # a bold number in a figure or table
                if al and al > last_a:
                    events.append((pno, y0, y1, "a", al))
                    last_a, last_i = al, 0
                if rn and rn in NUMERALS and NUMERALS.index(rn) + 1 > last_i:
                    events.append((pno, y0, y1, "i", rn))
                    last_i = NUMERALS.index(rn) + 1
                continue
            pt = PART.fullmatch(t)
            if pt and last_q:
                al, rn = pt.group(1), pt.group(2) or pt.group(3)
                if al and al == "i" and not last_a.isalpha():
                    pass
                if al and not (pt.group(3)) and al > last_a and not (al == "i" and last_a == "h"):
                    events.append((pno, y0, y1, "a", al))
                    last_a, last_i = al, 0
                if rn and rn in NUMERALS and NUMERALS.index(rn) + 1 == last_i + 1:
                    events.append((pno, y0, y1, "i", rn))
                    last_i = NUMERALS.index(rn) + 1
    parts = ocr_split.assemble(events)
    labels = sorted((e[0], e[1]) for e in events if e[3] != "m")
    for p in parts:
        p["ref"] = ref_of(p["q"], p["a"], p["i"], science)
        p["marksAt"] = p["end"]
        p["end"] = run_on(doc, p["end"], next((l for l in labels if l > p["end"]), (doc.page_count, 0)),
                          SCIENCE_GAP if science else None)
    add_lead_ins(doc, parts)
    return doc, parts, total_marks(doc)


NOT_CONTENT = re.compile(r"^(Answer\b|Turn over|Do not write|outside the|box$|Question \d+ continues|There are no questions|"
                         r"END OF QUESTIONS|Copyright|\*\d+\*$|IB/|\d{1,3}$)", re.I)


def page_items(doc, pno, lo, hi):
    """(content rects, flat rules) on a page between y = lo and hi: text that is not page
    furniture, pictures and drawings. None for a page not to answer on."""
    page = doc[pno]
    W, H = page.rect.width, page.rect.height
    lines = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            t = "".join(sp["text"] for sp in l["spans"]).strip()
            if t:
                lines.append((pymupdf.Rect(l["bbox"]), t))
    if any(SKIP.search(t) for _, t in lines):
        return None
    bands = [(r.y0 - 5, r.y1 + 5) for r, t in lines if re.match(r"Answer\b", t)]

    def free(r):
        return lo <= r.y0 and r.y1 <= hi and 0.07 * W < r.x0 and r.x1 < 0.905 * W and \
            not any(a <= (r.y0 + r.y1) / 2 <= b for a, b in bands)
    items = [r for r, t in lines if free(r) and not NOT_CONTENT.search(t) and not MARKS.fullmatch(t)]
    items += [pymupdf.Rect(i["bbox"]) for i in page.get_image_info() if pymupdf.Rect(i["bbox"]).height > 8]
    flat = []
    for d in page.get_drawings():
        r = d["rect"]
        if r.width > 0.9 * W or r.height > 0.6 * H:
            continue                                  # the page frame
        if all(it[0] == "l" and abs(it[1].x - it[2].x) > 20 and abs(it[1].y - it[2].y) > 20 for it in d["items"]):
            continue                                  # the cross through a page not to write on
        if r.height < 2.5:
            flat.append(r)
        else:
            items.append(r)
    flat = [r for r in flat if free(r)]
    # where the answer space starts: an "Answer" line, or writing lines (two or more
    # long rules a line's height apart with nothing between them)
    stops = [a for a, b in bands if lo <= a <= hi]
    longs = sorted((r for r in flat if r.width > 0.45 * W), key=lambda r: r.y0)
    texts = [r for r, t in lines]
    for r1, r2 in zip(longs, longs[1:]):
        if 12 <= r2.y0 - r1.y0 <= 40 and not any(r1.y1 < (t.y0 + t.y1) / 2 < r2.y0 for t in texts):
            stops.append(r1.y0 - 1)
            break
    items = sorted((r for r in items if free(r)), key=lambda r: r.y0)
    return items, flat, min(stops) if stops else None


def run_on(doc, end, nxt, gap=None):
    """Where a part really ends: AQA prints its marks under the instruction and the table,
    diagram, options or sentences to complete below them, so a part runs on over what
    follows, up to its answer space (an "Answer" line or writing lines) or, where given,
    a gap of empty space: past those comes the next part's lead-in, which is not this part's."""
    last = end
    for pno in range(end[0], min(nxt[0], doc.page_count - 1) + 1):
        H = doc[pno].rect.height
        lo = end[1] + 1 if pno == end[0] else 0.06 * H
        hi = nxt[1] - 2 if pno == nxt[0] else 0.9 * H
        got = page_items(doc, pno, lo, hi)
        if got is None:
            break
        items, flat, stop_at = got
        stop = stop_at is not None
        items = [r for r in items if stop_at is None or r.y1 <= stop_at]
        cur = last[1] if last[0] == pno else 0.06 * H - (0.9 * H - last[1] if last[0] == pno - 1 else 1e4)
        bottom = None
        for r in items:
            if gap and r.y0 - cur > gap:
                stop = True
                break
            cur = max(cur, r.y1)
            bottom = cur
        if bottom is not None:
            # a table's or box's bottom rule just under its last row
            rules = [r.y1 for r in flat if bottom < r.y0 <= bottom + 14 and (stop_at is None or r.y0 < stop_at)]
            last = max(last, (pno, max([bottom] + rules)))
        if stop:
            break
    return last


SCIENCE_GAP = 60    # points of empty space that end a science part (its tick boxes, then the next lead-in)


def first_content(doc, a, b):
    """Where the first content between (page, y) a and b starts, else None."""
    for pno in range(a[0], min(b[0], doc.page_count - 1) + 1):
        H = doc[pno].rect.height
        got = page_items(doc, pno, a[1] + 1 if pno == a[0] else 0.06 * H, b[1] - 2 if pno == b[0] else 0.9 * H)
        if not got:
            continue
        items, flat, _ = got
        W = doc[pno].rect.width
        lines = [r for r in flat if r.width > 0.15 * W]
        # an answer line's label ("x = ____", "£ ____") or brackets are the part before's answer space
        items = [r for r in items if not any(abs(l.y1 - r.y1) < 10 and l.x0 >= r.x0 - 2 for l in lines)]
        if items:
            return (pno, items[0].y0)
    return None


REF = re.compile(r"\b(Figure|Table|Graph|Diagram)\s+(\d+)", re.I)


def add_lead_ins(doc, parts):
    """A part's lead-in, printed between the part before's answer space and its own label
    ("Figure 8 shows a cell…"), joins its stems; so does an earlier one in the same
    question whose figure or table the part names."""
    seen = []                                   # (q, region, refs) of this question's lead-ins
    for n, p in enumerate(parts):
        prev = parts[n - 1] if n else None
        if not prev or prev["q"] != p["q"]:
            seen = []
            continue
        mine = None
        start = first_content(doc, prev["end"], p["start"])
        if start:
            words = re.findall(r"[A-Za-z]{2,}", ocr_split.part_text(doc, ocr_split.regions(doc, start, p["start"], pad_bottom=-2)))
            pictures = any(pymupdf.Rect(i["bbox"]).height > 20 for pno in range(start[0], p["start"][0] + 1)
                           for i in doc[pno].get_image_info()
                           if (pno, i["bbox"][1]) >= start and (pno, i["bbox"][3]) <= p["start"])
            if len([w for w in words if not re.fullmatch(r"Do|not|write|outside|the|box|Turn|over|Answer", w)]) >= 3 or pictures:
                mine = (start, p["start"])
        own = ocr_split.part_text(doc, ocr_split.regions(doc, p["start"], p["end"]))
        names = {(k.lower(), v) for k, v in REF.findall(own)}
        for q, reg, refs in seen:
            if refs & names and reg not in p["stems"]:
                p["stems"].append(reg)
        if mine:
            text = ocr_split.part_text(doc, ocr_split.regions(doc, *mine))
            p["stems"].append(mine)
            seen.append((p["q"], mine, {(k.lower(), v) for k, v in REF.findall(text)}))


def ref_of(q, a, i, science):
    if science:
        return f"{int(q):02d}" + (f".{a}" if a else "")
    return q + (f"({a})" if a else "") + (f"({i})" if i else "")


SCHEME_LABEL = re.compile(r"(?:Q\s*)?(\d{1,2})\s*(?:\.\s*(\d{1,2})|\(?([a-h])\)?)?\s*(?:\(?([ivx]+)\)?)?(?:\s*cont(?:inued)?\.?)?", re.I)


def scheme_label(t, science=False):
    """A mark-scheme cell's label as a reference ("4(a)(i)", "04.2"), else None.
    In a science scheme "3.1" and "4" are misprints of "03.1" and "04"."""
    t = t.strip()
    m = SCHEME_LABEL.fullmatch(t)
    if not m:
        return None
    q, dec, al, rn = m.groups()
    if science and not al and not rn and (dec is None or len(dec) == 1):
        return f"{int(q):02d}" + (f".{int(dec)}" if dec else "")
    if dec is not None and len(q) == 1:
        return None                         # "3.14": a number, not a science label
    if dec is not None or re.fullmatch(r"0\d", q):
        return f"{int(q):02d}" + (f".{int(dec)}" if dec else "")
    if rn and rn not in NUMERALS:
        return None
    return q + (f"({al})" if al else "") + (f"({rn})" if rn else "")


HEADER = re.compile(r"Q|Qu|Question|Questions?\s*number", re.I)


def box_labels(page):
    """Labels printed in two plain cells, "01" and "6" (Geography): (y0, y1, x0, "01.6");
    a question with no parts has only its "03"."""
    W, H = page.rect.width, page.rect.height
    cells = [(t.strip(), b) for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])
             for sp in l["spans"] if (t := sp["text"]).strip() for b in [sp["bbox"]]]
    out = []
    for t, (x0, y0, x1, y1) in cells:
        t = re.sub(r"^[a-z](?=\d\d$)", "", t)        # "s03": a stray letter typed into the cell (8035/3 November 2021)
        if not (re.fullmatch(r"\d{1,2}", t) and x0 < 0.16 * W and 0.05 * H < y0 < 0.93 * H):
            continue
        # the part's cell, just right of the question's; "1     Credit statements…" when the row's text shares it (specimen 8035/3)
        part = [m.group(1) for u, c in cells if x1 < c[0] < x1 + 0.1 * W and abs(c[1] - y0) < 3
                for m in [re.fullmatch(r"(\d{1,2})(?:\s{3,}\S.*)?", u)] if m]
        if not part and (len(t) == 1 or x0 >= 0.12 * W):
            continue
        if t == "0" and part and len(part[0]) == 1:
            out.append((y0, y1, x0, t + part[0], "split"))     # "0" and "1": question 01 with no parts (History)
            continue
        t = t.zfill(2)                  # "5" for "05" beside its "2" (specimen 8035/1)
        out.append((y0, y1, x0, f"{t}.{part[0]}" if part else t))
    return out


def split_scheme(path, science=None):
    """(doc, {ref: [(page, top, bottom)]}): each part's rows, across pages.

    A table's rows are bounded by the rules that cross its question column
    (rules inside a row, under an answer or above "Additional guidance", stop
    short of the merged question cell). Each cell between two such rules is its
    label's; a cell with no label of its own (a row run on from the page before,
    the guidance under an answer) is the last label's; header rows are nobody's."""
    doc = pymupdf.open(path)
    out, last = {}, None
    started = False
    top_q = 0
    if science is None:
        science = len(re.findall(r"(?m)^\s*0\d\s*\.\s*\d\s*$", "".join(pg.get_text() for pg in doc))) >= 3
    boxed = sum(len([l for l in box_labels(pg) if "." in l[3] or len(l) > 4]) for pg in doc) >= 3
    # A Level schemes print their "02.1" labels plain, mid-row: taken as labels where hardly any label is bold
    plain = science and not boxed and sum(
        bool(bold and re.fullmatch(r"\d\d\s*\.\s*\d\s*", t.strip()) and bb[0] < 0.16 * pg.rect.width)
        for pg in doc for t, bb, bold in spans(pg, join=False)) < 3
    for pno in range(doc.page_count):
        page = doc[pno]
        W, H = page.rect.width, page.rect.height
        labels, heads = [], []
        if boxed:
            labels = [l[:4] for l in box_labels(page)]
            for y0, y1, x0, ref in labels:
                top_q = max(top_q, int(ref[:2]))
        for t, (x0, y0, x1, y1), bold in ([] if boxed else spans(page, join=False)):
            if y0 < 0.05 * H or y0 > 0.93 * H or x0 > 0.16 * W:
                continue
            s = t.strip()
            if bold and re.fullmatch(r"Question\s+Marking\s+Guidance", s):
                heads.append((y0, y1, x0))              # the header's first two cells as one span (7402/1 June 2017)
            elif bold and (HEADER.fullmatch(s) or re.fullmatch(r"Question\s+\d{1,2}", s)):
                heads.append((y0, y1, x0 if HEADER.fullmatch(s) else W))   # "Question 8" over a table is not in its column
            elif (bold or (plain and re.fullmatch(r"\d\d\s*\.\s*\d\s*", s))) and (ref := scheme_label(s, science)):
                if science and not started and not heads and not re.fullmatch(r"\d\d\s*\.\s*\d\s*", s):
                    continue                      # front matter ("3.6" in the marking guidance)
                if science and re.fullmatch(r"\d{1,2}", s) and int(s) != top_q + 1:
                    continue                      # "12" of "Figure 12" in a merged note
                if science and "." in ref and int(ref[:2]) < top_q and (fix := f"{top_q:02d}{ref[2:]}") not in out \
                        and all(l[3] != fix for l in labels):
                    ref = fix                     # "01.3" printed for 08.3 (8462/1F June 2018)
                top_q = max(top_q, int(ref[:2])) if science else top_q
                labels.append((y0, y1, x0, ref))
                started = started or bool(re.fullmatch(r"\d\d\s*\.\s*\d\s*", s))
        if labels:
            started = True
        if not started:
            continue
        if not labels and not heads and re.search(r"Copyright|END OF MARK SCHEME|Additional page", page.get_text(), re.I):
            continue
        col = min([x for _, _, x, _ in labels] + [x for _, _, x in heads] + [0.11 * W])
        bottom = content_bottom(page)
        cuts = [r for r in rules(page, col) if 0.05 * H < r < bottom - 2]
        # below the running header, where a scheme prints one at the top
        head = [b[3] + 2 for b in page.get_text("blocks") if b[1] < 0.1 * H and re.search(r"MARK SCHEME\s*[–-]", b[4])]
        start = max([0.05 * H] + head)
        cuts = [r for r in cuts if r > start + 2]
        edges = [start] + cuts + [bottom]
        for top, end in zip(edges, edges[1:]):
            if end - top < 4:
                continue
            mine = [l for l in labels if top - 2 <= (l[0] + l[1]) / 2 < end]
            if any(top - 2 <= (h[0] + h[1]) / 2 < end for h in heads) and not mine:
                continue                                  # a header row
            if not mine:
                if last and has_ink(page, top + 1, end - 1):
                    add(out, last, (pno, top, end))
                continue
            for n, (y0, y1, _, ref) in enumerate(mine):   # labels sharing a cell: split halfway
                a = top if n == 0 else (mine[n - 1][1] + y0) / 2
                b = end if n + 1 == len(mine) else (y1 + mine[n + 1][0]) / 2
                add(out, ref, (pno, a, b))
                last = ref
    return doc, out


def add(out, ref, row):
    rows = out.setdefault(ref, [])
    if rows and rows[-1][0] == row[0] and abs(rows[-1][2] - row[1]) < 3:
        rows[-1] = (row[0], rows[-1][1], row[2])
    else:
        rows.append(row)


def bounds_has(bounds, a):
    return any(abs(b - 3 - a) < 1 for b in bounds)


def has_ink(page, top, bottom):
    clip = pymupdf.Rect(0, top, page.rect.width, bottom)
    return bool(page.get_text("text", clip=clip).strip())


def content_bottom(page):
    H = page.rect.height
    blocks = page.get_text("blocks")
    # the running footer ("MARK SCHEME – GCSE MATHEMATICS – 8300/1F – JUNE 2024") is not the table's
    foot = [b[1] for b in blocks if b[1] > 0.8 * H and re.search(r"MARK SCHEME\s*[–-]", b[4])]
    # a note withdrawing a question (8461/1H June 2018) is not the row above's
    foot += [b[1] for b in blocks if re.search(r"decided to withdraw|Following updated research", b[4])]
    limit = min(foot + [0.93 * H]) - 2
    # by line, not block: a block that runs on past the limit still has lines above it
    ys = [l["bbox"][3] for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])
          if l["bbox"][1] < limit and l["bbox"][3] <= limit + 2
          and (t := "".join(sp["text"] for sp in l["spans"]).strip()) and not re.fullmatch(r"\d{1,3}", t)]
    ys += [r.y1 for r in ocr_split.content_rects(page) if r.y1 < limit]
    return min(limit, (max(ys) + 4) if ys else limit)


def rules(page, col):
    """y of the horizontal rules that cross the question column (x = col)."""
    ys = []
    for d in page.get_drawings():
        for it in d["items"]:
            if it[0] == "l" and abs(it[1].y - it[2].y) < 1:
                x0, x1 = sorted((it[1].x, it[2].x))
                if x0 <= col + 1 and x1 >= col + 25:
                    ys.append(it[1].y)
            elif it[0] == "re" and it[1].height < 2.5 and it[1].x0 <= col + 1 and it[1].x1 >= col + 25:
                ys.append(it[1].y0)
    out = []
    for y in sorted(ys):
        if not out or y - out[-1] > 2:
            out.append(y)
    return out


def split_scanned(path, scheme_refs):
    """(doc, parts, total) for a scanned paper given an OCR text layer (ocr_scan.py).

    OCR garbles the boxed labels ("[o]4].[1]" for 01.1) but reads the marks tokens,
    so where there is one marks token for each of the mark scheme's references, in
    order, each token is that reference's; a part starts at the last label OCR found
    in the column before it, a question at the first. None when the counts differ."""
    doc = pymupdf.open(path)
    marks, labels = [], []
    for pno in range(1, doc.page_count):
        page = doc[pno]
        W, H = page.rect.width, page.rect.height
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = " ".join(sp["text"] for sp in l["spans"]).strip()
                x0, y0, x1, y1 = l["bbox"]
                if y0 < 0.06 * H or y0 > 0.915 * H:
                    continue
                if (mk := re.search(r"\[?\s*(\d{1,2})\s*marks?\s*\]?", t)) and x1 > 0.7 * W:
                    marks.append((pno, y0, y1, int(mk.group(1))))
                elif x0 < 0.1 * W and re.search(r"\d", t):
                    labels.append((pno, y0, y1))
    if len(marks) != len(scheme_refs):
        return None
    events, prev, q = [], (1, 0), None
    for (pno, y0, y1, m), ref in zip(sorted(marks), scheme_refs):
        mine = [l for l in sorted(labels) if prev < (l[0], l[1]) < (pno, y0)]
        nq = str(int(ref[:2]))
        if nq != q:
            at = mine[0] if mine else (pno, y0, y1)
            events.append((at[0], at[1], at[2], "q", nq))
            q = nq
        if "." in ref:
            at = mine[-1] if mine else (pno, y0, y1)
            events.append((at[0], at[1] + 0.01, at[2], "a", ref[3:]))
        events.append((pno, y0, y1, "m", m))
        prev = (pno, y1)
    parts = ocr_split.assemble(events)
    starts = sorted((e[0], e[1]) for e in events if e[3] != "m")
    for p in parts:
        p["ref"] = ref_of(p["q"], p["a"], p["i"], True)
        p["end"] = run_on(doc, p["end"], next((l for l in starts if l > p["end"]), (doc.page_count, 0)), SCIENCE_GAP)
    add_lead_ins(doc, parts)
    return doc, parts, total_marks(doc)


FLOW_LABEL = re.compile(r"0\s?([1-9])(?:\s*\.\s*([1-9]))?")
HEADED_LABEL = re.compile(r"Question\s+(\d{1,2})(?:\s*\.\s*(\d))?")
SECTION_HEAD = re.compile(r"^\s*Section [A-C]\b")


def split_scheme_flow(path, label=FLOW_LABEL):
    """(doc, {ref: [(page, top, bottom)]}) for a scheme that runs each question on, over pages, from its
    bold "0 1" (English Language) or "Question 7" (English Literature) at the margin to the next: no
    table rows to follow. A run stops at a section's own guidance (a page headed "Section B …")."""
    doc = pymupdf.open(path)
    marks, first = [], None
    for pno in range(doc.page_count):
        page = doc[pno]
        W, H = page.rect.width, page.rect.height
        cells = [(t.strip(), bb, bold) for t, bb, bold in spans(page, join=False) if t.strip()]
        for t, (x0, y0, x1, y1), bold in cells:
            if t == "0":        # "0" and "1" in cells of their own (8700/1 November 2021)
                t += "".join(u for u, c, b2 in cells if b2 and re.fullmatch(r"[1-9]", u) and x1 < c[0] < x1 + 30 and abs(c[1] - y0) < 3)[:1]
            m = label.fullmatch(t)
            if m and bold and x0 < 0.16 * W and 0.05 * H < y0 < 0.93 * H:
                ref = f"{int(m.group(1)):02d}" + (f".{m.group(2)}" if m.group(2) else "")
                if not marks or ref > marks[-1][2]:
                    marks.append((pno, y0, ref))
            elif not marks and bold and re.match(r"Part 2\s*[–-]\s*Marking guidance", t):
                first = (pno, y0)       # MFL writing: question 01's guidance can start with no heading of its own (8658/WF November 2020)
    if marks and marks[0][2] != "01" and first:
        marks.insert(0, (first[0], first[1], "01"))
    out = {}
    for n, (pno, y0, ref) in enumerate(marks):
        end_p, end_y = (marks[n + 1][0], marks[n + 1][1]) if n + 1 < len(marks) else (doc.page_count - 1, None)
        for q in range(pno, end_p + 1):
            page = doc[q]
            H = page.rect.height
            if q != pno and re.search(r"END OF MARK SCHEME|Copyright ©|Copyright information", page.get_text(), re.I) \
                    and not has_ink(page, 0.1 * H, 0.2 * H):
                break
            if q != pno and any(SECTION_HEAD.match(b[4]) for b in page.get_text("blocks") if b[1] < 0.2 * H):
                break
            head = [b[3] + 2 for b in page.get_text("blocks") if b[1] < 0.1 * H and re.search(r"MARK SCHEME\s*[–-]", b[4])]
            top = y0 - 4 if q == pno else max([0.05 * H] + head)
            if q == end_p and q != pno and end_y is not None and end_y < 0.25 * H:
                break           # the next question's page: above its label is its text's title, not this question's
            bottom = end_y - 4 if q == end_p and end_y is not None else content_bottom(page)
            if bottom - top > 8 and has_ink(page, top + 1, bottom - 1):
                add(out, ref, (q, top, bottom))
    return doc, out
