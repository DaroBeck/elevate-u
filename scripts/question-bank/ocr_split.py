"""Split an OCR question paper (and its mark scheme) into answerable parts.

OCR papers mark every answerable part with a bold "[n]" at the right margin,
number questions in bold at the left margin, and indent "(a)" and "(i)".
Each part ends at its marks token; its picture is the question's stem, the
part's stem (for "(i)" under "(a)") and the part itself, cut from the page.
"""
import re
import pymupdf

ROMAN = {"i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"}
LABEL = re.compile(r"(\d{1,2})?\s*(?:\(([a-hj-n])\)\*?)?\s*(?:\(([ivx]+)\))?\*?")   # (j) to (n): late parts, never numerals
SKIP_PAGE = re.compile(r"BLANK PAGE|ADDITIONAL ANSWER SPACE|END OF QUESTION PAPER|Copyright Information", re.I)


def _spans(page):
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l["spans"]:
                t = s["text"].strip()
                if t:
                    yield t, s["bbox"], "Bold" in s["font"] or s["flags"] & 16


NUMERALS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"]


def _glued_marks(spans):
    """A marks token printed in pieces ("[", "3", "]") on one line, joined into "[3]"."""
    out = []
    for t, b, bold in spans:
        if out and re.fullmatch(r"\[\d{0,2}", out[-1][0]) and re.fullmatch(r"\d{0,2}\]?", t) \
                and abs(out[-1][1][1] - b[1]) < 3 and 0 <= b[0] - out[-1][1][2] < 4:
            pt, pb, pbold = out[-1]
            out[-1] = (pt + t, (pb[0], pb[1], b[2], max(pb[3], b[3])), pbold or bold)
        else:
            out.append((t, b, bold))
    return out


def split_paper(path, extra=()):
    doc = pymupdf.open(path)
    events = []                     # (page, y0, y1, kind, value)
    total = None
    last_q = 0
    last_a = ""                     # the current question's last part letter
    last_i = 0                      # ...and the current part's last numeral, by its place in NUMERALS
    q_x = None                      # where the question numbers sit in the margin
    # Some papers (Cambridge's from late 2024) set everything in one font with no bold: there a
    # label is a number, letter or numeral that opens a line near the left margin.
    totals = []                     # (page, y, n) for each "[Total: n]"
    no_bold = not any(bold for pno in range(1, min(doc.page_count, 4)) for _, _, bold in _spans(doc[pno]))
    for pno in range(doc.page_count):
        page = doc[pno]
        text = page.get_text()
        if pno == 0:
            m = re.search(r"total (?:number of )?marks? for this paper is\s*(\d+)", text, re.I)
            total = int(m.group(1)) if m else None
            continue
        if SKIP_PAGE.search(text) and "[" not in text.split("ADDITIONAL ANSWER SPACE")[0][-50:]:
            if re.search(r"ADDITIONAL ANSWER SPACE|BLANK PAGE|END OF QUESTION PAPER", text) and not re.search(r"\[\d+\]", text):
                continue
        H, W = page.rect.height, page.rect.width
        spans = _glued_marks(list(_spans(page)))
        if no_bold:
            spans = [(t, b, bold or (b[0] < 0.2 * W and bool(re.match(r"\d{1,2}(?:\s|$)|\([a-h]\)|\([ivx]+\)", t))))
                     for t, b, bold in spans]
        numbers = [(b[0], b[1]) for t, b, bold in spans if bold and re.fullmatch(r"\d{1,2}", t.strip())]
        for t, (x0, y0, x1, y1), bold in spans:
            if y0 < 0.06 * H or y0 > 0.95 * H:
                continue
            if y0 > 0.915 * H and not (re.fullmatch(r"[.…\s]*\[\d{1,2}\]", t) or (bold and re.fullmatch(r"\([a-h]\)\*?", t))
                                       or (x1 > 0.8 * W and re.search(r"[.…]{4}.*\[\d{1,2}\]$", t))):
                continue                     # footer; a marks token or a part's letter can sit just above it
            if bold and not LABEL.fullmatch(t):
                head = (re.match(r"((?:\d{1,2}\s*)?\([a-h]\)\*?(?:\s*\([ivx]+\))?)\s+\S", t)
                        or re.match(r"(\([ivx]+\)\*?)\s+\S", t)
                        or (x0 < 0.11 * W and re.match(r"(\d{1,2})\s+[A-Z]", t)))      # "16 Fig. 16.1"
                if head:
                    t = head.group(1)
            lab = LABEL.fullmatch(t)
            if lab and lab.group(0).strip() and (bold or not lab.group(1)):
                qn, al, rn = lab.group(1), lab.group(2), lab.group(3)
                if qn and not (bold and x0 < 0.125 * W):
                    continue
                if qn and x0 >= 0.11 * W and int(qn) != last_q + 1:
                    continue                 # a numbered list just inside the margin, not a question
                if (qn and not (al or rn) and q_x is not None and x0 > q_x + 0.025 * W
                        and (any(abs(nx - x0) < 4 and 0 < y0 - ny < 40 for nx, ny in numbers)
                             or sum(abs(nx - x0) < 4 for nx, ny in numbers) >= 3)):
                    continue                 # ...or a list (or a table's numbered rows) indented from the margin's question numbers
                if qn and int(qn) <= last_q:
                    if not (al or rn):
                        continue             # questions only count up: a bold number in a figure
                    qn = None
                if al and not bold:
                    continue
                if rn and (rn not in ROMAN or x0 > 0.26 * W):
                    continue
                if al and not qn and x0 > 0.17 * W:
                    continue
                if al and not qn and (al < last_a or al == last_a and not rn):
                    continue                 # a bold cross-reference ("part (b)"): letters only count up
                                             # ("(b)(ii)" may repeat its letter)
                if rn and not qn and not al and rn in NUMERALS and NUMERALS.index(rn) + 1 <= last_i:
                    continue                 # "parts (iii) and (iv)": numerals only count up too
                if qn:
                    q_x = x0 if q_x is None else min(q_x, x0)
                    events.append((pno, y0, y1, "q", qn))
                    last_q = max(last_q, int(qn))
                    last_a = ""
                    last_i = 0
                if al:
                    events.append((pno, y0, y1, "a", al))
                    last_a = al
                    last_i = 0
                if rn:
                    events.append((pno, y0, y1, "i", rn))
                    last_i = NUMERALS.index(rn) + 1 if rn in NUMERALS else last_i
            elif x1 > 0.8 * W and (mk := re.fullmatch(r"(?:Answer\b[^\[\]]*?\.{4,}[^\[\].]{0,20}?|[A-Za-z0-9]{1,3}\s*[:=]?\s+(?=[.…]{4}))?[.…\s]*\[(\d{1,2})\]", t)) and (x0 > 0.8 * W or t[0] != "["
                                                                                     or x1 - x0 < 0.75 * W):
                # the marks token, on its own or at the end of an answer line's dots
                events.append((pno, y0, y1, "m", int(mk.group(1))))
            elif x0 > 0.8 * W and (mk := re.fullmatch(r"(?:%|[A-Za-zµ°][\wµ°³²⁻/-]{0,6})\s*\[(\d{1,2})\]", t.strip())):
                # the marks token after the answer's unit, in the margin: "% [2]"
                events.append((pno, y0, y1, "m", int(mk.group(1))))
            elif (tm := re.fullmatch(r"\[Total:\s*(\d{1,3})\]", t.strip())):
                totals.append((pno, y0, int(tm.group(1))))
            elif x1 > 0.88 * W and len(t) > 12 and (mk := re.search(r"[a-z.;:)]\s+\[(\d{1,2})\]$", t.strip())):
                # a sentence that ends in its marks token: "... geographical separation. [8]"
                events.append((pno, y0, y1, "m", int(mk.group(1))))
            elif x1 > 0.8 * W and (mk := re.fullmatch(r".*?[.…]{4,}\s*(?:%|[A-Za-zµμ°][\wµμ°³²⁻/-]{0,8}(?:\s[\wµμ°³²⁻/-]{1,8}){0,2})?\s*\[(\d{1,2})\]", t.strip())):
                # ...or after the answer line's dots and its unit: "rate = .......... % [1]"
                events.append((pno, y0, y1, "m", int(mk.group(1))))
    events = with_marks(events, extra)
    return doc, fill_from_totals(assemble(events), events, totals), total


def fill_from_totals(parts, events, totals):
    """A question's last part whose marks token is not in the text, from the question's printed
    "[Total: n]" (Cambridge): the part runs from its label to the total, worth what is left."""
    for pno, y, n in totals:
        before = [e for e in events if (e[0], e[1]) < (pno, y)]
        qs = [e for e in before if e[3] == "q"]
        if not qs:
            continue
        q, q_start = qs[-1][4], (qs[-1][0], qs[-1][1])
        own = [x for x in parts if x["q"] == q]
        left = n - sum(x["marks"] for x in own)
        if left <= 0:
            continue
        after = own[-1]["end"] if own else (q_start[0], q_start[1] - 1)
        labels = [e for e in before if (e[0], e[1]) > after and e[3] in "qai"]
        if own and not labels:
            continue
        a = i = None
        for e in [e for e in before if (e[0], e[1]) >= q_start and e[3] in "ai"]:
            if e[3] == "a":
                a, i = e[4], None
            else:
                i = e[4]
        start = (labels[0][0], labels[0][1]) if labels else q_start
        ref = q + (f"({a})" if a else "") + (f"({i})" if i else "")
        if any(x["ref"] == ref for x in parts):
            continue
        stems = [(q_start, start)] if (a or i) and q_start < start and not own else []
        parts.append({"q": q, "a": a, "i": i, "ref": ref, "marks": left, "start": start, "end": (pno, y - 8),
                      "stems": stems, "qStart": q_start})
    order = {x["ref"]: k for k, x in enumerate(parts)}
    parts.sort(key=lambda x: (x["start"], order[x["ref"]]))
    return parts


def _ink_blobs(page, x0, x1, zoom=3):
    """Vertical runs of ink in a narrow column of the page: (y0, y1, pixmap of the run)."""
    H = page.rect.height
    clip = pymupdf.Rect(x0, 0.06 * H, x1, 0.95 * H)
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=clip, colorspace=pymupdf.csGRAY)
    w, h, buf = pix.width, pix.height, pix.samples
    rows = [min(buf[r * pix.stride:r * pix.stride + w]) < 110 for r in range(h)]
    runs, start = [], None
    for r, dark in enumerate(rows + [False]):
        if dark and start is None:
            start = r
        elif not dark and start is not None:
            if runs and start - runs[-1][1] <= 2 * zoom:
                runs[-1][1] = r
            else:
                runs.append([start, r])
            start = None
    out = []
    for a, b in runs:
        y0, y1 = clip.y0 + a / zoom, clip.y0 + b / zoom
        if 4 <= y1 - y0 <= 16:                      # one line of type, not a rule or a margin note
            out.append((y0, y1))
    return out


def _read_marks(page, x0, y0, x1, y1):
    """Read a marks token such as "[3]" from the page image."""
    import subprocess, tempfile, os
    pix = page.get_pixmap(matrix=pymupdf.Matrix(6, 6), clip=pymupdf.Rect(x0 - 2, y0 - 3, x1 + 2, y1 + 3),
                          colorspace=pymupdf.csGRAY)
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, "m.png")
        pix.save(png)
        out = subprocess.run(["tesseract", png, "-", "--psm", "7", "-c", "tessedit_char_whitelist=[]0123456789"],
                             capture_output=True, text=True).stdout
    m = re.fullmatch(r"\[?1?(\d)\]", out.strip())     # a stray "1" is often the misread "["
    return int(m.group(1)) if m else None


def _printed_marks(page, x0, y0, x1, y1):
    """A marks token the page prints as real text (a paper with only some pages scanned):
    read from the text, not the ink. An OCR layer's text (GlyphLessFont) is not trusted."""
    clip = pymupdf.Rect(x0 - 2, y0 - 2, x1 + 2, y1 + 2)
    spans = [s for b in page.get_text("dict", clip=clip)["blocks"] for l in b.get("lines", []) for s in l["spans"]
             if "GlyphLess" not in s["font"] and s["text"].strip()]
    m = re.fullmatch(r"\[(\d{1,2})\]", "".join(s["text"] for s in spans).strip())
    return int(m.group(1)) if m else None


def split_scanned(path, extra=()):
    """Split a scanned paper that has been given an OCR text layer.

    OCR misses the lone bold question numbers and garbles some marks tokens,
    so both are found as ink: a question number is the only ink in the
    margin column left of the text, and a marks token the only ink in the
    column at the right edge of the text. Part letters and numerals come
    from the OCR text.
    """
    doc = pymupdf.open(path)
    events, q = [], 0
    for pno in range(1, doc.page_count):
        page = doc[pno]
        text = page.get_text()
        if (re.search(r"BLANK PAGE|END OF QUESTION PAPER", text) and pno > 1 and len(text) < 400
                and not re.search(r"\[\d{1,2}\]", text)):
            continue                                      # (a last part can share its page with END OF QUESTION PAPER)
        W = page.rect.width
        H = page.rect.height
        for y0, y1 in _ink_blobs(page, 0.075 * W, 0.112 * W):
            if y0 > 0.915 * H:
                continue                                  # footer
            gap = page.get_pixmap(matrix=pymupdf.Matrix(3, 3), colorspace=pymupdf.csGRAY,
                                  clip=pymupdf.Rect(0.113 * W, y0, 0.119 * W, y1))
            if min(gap.samples) < 110:
                continue                                  # a line of text or a figure label running on
            q += 1
            events.append((pno, y0, y1, "q", str(q)))
        for y0, y1 in _ink_blobs(page, 0.89 * W, 0.93 * W):
            marks = _printed_marks(page, 0.89 * W, y0, 0.93 * W, y1) or _read_marks(page, 0.89 * W, y0, 0.93 * W, y1)
            if marks:
                events.append((pno, y0, y1, "m", marks))
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = " ".join(s["text"].strip() for s in l["spans"]).strip()
                x0, y0, x1, y1 = l["bbox"]
                m = re.match(r"\(([a-h])\)\*?(?:\s*\(([ivx]+)\))?|\(([ivx]+)\)\*?", t)
                if not m or x0 > 0.19 * W:
                    continue
                al, rn = m.group(1), m.group(2) or m.group(3)
                if al and x0 < 0.15 * W:
                    events.append((pno, y0, y1, "a", al))
                if rn and rn in ROMAN:
                    events.append((pno, y0, y1, "i", rn))
    return doc, assemble(with_marks(events, extra)), None


def with_marks(events, extra):
    """Add marks tokens the print does not give as text ((page, y, marks), e.g. a "[1]"
    lost from a scan), in page order; events at one place keep their order."""
    if not extra:
        return events
    return sorted(events + [(pno, y, y + 12, "m", n) for pno, y, n in extra], key=lambda e: (e[0], e[1]))


def assemble(events):
    """Parts from label and marks events: (page, y0, y1, kind, value), kind q/a/i/m."""
    # A marks token on the same line as a label can sit a fraction of a point higher
    # than it (MEI's one-line questions): it still belongs to that label.
    events.sort(key=lambda e: (e[0], e[1] + (2 if e[3] == "m" else 0), {"q": 0, "a": 1, "i": 2, "m": 3}[e[3]]))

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
    return parts


FOOTER = re.compile(r"©\s*OCR|Turn over|^\s*\d{1,2}\s*$|PLEASE DO NOT WRITE", re.I)


def regions(doc, start, end, pad_top=4, pad_bottom=6):
    """Page strips from start (page, y) to end (page, y), skipping headers/footers."""
    out = []
    for pno in range(start[0], end[0] + 1):
        page = doc[pno]; H = page.rect.height
        top = start[1] - pad_top if pno == start[0] else page_top(page)
        bottom = end[1] + pad_bottom if pno == end[0] else 0.915 * H
        if pno != end[0]:
            # stop above the page footer, and above empty trailing space; a table's
            # rules or a drawing below the last line of text still count
            ys = [b[3] for b in page.get_text("blocks") if top <= b[1] < 0.915 * H]
            ys += [r.y1 for r in content_rects(page) if top <= r.y0 and r.y1 < 0.915 * H]
            bottom = min(bottom, (max(ys) + 6) if ys else bottom)
        else:
            # a marks token just above the footer: stop short of "© OCR 20xx" and "Turn over"
            foot = [b[1] for b in page.get_text("blocks")
                    if b[1] > max(end[1], 0.85 * H) and FOOTER.search(b[4])]
            if foot:
                bottom = min(bottom, min(foot) - 1)
        if bottom - top > 8:
            out.append((pno, max(0, top), bottom))
    return out


def content_rects(page):
    """Drawings and pictures on a page, less full-width page bars and borders."""
    W = page.rect.width
    rects = [d["rect"] for d in page.get_drawings()]
    rects += [pymupdf.Rect(i["bbox"]) for i in page.get_image_info()]
    return [r for r in rects if r.width < 0.9 * W]


def page_top(page):
    """Where a continued question starts on a page: below the page number at its head."""
    H = page.rect.height
    numbers = [w[3] for w in page.get_text("words") if w[1] < 0.06 * H and re.fullmatch(r"\d{1,2}", w[4])]
    return max([0.06 * H] + [y + 1 for y in numbers])


def join_strips(regs):
    """Join strips on one page that touch or overlap, so a line split between two
    (a question number above its "(a)") is cut once, whole."""
    out = []
    for pno, top, bottom in regs:
        if out and out[-1][0] == pno and top <= out[-1][2] + 3 and bottom >= out[-1][2]:
            out[-1] = (pno, out[-1][1], bottom)
        else:
            out.append((pno, top, bottom))
    return out


def part_text(doc, regs):
    text = []
    for pno, top, bottom in regs:
        page = doc[pno]
        # regions are in the page's displayed orientation (landscape mark schemes are rotated)
        clip = pymupdf.Rect(0, top, page.rect.width, bottom) * page.derotation_matrix
        text.append(page.get_text("text", clip=clip))
    return re.sub(r"\s+", " ", " ".join(text)).strip()


def is_instructions(page):
    return bool(re.search(r"Subject-specific Marking Instructions|INTRODUCTION|Annotations|PREPARATION FOR MARKING", page.get_text()))


HEADER_WORDS = re.compile(r"(Question|Answer|Marks?|Guidance|AO|[Ee]lement|AO\s*element|Total|\d{1,3}|[\ue000-\uf8ff•✓]*"
                          r"|Section [AB]|REMEMBER TO ANNOTATE.*|Summary of instructions to markers:?|See instruction \d+ on page \d+ of this mark scheme\.?)", re.I)


def split_scheme(path, centred_labels=False):
    """Map each question reference in an OCR mark scheme to its table rows.

    centred_labels: the label sits halfway down its cell (Pearson), so a row starts
    at the table rule above its label, however far up that is."""
    doc = pymupdf.open(path)
    rows = []                         # (page, y0, ref)
    table_pages = []
    def is_table(p):
        # Pearson sometimes wraps it: "Questio" / "n"; Cambridge 2020 has "Question Answer" in one span
        return re.search(r"^\s*Questio(?:n)?(?:\s+Answer)?\s*$", doc[p].get_text(), re.M)
    first = next((p for p in range(doc.page_count) if is_table(p)), doc.page_count)
    last_qcol = None
    for pno in range(doc.page_count):
        if pno < first or (pno > first and not is_table(pno) and is_instructions(doc[pno])):
            continue
        if pno > first and not is_table(pno) and re.search(r"\bAPPENDIX\b|^\s*Appendix\s*\d*\s*$", doc[pno].get_text()[:200], re.M):
            break                     # exemplar answers after the scheme: no more rows
        page = doc[pno]; W, H = page.rect.width, page.rect.height
        table_pages.append(pno)
        line_items = []
        M = page.rotation_matrix
        qcol = 0.12 * W
        carried = False
        heads = [(pymupdf.Rect(bbox) * M).x0 + 30 for t, bbox, bold in _spans(page) if t in ("Question", "Questio", "Question Answer")]
        if heads:
            qcol = max([qcol] + heads)
        elif last_qcol and last_qcol[1] == W:
            qcol = last_qcol[0]       # a page the table runs on to without its header row keeps the column
            carried = True
        last_qcol = (qcol, W)
        for t, bbox, bold in _spans(page):
            r = pymupdf.Rect(bbox) * M
            x0, y0 = r.x0, r.y0
            if x0 < 0.2 * W and 0.07 * H < y0 < 0.93 * H:
                if re.fullmatch(r"[ivx]", t) and not bold and x0 > qcol:
                    continue          # a variable (v, x) in the answer column, not a part's numeral
                line_items.append((round(y0), x0, t))
        line_items.sort()
        # a label printed in pieces on one line, often in two fonts: "7(b" ")(" "i)", "*8(c)(" "ii)"
        joined_any = True
        while joined_any:
            joined_any = False
            for k, (y0, x0, t) in enumerate(line_items):
                bare = re.fullmatch(r"\*?\d{1,2}", t)   # "4" then "(a)(i)"
                if x0 >= qcol:
                    continue          # the answer column: "5(" "i" is working, not a label
                if not bare and not re.fullmatch(r"\*?\d{1,2}(?:\([a-hivx]+\))*\((?:[a-hivx]+)?", t):
                    continue
                near = [(x, j) for j, (y, x, u) in enumerate(line_items)
                        if j != k and abs(y - y0) <= 2 and 0 < x - x0 < (16 if bare else 45)
                        and (re.fullmatch(r"\([a-h]\)(?:\([ivx]+\))?\(?", u) if bare
                             else re.fullmatch(r"[a-hivx]+|[a-hivx]*\)(?:\([a-hivx]*\)?)*", u))]
                tail = min(near)[1] if near else None   # "6(b)(ii" "i" ")": the nearest piece first
                if tail is not None:
                    line_items[k] = (y0, x0, t + line_items[tail][2])
                    del line_items[tail]
                    joined_any = True
                    break
        # a label printed in two pieces on one line: "2(d)(" then "i)", or "(" then "i)"
        heads = [k for k, (y0, x0, t) in enumerate(line_items) if re.fullmatch(r"(?:\d{1,2})?(?:\([a-h]\))?\(", t)]
        for k in heads:
            y0, x0, t = line_items[k]
            tail = next((j for j, (y, x, u) in enumerate(line_items)
                         if abs(y - y0) <= 2 and 0 < x - x0 < 40 and re.fullmatch(r"[a-hivx]+\)", u)), None)
            if tail is not None:
                line_items[k] = (y0, x0, t + line_items[tail][2])
                line_items[tail] = (line_items[tail][0], line_items[tail][1], "")
        # ...or "(iii" then ")", or "5(a" then ")(i)" in another font
        for k, (y0, x0, t) in enumerate(line_items):
            if re.fullmatch(r"(?:\d{1,2})?(?:\([a-h]\))?\([a-hivx]+", t):
                tail = next((j for j, (y, x, u) in enumerate(line_items)
                             if abs(y - y0) <= 2 and 0 < x - x0 < 30 and re.fullmatch(r"\)(?:\([a-hivx]+\))?", u)), None)
                if tail is None:      # "10(a)(iii" wrapped in a narrow cell, ")" on the line below
                    tail = next((j for j, (y, x, u) in enumerate(line_items) if 0 < y - y0 <= 18 and abs(x - x0) < 4 and u == ")"), None)
                if tail is not None:
                    line_items[k] = (y0, x0, t + line_items[tail][2])
                    line_items[tail] = (line_items[tail][0], line_items[tail][1], "")
        line_items = [it for it in line_items if it[2]]
        # "Clip with (d)(i)": a note to markers under the row's real label, not a row of its own
        clips = [(y, x) for y, x, t in line_items if re.match(r"Clip with\b", t)]
        line_items = [(y0, x0, t) for y0, x0, t in line_items
                      if not any(0 < y0 - y < 25 and abs(x0 - x) < 25 for y, x in clips)]
        # a two-digit question number wrapped in a narrow cell: "1" above "8"
        joined = []
        for y0, x0, t in line_items:
            prev = next((k for k in range(len(joined) - 1, -1, -1)
                         if abs(joined[k][1] - x0) < 3 and 0 < y0 - joined[k][0] < 16), None)
            if (re.fullmatch(r"\d", t) and x0 < qcol and prev is not None
                    and re.fullmatch(r"\d", joined[prev][2])
                    and any(abs(y - joined[prev][0]) < 3 and re.fullmatch(r"\([a-h]\)", u) for y, _, u in line_items)
                    and not any(abs(y - y0) < 3 and re.fullmatch(r"\([a-h]\)|\([ivx]+\)", u) for y, _, u in line_items)):
                # (not "4" over "4" when each has its own "(a)(i)", "(a)(ii)": two rows of one question)
                joined[prev] = (joined[prev][0], joined[prev][1], joined[prev][2] + t)
                continue
            joined.append((y0, x0, t))
        for y0, x0, t in joined:
            # the label and the start of its answer in one span: "26 (a)  Any four from:"
            t = re.sub(r"^((?:\d{1,2}\s*)?\([a-h]\)(?:\s*\([ivx]+\))?)\s+[A-Z][A-Za-z]+\b.*$", r"\1", t)
            t = re.sub(r"\(\s*([a-hivx]+)\s*\)", r"(\1)", t)                 # "(c )"
            t = re.sub(r"^(\d{1,2})\(([a-h])\(([ivx]+)\)$", r"\1(\2)(\3)", t)       # "2(b(ii)", a misprint
            t = re.sub(r"^\((\d{1,2})([a-h])\)$", r"\1(\2)", t)               # "(7c)", a misprint for "7(c)"
            t = re.sub(r"^\*\s*|(?<=\))\s*\*$", "", t)                      # "* (b)", "(iii)*": extended-response marker
            t = re.sub(r"(?<=\))\s*DR$", "", t)                              # "(b)(ii) DR": detailed reasoning
            t = re.sub(r"^(\d{1,2})([a-h])(?=\()", r"\1(\2)", t)              # "1b(iii)"
            t = re.sub(r"^(\d{1,2})\s*(\([a-h]\))\s*([ivx]+)$", r"\1\2(\3)", t)   # "2(c)ii", "3 (d) ii"
            t = re.sub(r"^Q?(\d{1,2})([a-h])$", r"\1(\2)", t)                     # "Q8c", "6c"
            t = re.sub(r"^(\d{1,2})([a-h])(i{1,3}|iv|vi{0,3}|ix)$", r"\1(\2)(\3)", t)   # "1ai", "3biv" (Pearson IAL)
            t = re.sub(r"^(\d{1,2})\s*\(([a-h])([ivx]+)\)$", r"\1(\2)(\3)", t)    # "1(ci)", "10 (ai)"
            t = re.sub(r"^(\d{1,2})\s*\*\s*(\([a-h]\))", r"\1\2", t)               # "7 *(d)": extended-response marker
            t = re.sub(r"^(\d{1,2})\s+([a-h])$", r"\1 (\2)", t)          # "1 a" in some years
            t = re.sub(r"^(\([ivx]+\))\s+\d{1,2}$", r"\1", t)           # "(iii) 1": a numbered marking point follows
            t = re.sub(r"^(\d{1,2}\s*\([a-h]\)\s*\([ivx]+\))\*?\s+([A-Za-z]|\d).*$", r"\1", t)  # "20 (a) (iii) any two from:"
            if re.fullmatch(r"I[ivx]+", t):
                t = t.lower()                                           # "Ii"
            if x0 < qcol + 50:
                t = re.sub(r"^([ivx]+)\s+[A-Z].*$", r"(\1)", t)          # "ii FIRST CHECK…"
                t = re.sub(r"^(\([ivx]+\))\*?\s+[A-Za-z].*$", r"\1", t)     # "(ii) FIRST CHECK…": label and answer in one span
                t = re.sub(r"^(\([a-h]\))\s+[A-Z][A-Za-z]+\b.*$", r"\1", t)        # "(b) Model the resistance…"
            bare = False
            if t in ROMAN and x0 < qcol + 50:
                t = f"({t})"
            elif re.fullmatch(r"[a-h]", t) and x0 < qcol + 20:
                t = f"({t})"                                            # bare "a" in some years
                bare = True
            lab = LABEL.fullmatch(t)
            if not lab or not lab.group(0).strip():
                continue
            qn, al, rn = lab.group(1), lab.group(2), lab.group(3)
            if rn and rn not in ROMAN:
                continue
            if al and al >= "j" and not any(r[2] == (qn or rows[-1][2]) and r[3] and r[3] >= "h" for r in rows):
                continue                      # (j) to (n) only after a part (h): otherwise "(m)" is a unit
            same = rows and rows[-1][0] == pno and abs(rows[-1][1] - y0) < 4
            if bare and same and rows[-1][3]:
                continue                      # a letter (g) beside a row's own "10(b)": maths, not a label
            if bare and rows and not same and al != chr(ord(rows[-1][3] or "`") + 1):
                continue                      # "h = 5/4 a": a bare letter only labels the next part
            if same and al and not qn and rows[-1][4] and x0 > qcol + 30:
                continue                      # "(a)" or "(a)(v)" after a row's "(iv)" on its line: answer text
                                              # (a letter comes first)
            if qn:
                if x0 >= qcol:
                    continue
                if carried and rows and not al and not rn and int(qn) <= int(rows[-1][2]):
                    continue                  # "0" … "3" down a levels table run on from the last page: marks, not questions
                if rows and not al and not rn and int(qn) > int(rows[-1][2]) + 3:
                    continue                  # "20" in a narrow answer cell after question 2: a value, not a label
                if same and rows[-1][2] == qn and rows[-1][3] is None:
                    rows[-1][3], rows[-1][4] = al, rn
                elif same and len(rows[-1]) > 5:
                    # its "(i)" printed a little higher was read first, as the last question's
                    rows[-1][2:] = [qn, al, rn or rows[-1][4]]
                else:
                    rows.append([pno, y0, qn, al, rn])
            elif al and rows:
                near = rows[-1][0] == pno and 4 <= y0 - rows[-1][1] < 30 and not rn
                if same:
                    rows[-1][3], rows[-1][4] = al, rn
                elif near and rows[-1][4] == "i" and len(rows[-1]) > 5:
                    rows[-1][3] = al          # "(b)" centred in a merged cell, a line below its "(i)"
                    del rows[-1][5:]
                elif near and rows[-1][3] == al:
                    pass                      # the same letter repeated beside a later row
                else:
                    rows.append([pno, y0, rows[-1][2], al, rn])
            elif rn and rows:
                if same:
                    rows[-1][4] = rn
                else:
                    rows.append([pno, y0, rows[-1][2], rows[-1][3], rn, "inherited"])
    def bottom(pno):
        """Below the page's last line of content: a line may start down to 92% of the page,
        the centred page number under it is left out."""
        page = doc[pno]; M = page.rotation_matrix; H, W = page.rect.height, page.rect.width
        ys = [r.y1 for t, b, _ in _spans(page) if (r := pymupdf.Rect(b) * M).y0 < 0.92 * H
              and not (re.fullmatch(r"\d{1,2}", t.strip()) and abs((r.x0 + r.x1) / 2 - W / 2) < 40 and r.y0 > 0.88 * H)]
        ys += [r.y1 for im in page.get_image_info() if (r := pymupdf.Rect(im["bbox"]) * M).y0 < 0.92 * H
               and r.height < 0.8 * H]                      # a picture in a row (an example table)
        return (max(ys) + 8) if ys else 0.92 * H

    def spans_of(pno):
        page = doc[pno]; M = page.rotation_matrix
        return [(t, pymupdf.Rect(b) * M) for t, b, _ in _spans(page)], page.rect.height

    def head_bands(pno):
        """(running header bottom, table header top, table header bottom) on a page."""
        sp, H = spans_of(pno)
        top = min([r.y0 for t, r in sp] or [H])
        run = max([r.y1 for t, r in sp if r.y0 < top + 6 and top < 0.15 * H] or [0.07 * H]) + 2   # "H420/03  Mark Scheme  June 20XX"
        head = [r for t, r in sp if t == "Question"]
        if head:
            line = [r for t, r in sp if abs(r.y0 - head[0].y0) < 8 and r.x0 > head[0].x0 - 5]
            return run, min(r.y0 for r in line), max(r.y1 for r in line) + 2
        return run, None, run

    def text_end(pno, top, bot):
        """Bottom of the last whole line in the band that is more than the table's own header
        words, page totals and bullets (None if there is none)."""
        sp, H = spans_of(pno)
        ys = [r.y1 for t, r in sp if top <= r.y0 and r.y1 <= bot and not HEADER_WORDS.fullmatch(t.strip())]
        if not ys:
            return None
        end = max(ys)
        below = [r.y0 for t, r in sp if r.y0 > end - 3 and r.y1 > end + 1]      # a line that would be cut in half
        return min([end + 1] + [y - 4 for y in below if y - 4 > end - 6])

    def run_on(pno, upto):
        """Regions of a page that still belong to the row before it, above `upto`."""
        run, htop, hbot = head_bands(pno)
        out = []
        if htop is not None and htop < upto and htop - run > 12:
            end = text_end(pno, run, htop)
            if end:
                out.append((pno, run - 2, min(end + 3, htop - 2)))   # the tail of a table, above a new header row
        if htop is None or htop > upto:
            hbot = run
        end = text_end(pno, hbot, upto - 1) if upto - hbot > 14 else None
        if end:
            out.append((pno, hbot - 2, min(end + 3, upto - 3)))
        return out

    rule_cache = {}

    def rules(pno):
        """y of the table's horizontal rules on a page."""
        if pno not in rule_cache:
            page = doc[pno]; M = page.rotation_matrix; W = (page.rect * M).width
            ys = set()
            for d in page.get_drawings():
                for it in d["items"]:
                    if it[0] == "l":
                        a, b = it[1] * M, it[2] * M
                        if abs(a.y - b.y) < 1 and abs(a.x - b.x) > 0.25 * W:
                            ys.add(round(a.y, 1))
                    elif it[0] == "re":
                        r = it[1] * M
                        if r.height < 2.5 and r.width > 0.25 * W:
                            ys.add(round((r.y0 + r.y1) / 2, 1))
            rule_cache[pno] = sorted(ys)
        return rule_cache[pno]

    def row_top(pno, y0):
        """The rule just above a row's label (the label's own line if there is none)."""
        above = [y for y in rules(pno) if y0 - 22 <= y <= y0 + 3]
        if centred_labels:
            above = [y for y in rules(pno) if y <= y0 + 3] or above
        return max(above) - 1 if above else y0 - 3

    first_row = {}
    for pno, y0, *_ in rows:
        first_row.setdefault(pno, y0)
    out = {}
    for k, (pno, y0, q, a, i, *_) in enumerate(rows):
        ref = q + (f"({a})" if a else "") + (f"({i})" if i else "")
        nxt = rows[k + 1] if k + 1 < len(rows) else None
        top = row_top(pno, y0)
        if nxt and nxt[0] == pno:
            end = row_top(pno, nxt[1]) + 2
            out.setdefault(ref, []).append((pno, top, max(end, top + 12)))
            continue
        out.setdefault(ref, []).append((pno, top, max(y0 + 16, bottom(pno)) - 2))   # at least the row's own line
        # The row runs on over the page: text above the next page's first label is still this row's.
        for p in table_pages[table_pages.index(pno) + 1:]:
            if p in first_row:
                out[ref].extend(run_on(p, row_top(p, first_row[p]) + 1 if centred_labels else first_row[p]))
                break
            tx = doc[p].get_text()
            if not nxt and not is_table(p) and (not (re.search(r"^\s*[BMAE]\d\s*$", tx, re.M)
                                                     or (p == table_pages[-1] and re.search(r"^\s*Level\s*$", tx, re.M)
                                                         and re.search(r"^\s*Marks\s*$", tx, re.M)))
                                                or re.search(r"\bExemplar", tx[:300])):
                break                 # the scheme's last row runs on only over pages of the same table
                                      # (one without its header row still has the Marks column's B1, M1…)
            out[ref].extend(run_on(p, bottom(p) + 3))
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
        alt = re.fullmatch(r"([A-D])\W*\s*(?:OR|ALLOW)\s+([A-D])\b.*", t)
        if alt:                                     # "B OR C", "B ✓ ALLOW A": either earns the mark
            return alt.group(1) + "/" + alt.group(2)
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
