"""Split a Pearson Edexcel A Level Mathematics mark scheme into each part's rows.

Each question has its own table, headed "Question | Scheme | Marks | AOs", with
the part labels in bold in the Question column ("1(a)", "2 (a)", then "(b)",
"(i)"), each part closing with its marks in brackets, "(3)", and the question
with "(8 marks)". Below the table come the question's notes ("Notes:"), often
in sections labelled "(a)(i)", "1b" or "(b)". A part's scheme is its table rows
and its own notes section, or all the notes when they have no sections.

    md, ms = split_scheme(path)    # ms: {"2(a)": [(page, top, bottom), ...]}
"""
import re

import pymupdf

from ocr_split import _spans

LABEL = re.compile(r"(\d{1,2})?\.?\s*(?:\(?([a-h])\)?)?\s*(?:\(?([ivx]+)\)?)?\s*:?")
TOTAL = re.compile(r"\(\s*\d{1,2}\s*marks?\s*\)", re.I)


def _lines(page):
    """Bold-aware text lines: spans grouped by baseline, left to right."""
    rows = []
    for t, b, bold in _spans(page):
        for row in rows:
            if abs(row["y"] - b[3]) < 3:
                row["spans"].append((t, b, bold))
                break
        else:
            rows.append({"y": b[3], "spans": [(t, b, bold)]})
    for row in rows:
        row["spans"].sort(key=lambda s: s[1][0])
        row["top"] = min(s[1][1] for s in row["spans"])
    return sorted(rows, key=lambda r: r["top"])


def _parse(lab):
    """(number, part, numeral) of a label: "2 (a)", "(b)(i)", "4a", "3(i)(a)" (part "i)(a")."""
    if (m := re.fullmatch(r"(\d{1,2})?\.?\s*\(([ivx]+)\)\s*\(([a-h])\)", lab)):
        return m.group(1), f"{m.group(2)})({m.group(3)}", None
    m = LABEL.fullmatch(lab)
    return m.groups() if m and any(m.groups()) else None


def _is_head(ln):
    """The table's header row: "Question" (2018: "Qu 4") ... "Scheme" (or "Scheme for ...")."""
    t0, _, bold0 = ln["spans"][0]
    return bool(bold0 and re.fullmatch(r"(?:Question|Qu)(?:\s*\d{1,2}.*)?", t0)
                and any(t.startswith("Scheme") for t, _, _ in ln["spans"][1:]))


def _label_text(spans, x_max):
    """The bold text at the start of a line, left of x_max, joined: "2 (a)"."""
    out, end = [], None
    for t, b, bold in spans:
        if b[0] >= x_max or not bold or (end is not None and b[0] - end > 8):
            break
        out.append(t)
        end = b[2]
    return " ".join(out).strip()


def split_scheme(path):
    doc = pymupdf.open(path)
    events = []                    # (page, y, kind, value): head, label, total, notes
    qx0 = scheme_x = None
    for pno, page in enumerate(doc):
        H, W = page.rect.height, page.rect.width
        lines = _lines(page)
        head = next((ln for ln in lines if _is_head(ln)), None)
        if head:                   # pages that continue a table may repeat no header: keep the last one's column
            qx0 = head["spans"][0][1][0]
            scheme_x = next(b[0] for t, b, _ in head["spans"] if t.startswith("Scheme"))
        elif qx0 is None:
            continue
        for ln in lines:
            if ln["top"] < 0.01 * H or ln["top"] > 0.94 * H:
                continue
            t0, b0, bold0 = ln["spans"][0]
            if _is_head(ln):
                events.append((pno, ln["top"], "head", None))
                # "Qu 1" (2018), "Question 10 (i)" (2019): the header names the part.
                if (m := re.fullmatch(r"(?:Question|Qu)\s*(\d{1,2}.*)", t0)) and (n := _parse(m.group(1))):
                    events.append((pno, ln["top"] + 14, "label", n + (20,)))
                continue
            if any(TOTAL.fullmatch(t) for t, b, bold in ln["spans"] if bold and b[0] > 0.7 * W):
                events.append((pno, ln["top"], "total", None))
                continue
            if bold0 and (m := re.match(r"(?:Notes?|General Guidance)(?=\s*(?::|for\b|$))(?:.*?\bfor\s+(?:part\s+)?((?:\([a-h]\))(?:\([ivx]+\))?))?", t0)):
                events.append((pno, ln["top"], "notes", m.group(1)))     # "Notes for (b)": that part's
                continue
            # A part label: bold, in the Question column (the notes' labels sit a little
            # further left); a bare letter only in brackets ("d" of "dM1" is no label).
            lab = _label_text(ln["spans"], min(scheme_x - 10, qx0 + 70))
            # A bare letter ("b", 2023) only in the table's label position.
            if (lab and qx0 - 20 <= b0[0] <= qx0 + 28 and (n := _parse(lab))
                    and (n[0] or "(" in lab or b0[0] - qx0 >= 8)):
                events.append((pno, ln["top"], "label", n + (b0[0] - qx0,)))
                continue
            # 2018's statistics: plain "(b)" at the start of the row's text.
            if qx0 - 20 <= b0[0] <= qx0 + 28 and (m := re.match(r"\(([a-h])\)\s*(?:\(([ivx]+)\))?(?!\w)", t0)):
                events.append((pno, ln["top"], "label", (None, m.group(1), m.group(2), b0[0] - qx0)))
    events.sort(key=lambda e: (e[0], e[1]))

    ms, notes = {}, {}             # notes: {question: {section ref or "": [regions]}}
    q = sub = None
    totalled = False               # the current question's "(N marks)" seen
    mode = None                    # "table" or "notes"
    open_at, open_ref = None, None

    def close(at):
        nonlocal open_at, open_ref
        if open_at is None:
            return
        regions = _span_regions(doc, open_at, at)
        if mode == "table":
            ms.setdefault(open_ref, []).extend(regions)
        else:
            notes.setdefault(q, {}).setdefault(open_ref, []).extend(regions)
        open_at, open_ref = None, None

    for pno, y, kind, val in events:
        if kind == "head":
            # A row running on to the next page resumes under the repeated header.
            carry = open_ref if mode == "table" else None
            close((pno, y - 2))
            mode = "table"
            if carry is not None:
                open_at, open_ref = (pno, y + 14), carry
            continue
        # The next question's table, begun on a new page with no header row.
        # Notes printed between a question's parts: its table resumes at the next label in
        # the Question column (the notes' own labels sit further left).
        if kind == "label" and mode == "notes" and q is not None and (
                (val[0] and int(val[0]) > int(q)) or (not totalled and val[3] >= 8)):
            close((pno, y - 2))
            mode = "table"
        if kind == "label" and mode == "table":
            num, letter, roman, _ = val
            close((pno, y - 2))
            if num and num != q:
                totalled = False
            if num:
                q, sub = num, None
            if letter:
                sub = letter
            if q is None:
                continue
            ref = q + (f"({sub})" if sub else "") + (f"({roman})" if roman else "")
            open_at, open_ref = (pno, y - 2), ref
            continue
        if kind == "total" and mode == "table":
            totalled = True
            close((pno, y + 16))
            mode = None
            continue
        if kind == "notes" and q is not None:
            close((pno, y - 2))
            mode = "notes"
            open_at, open_ref = (pno, y - 2), val or ""
            continue
        if kind == "label" and mode == "notes" and val[1]:
            num, letter, roman, _ = val
            if num and num != q:
                continue
            close((pno, y - 2))
            open_at, open_ref = (pno, y - 2), f"({letter})" + (f"({roman})" if roman else "")
    close((doc.page_count - 1, doc[-1].rect.height * 0.93))

    # Each part's own notes section, else the notes the question's parts share.
    for ref in list(ms):
        qn = re.match(r"\d+", ref).group(0)
        secs = notes.get(qn, {})
        tail = ref[len(qn):]
        own = [r for k, rs in secs.items() if k and (k == tail or tail.startswith(k) or k.startswith(tail)) for r in rs]
        shared = secs.get("", [])
        labelled = any(k for k in secs)
        ms[ref] = _merge(ms[ref] + (shared if not labelled or not own else []) + own)
    return doc, ms


def _span_regions(doc, start, end):
    """(page, top, bottom) strips from start to end, page by page."""
    out = []
    for pno in range(start[0], end[0] + 1):
        H = doc[pno].rect.height
        top = start[1] if pno == start[0] else 0.05 * H
        bottom = end[1] if pno == end[0] else 0.93 * H
        if bottom - top > 6:
            out.append((pno, top, bottom))
    return out


def _merge(regions):
    out = []
    for r in sorted(set(regions)):
        if out and out[-1][0] == r[0] and r[1] <= out[-1][2] + 2:
            out[-1] = (r[0], out[-1][1], max(out[-1][2], r[2]))
        else:
            out.append(r)
    return out
