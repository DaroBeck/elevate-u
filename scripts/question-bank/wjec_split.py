"""Split a WJEC/Eduqas GCSE question paper (and its mark scheme) into answerable parts.

WJEC numbers questions in bold at the left margin ("1."), indents "(a)", "(i)"
and "I.", and prints each part's marks ("[2]") at the right margin on the line
of its question, before the answer space. So a part runs from its label to the
next label, and its marks are the tokens in between. The cover lists every
question's maximum mark, which checks the split question by question.

The mark scheme is one table for both tiers. Foundation questions come first;
a question both tiers share is labelled "8/2" (Foundation 8, Higher 2), and the
Higher-only questions follow, numbered on from the shared ones. Each question
ends with a "Question 8/2 total" (or "Total mark for question 8/2") line.
"""
import re

import pymupdf

from ocr_split import _spans, content_rects, join_strips, part_text, regions  # noqa: F401  (re-exported)

NUMERALS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"]
CAPS = ["I", "II", "III", "IV", "V", "VI"]
LABEL = re.compile(r"(?:(\d{1,2})\.)?\s*(?:\(([a-h])\))?\s*(?:\(([ivx]+)\))?\s*(?:(I{1,3}|IV|VI?)\.)?")
HEAD = re.compile(r"((?:\d{1,2}\.)?\s*(?:\([a-h]\))?\s*(?:\([ivx]+\))?\s*(?:(?:I{1,3}|IV|VI?)\.)?)\s+\S")
MARKS = re.compile(r"(?:.*?[\s.…\x08_])?\[(\d{1,2})(?:\s*QER)?\]_*")      # CCEA can set "[1]_" at the end of an answer line
END = re.compile(r"END OF (?:THE )?PAPER", re.I)


def cover_marks(page):
    """{question: maximum mark} and the total, from the cover's examiner grid."""
    words = page.get_text("words")
    qs = [(w[1], int(w[4][:-1]), w[2]) for w in words if re.fullmatch(r"\d{1,2}\.", w[4])]
    out = {}
    for y, q, x1 in qs:
        row = [w for w in words if abs(w[1] - y) < 4 and w[0] > x1 and re.fullmatch(r"\d{1,2}", w[4])]
        if row:
            out[q] = int(min(row, key=lambda w: w[0])[4])
    tot = [w for w in words if w[4] == "Total"]
    total = None
    for t in tot:
        row = [w for w in words if abs(w[1] - t[1]) < 4 and w[0] > t[2] and re.fullmatch(r"\d{2,3}", w[4])]
        if row:
            total = int(min(row, key=lambda w: w[0])[4])
    return out, total


def _reading_order(spans):
    """Spans line by line, left to right; a line's pieces can sit a point or two apart."""
    spans = sorted(spans, key=lambda s: s[1][1])
    out, line_y = [], None
    for s in spans:
        if line_y is None or s[1][1] - line_y > 2.5:
            line_y = s[1][1]
        out.append((line_y, s[1][0], s))
    return [s for _, _, s in sorted(out, key=lambda o: (o[0], o[1]))]


def split_paper(path, extra=()):
    """(doc, parts, cover maxima, total). extra: [(page, y, marks)] tokens the text lacks."""
    doc = pymupdf.open(path)
    maxima, total = cover_marks(doc[0])
    events = []
    last = {"q": 0, "a": "", "i": 0, "c": 0}
    parent_line = None              # the line of the last label a "(i)" or "I." would sit on
    option_head = None              # (page, bottom) of the last "Option B:" heading
    for pno in range(1, doc.page_count):
        page = doc[pno]
        text = page.get_text()
        if re.search(r"BLANK PAGE", text) and not re.search(r"\[\d{1,2}\]", text):
            continue
        if re.search(r"For continuation only|ADDITIONAL (?:ANSWER )?(?:SPACE|PAGE)", text, re.I) and last["q"]:
            break
        W, H = page.rect.width, page.rect.height
        for t, (x0, y0, x1, y1), bold in _reading_order(_spans(page)):
            if y0 < 0.06 * H or y0 > 0.93 * H:
                continue
            if x1 > 0.78 * W and (mk := MARKS.fullmatch(t)):
                events.append((pno, y0, y1, "m", int(mk.group(1))))
                continue
            if re.match(r"Option [A-D]\s*:", t):
                option_head = (pno, y1)
            # an option's question number can sit indented just under its "Option B:" heading
            under_option = option_head and option_head[0] == pno and 0 < y0 - option_head[1] < 40
            if bold and x0 < (0.2 if under_option else 0.13) * W and re.fullmatch(r"\d{1,2}", t):
                t += "."                     # a question number whose "." is a span of its own (2015 specimens)
            lab = LABEL.fullmatch(t)
            if not (lab and lab.group(0).strip()):
                head = HEAD.match(t)
                lab = LABEL.fullmatch(head.group(1).strip()) if head and head.group(1).strip() else None
                if not lab:
                    continue
            qn, al, rn, cp = lab.groups()
            if qn:
                if x0 > (0.2 if bold and under_option else 0.13) * W or int(qn) != last["q"] + 1:
                    continue
            elif al:
                if not (0.1 * W < x0 < 0.22 * W):
                    continue
                if al <= last["a"] and not (al == last["a"] and (rn or cp)):
                    continue
                # parts run (a), (b), (c)...: a letter out of turn is a graph's "Mass (g)" axis label
                if al > last["a"] and ord(al) != ord(last["a"] or "`") + 1:
                    continue
            elif rn:
                if rn not in NUMERALS or not (0.15 * W < x0 < 0.3 * W) or NUMERALS.index(rn) + 1 <= last["i"]:
                    continue
            elif cp:
                if not (0.19 * W < x0 < 0.33 * W) or CAPS.index(cp) + 1 <= last["c"]:
                    continue
            if qn:
                events.append((pno, y0, y1, "q", qn)); last.update(q=int(qn), a="", i=0, c=0)
            if al and al != last["a"]:
                events.append((pno, y0, y1, "a", al)); last.update(a=al, i=0, c=0)
            if rn:
                if rn == "ii" and last["i"] == 0 and parent_line:     # "(a) (i)" whose "(i)" the text lacks
                    events.append((parent_line[0], parent_line[1], parent_line[2], "i", "i"))
                events.append((pno, y0, y1, "i", rn)); last.update(i=NUMERALS.index(rn) + 1, c=0)
                parent_line = (pno, y0, y1)
            if cp:
                if cp == "II" and last["c"] == 0 and parent_line:
                    events.append((parent_line[0], parent_line[1], parent_line[2], "c", "I"))
                events.append((pno, y0, y1, "c", cp)); last.update(c=CAPS.index(cp) + 1)
            if qn or al:
                parent_line = (pno, y0, y1)
        if END.search(text):
            events.append((pno, max([b[3] for b in page.get_text("blocks") if not END.search(b[4])] or [0.9 * H]) + 4,
                           0, "end", None))
            break
    events += [(pno, y, y + 12, "m", n) for pno, y, n in extra]
    return doc, assemble(doc, events), maxima, total


ORDER = {"q": 0, "a": 1, "i": 2, "c": 3, "m": 4, "end": 5}


def assemble(doc, events):
    # labels on one line ("(a) (i)") can sit a fraction of a point apart: order them by kind
    events.sort(key=lambda e: (e[0], e[1]))
    out, lab = [], None             # lab: the line's first label (page, y)
    for e in events:
        y = e[1]
        if e[3] != "m":
            if lab and lab[0] == e[0] and e[1] - lab[1] < 3:
                y = lab[1]
            else:
                lab = (e[0], e[1])
        out.append((e[0], y) + tuple(e[2:]))
    events = sorted(out, key=lambda e: (e[0], e[1] + (3 if e[3] == "m" else 0), ORDER[e[3]]))
    labels = [e for e in events if e[3] in ("q", "a", "i", "c", "end")]

    def stop_before(k):
        """Where the label at index k's text ends: above the next label (or the paper's end)."""
        if k + 1 >= len(labels):
            pno = labels[k][0]
            return (pno, 0.915 * doc[pno].rect.height)
        pno, y0 = labels[k + 1][0], labels[k + 1][1]
        top = 0.06 * doc[pno].rect.height
        if pno > labels[k][0] and y0 - top < 40:      # the next label heads its page: stop on the page before
            pno -= 1
            return (pno, 0.915 * doc[pno].rect.height)
        return (pno, y0 - 3)

    # each label's node: its path, where it starts, where its own text ends
    nodes, path = [], {}
    for k, (pno, y0, y1, kind, val) in enumerate(labels):
        if kind == "end":
            break
        if kind == "q":
            path = {"q": val}
        elif "q" not in path:
            continue                                   # a label above the first question
        elif kind == "a":
            path = {"q": path.get("q"), "a": val}
        elif kind == "i":
            path = {k2: v for k2, v in path.items() if k2 in ("q", "a")} | {"i": val}
        else:
            path = {k2: v for k2, v in path.items() if k2 in ("q", "a", "i")} | {"c": val}
        ref = path["q"] + "".join(f"({path[k2]})" for k2 in ("a", "i", "c") if k2 in path)
        nodes.append({"ref": ref, "q": path["q"], "a": path.get("a"), "i": path.get("i"), "c": path.get("c"),
                      "start": (pno, y0), "stop": stop_before(k), "marks": 0, "kids": False})

    # marks belong to the last label above them
    for pno, y0, y1, kind, val in events:
        if kind != "m":
            continue
        owner = None
        for n in nodes:
            if n["start"] <= (pno, y0 + 3):
                owner = n
        if owner:
            owner["marks"] += val
    # A label with no marks and nothing under it is a numbered answer line, or one of
    # several statements its parent's marks cover: its text joins the part above it.
    while True:
        for n in nodes:
            n["kids"] = any(m is not n and m["ref"].startswith(n["ref"] + "(") for m in nodes)
        k = next((k for k, n in enumerate(nodes) if not n["marks"] and not n["kids"] and k > 0), None)
        if k is None:
            break
        nodes[k - 1]["stop"] = nodes[k]["stop"]
        del nodes[k]

    parts = []
    by_ref = {n["ref"]: n for n in nodes}
    for n in nodes:
        if n["kids"]:
            if n["marks"]:                      # a stem that carries marks of its own: a part as well
                pass
            else:
                continue
        if not n["marks"]:
            n["unmarked"] = True
        # stems: each ancestor's text above its first child
        stems, anc = [], n["ref"]
        chain = []
        while (m := re.fullmatch(r"(.*)\([^()]*\)", anc)):
            anc = m.group(1)
            chain.append(anc)
        for a in reversed(chain):
            if a in by_ref:
                an = by_ref[a]
                first_kid = next(m for m in nodes if m["ref"].startswith(a + "("))
                if an["start"] < first_kid["start"]:
                    stems.append((an["start"], first_kid["start"]))
        q_start = by_ref[n["q"]]["start"] if n["q"] in by_ref else n["start"]
        end = n["stop"]
        if n["kids"]:                            # its own text only, above its first child
            first_kid = next(m for m in nodes if m["ref"].startswith(n["ref"] + "("))
            end = (first_kid["start"][0], first_kid["start"][1] - 3)
        parts.append({"q": n["q"], "a": n["a"], "i": n["i"], "c": n["c"], "ref": n["ref"], "marks": n["marks"],
                      "start": n["start"], "end": end, "stems": stems, "qStart": q_start,
                      "unmarked": n.get("unmarked", False)})
    return parts


# ---------------------------------------------------------------- mark scheme

TOTAL_LINE = re.compile(r"(?:Total mark for question|Question)\s*(\d{1,2})\s*(?:/\s*(\d{1,2}))?\s*total|"
                        r"Total (?:mark )?for question\s*(\d{1,2})\s*(?:/\s*(\d{1,2}))?", re.I)


# a part label, then the start of its answer in the same span (not another label)
LABEL_THEN_ANSWER = re.compile(r"\s*(\([a-h]\)|\([ivx]+\)|IV|VI?|I{1,3})\s+(?!\((?:[a-h]|[ivx]+)\)|(?:IV|VI?|I{1,3})\b|\d)\S")


def split_scheme(path, tier, combined=None):
    """{ref: [(page, top, bottom)]} for one tier of a WJEC scheme.

    tier: "Foundation" or "Higher". combined: whether the scheme covers both tiers
    (found from its "n/m" labels or its numbering starting again, when None)."""
    doc = pymupdf.open(path)
    headed = [p for p in range(doc.page_count) if re.search(r"Marking details", doc[p].get_text(), re.I)]
    # the table runs on over pages without its header row; the summary grids after it are not table
    pages = [p for p in range(headed[0], headed[-1] + 1)
             if p in headed or not re.search(r"TIER|TOTAL MARK|Target", doc[p].get_text())] if headed else []
    items = []          # (page, y, x, text) in the label columns
    totals = []         # (page, y, f, h)
    for pno in pages:
        page = doc[pno]
        W, H = page.rect.width, page.rect.height
        M = page.rotation_matrix
        # a little above the header's lower edge: its box can reach down into a first row set close under it
        head_y = max([(r := pymupdf.Rect(b) * M).y0 + 0.6 * r.height for t, b, _ in _spans(page)
                      if t.strip().lower() in ("question", "marking details")] or [0.06 * H])
        # the details column: the leftmost text in the table that is not a label
        body = [(pymupdf.Rect(b) * M).x0 for t, b, _ in _spans(page)
                if (pymupdf.Rect(b) * M).y0 > head_y + 2 and 0.12 * W < (pymupdf.Rect(b) * M).x0 < 0.35 * W
                and not re.fullmatch(r"(?:\d{1,2}\s*(?:/\s*\d{1,2})?|/)?(?:\s*(?:\(\s*[a-h]\s*\)|\([ivx]+\)|I{1,3}|IV|VI?))*", t)
                and not re.fullmatch(r"\s*(?:\(|[a-h]\)|\([a-h]|\(?[ivx]+\)|[ivx]{1,4})\s*", t)
                and not re.fullmatch(r"\s*(?:I{1,3}|IV|VI?)\.\s*", t)
                and not LABEL_THEN_ANSWER.match(t)]   # "(" "b)", a bare "ii", "I.", "II repeat ...": labels
        col_end = min(body) - 2 if body else 0.18 * W
        for t, b, bold in _spans(page):
            r = pymupdf.Rect(b) * M
            if r.y0 <= head_y + 2 or r.y0 > 0.93 * H:
                continue
            if r.x0 < col_end:
                items.append((pno, r.y0, r.x0, t))
        txt_lines = []
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                s = " ".join(sp["text"] for sp in l["spans"]).strip()
                r = pymupdf.Rect(l["bbox"]) * M
                if (m := TOTAL_LINE.search(s)):
                    f, h = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
                    totals.append((pno, r.y0, f, h))
    # one line's labels in reading order, though they sit a fraction of a point apart
    items.sort()
    lined = []
    for it in items:
        if lined and lined[-1][0] == it[0] and it[1] - lined[-1][1] < 3:
            it = (it[0], lined[-1][1], it[2], it[3])
        lined.append(it)
    items = sorted(lined)
    # a part letter printed in pieces: "(" then "b)"
    pieced = []
    for it in items:
        if pieced and pieced[-1][:2] == it[:2] and pieced[-1][3].strip() == "(" and 0 < it[2] - pieced[-1][2] < 15 \
                and re.fullmatch(r"\s*(?:[a-h]|[ivx]+)\)\s*", it[3]):
            pieced[-1] = (it[0], it[1], pieced[-1][2], "(" + it[3].strip())
            continue
        pieced.append(it)
    items = pieced
    # join a shared label printed as pieces on one line: "9", "/", "1"
    side = []
    for it in items:
        if side and side[-1][:2] == it[:2] and 0 < it[2] - side[-1][2] < 20 \
                and re.fullmatch(r"\d{1,2}/?", side[-1][3].strip()) and re.fullmatch(r"/\d{0,2}|\d{1,2}", it[3].strip()) \
                and (side[-1][3].strip().endswith("/") or it[3].strip().startswith("/")):
            side[-1] = (it[0], it[1], side[-1][2], side[-1][3].strip() + it[3].strip())
            continue
        side.append(it)
    items = side
    # join a stacked shared label: "9" over "/" over "2"
    joined = []
    for it in items:
        pno, y, x, t = it
        k = next((k for k in range(len(joined) - 1, -1, -1)
                  if joined[k][0] == pno and abs(joined[k][2] - x) < 6 and 0 < y - joined[k][1] < 45), None)
        if k is not None:
            prev = joined[k][3].strip()
            if re.fullmatch(r"\d{1,2}\s*/?", prev) and re.fullmatch(r"/\s*\d{0,2}|\d{1,2}", t.strip()) \
                    and (prev.endswith("/") or t.strip().startswith("/")):
                joined[k] = (joined[k][0], joined[k][1], joined[k][2], prev + t.strip())
                continue
        joined.append(it)
    items = joined

    # section headings: a scheme that prints each tier in full heads them "FOUNDATION TIER", "HIGHER TIER"
    heading = {}
    for pno in pages:
        page = doc[pno]; H = page.rect.height; M = page.rotation_matrix
        for t, b, _ in _spans(page):
            if (pymupdf.Rect(b) * M).y0 < 0.25 * H and (m := re.fullmatch(r"(FOUNDATION|HIGHER) TIER", t.strip())):
                heading[pno] = "F" if m.group(1) == "FOUNDATION" else "H"
    want = "F" if tier == "Foundation" else "H"
    CELL = re.compile(r"(\d{1,2}(?:\s*/\s*\d{1,2})?)?((?:\s*(?:\([a-h]\)|\([ivx]+\)|(?<![A-Za-z])(?:IV|VI?|I{1,3})(?![A-Za-z])))*)\s*")
    cells = []
    for pno, y, x, t in items:
        t = re.sub(r"\(\s*([a-z]+)\s*\)", r"(\1)", t)        # "(c )"
        t = re.sub(r"^\s*(\d{1,2})\.\s*$", r"\1", t)                  # "1." (2022's schemes)
        t = re.sub(r"^\s*([ivx]{1,4})\s*$", r"(\1)", t)                # a bare numeral "ii" (A2 2019)
        t = re.sub(r"^\s*([a-h])\s*$", r"(\1)", t)                     # a bare letter "b" (AS 2016's run-on row)
        t = re.sub(r"^\s*(I{1,3}|IV|VI?)\.\s*$", r"\1", t)               # "II." (2025)
        if (m := LABEL_THEN_ANSWER.match(t)):
            t = m.group(1)                                              # "II GTP → GDP", "(ii)  C1 has": the label and its answer in one span
        m = CELL.fullmatch(t.strip())
        if m and (m.group(1) or m.group(2).strip()):
            cells.append((pno, y, x, m.group(1), m.group(2)))
    qx = {}                     # the question column's place on each page
    for pno, _, x, q, _ in cells:
        if q:
            qx[pno] = min(qx.get(pno, x), x)
    plain = [int(q) for pno, _, x, q, _ in cells if q and "/" not in q and x < qx[pno] + 8]
    both_headed = len(set(heading.values())) > 1
    if combined is None:
        combined = (any(q and "/" in q for _, _, _, q, _ in cells) or len(set(heading.values())) > 1
                    or any(plain[k] < plain[k - 1] for k in range(1, len(plain))))

    labs = []                   # (page, y, ref or None)
    section, prev_plain, q = "F", 0, None
    cur = {"a": None, "i": None, "c": None}
    for pno, y, x, qn, rest in cells:
        if pno in heading and both_headed:
            if heading[pno] != section:
                prev_plain = 0
            section = heading[pno]
        if qn and x < qx[pno] + 8:
            m = re.fullmatch(r"(\d{1,2})(?:\s*/\s*(\d{1,2}))?", qn)
            f, h = int(m.group(1)), m.group(2) and int(m.group(2))
            if not combined:
                num = f
            elif h:
                num = f if want == "F" else h
            else:
                if not both_headed and section == "F" and f < prev_plain:
                    section = "H"
                prev_plain = f
                num = f if section == want else None
            if num and str(num) == q and not rest.strip():
                continue          # "4" again heading a run-on page: what follows it ("(iv)") is still 4(b)'s, or a new "(d)"
            if not (num and str(num) == q):
                cur = {"a": None, "i": None, "c": None}
            q = str(num) if num else None
        elif qn:
            continue
        for a_, i_, c_ in re.findall(r"\(([a-h])\)|\(([ivx]+)\)|(IV|VI?|I{1,3})", rest):
            if a_:
                cur = {"a": a_, "i": None, "c": None}
            elif i_ in NUMERALS:
                if i_ == cur["i"] and q:            # a numeral printed twice: one of them is a misprint
                    stem = q + (f"({cur['a']})" if cur["a"] else "")
                    if not any(l[2] and l[2].startswith(stem + "(i)") for l in labs):
                        labs[:] = [(a, b, r.replace(stem + f"({i_})", stem + "(i)", 1) if r and r.startswith(stem + f"({i_})") else r)
                                   for a, b, r in labs]       # the first was meant as (i)
                    elif NUMERALS.index(i_) + 1 < len(NUMERALS):
                        i_ = NUMERALS[NUMERALS.index(i_) + 1]  # the second was meant as the next
                cur = {"a": cur["a"], "i": i_, "c": None}
            elif c_:
                cur = {**cur, "c": c_}
        labs.append((pno, y, q and q + "".join(f"({cur[k]})" for k in ("a", "i", "c") if cur[k])))
    # a label repeated on one line (the "(a)" and "(i)" columns) keeps the deepest ref
    dedup = []
    for l in labs:
        if dedup and dedup[-1][0] == l[0] and abs(dedup[-1][1] - l[1]) < 4:
            if l[2] is None or (dedup[-1][2] and dedup[-1][2].count("(") > l[2].count("(")):   # depth, not length: "(iii)" vs "(iv)"
                continue
            dedup[-1] = l
        else:
            dedup.append(l)
    out = {}
    last = (pages[-1], doc[pages[-1]].rect.height) if pages else (0, 0)
    for k, (pno, y, ref) in enumerate(dedup):
        if not ref:
            continue
        nxt = dedup[k + 1][:2] if k + 1 < len(dedup) else last
        ends = [(tp, ty + 15) for tp, ty, *_ in totals if (tp, ty) > (pno, y) and tp < nxt[0]]
        if ends:
            nxt = min(ends)           # "Question 5 total": what follows is the next question's, labelled or not
        out.setdefault(ref, []).extend(_strips(doc, pages, (pno, y - 3), (nxt[0], nxt[1] - 3)))
    return doc, out


def _strips(doc, pages, start, end):
    out = []
    for pno in range(start[0], end[0] + 1):
        if pno not in pages:
            continue
        page = doc[pno]
        H = page.rect.height
        M = page.rotation_matrix
        heads = [(pymupdf.Rect(b) * M).y1 for t, b, _ in _spans(page) if t.strip().lower() in ("question", "marking details")]
        top = start[1] if pno == start[0] else (max(heads) + 6 if heads else 0.08 * H)
        foot = [(pymupdf.Rect(b) * M).y0 for t, b, _ in _spans(page) if "WJEC CBAC" in t]
        page_bottom = (min(foot) - 22) if foot else 0.9 * H
        bottom = min(end[1], page_bottom) if pno == end[0] else page_bottom
        if bottom - top > 6:
            out.append((pno, top, bottom))
    return out


def rows_for(ms, ref):
    """Scheme rows for a part: exact, else its parent, else its children."""
    if ref in ms:
        return ms[ref]
    r = ref
    while (m := re.fullmatch(r"(.*)\([^()]*\)", r)):
        r = m.group(1)
        if r in ms:
            return ms[r]
    return [x for k in ms if k.startswith(ref + "(") for x in ms[k]]
