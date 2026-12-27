"""CCEA GCSE Mathematics mark schemes, split into the rows of each question part.

A CCEA scheme is one table running over its pages: the question number in the
first column (x about 7% of the page), its part letter "(a)" in the next
(about 11%), a numeral "(i)" in the next (about 15%), and the marks
"AVAILABLE MARKS" at the right. Answers in the table also put numbers in those
columns (a fraction's "2" over "5"), so a label counts only when it is the next
one the question paper prints: each part's rows run from its label to the next
part's.

    split_scheme(path, refs) -> (doc, {ref: [(page, top, bottom)]}, missing)
"""
import re

import pymupdf

LEAD = re.compile(r"\s*(\d{1,2})?\s*((?:\(\s*(?:[a-h]|[ivx]{1,4})\s*\)\s*)*)")


def _ref_parts(ref):
    m = re.fullmatch(r"(\d+)((?:\([^()]+\))*)", ref)
    return m.group(1), re.findall(r"\(([^()]+)\)", m.group(2))


def split_scheme(path, refs):
    doc = pymupdf.open(path)
    pages = [p for p in range(doc.page_count) if "AVAILABLE" in doc[p].get_text()]
    if not pages:
        return doc, {}, list(refs)
    events = []           # (page, y, q or None, [labels])
    for pno in pages:
        page = doc[pno]
        W, H = page.rect.width, page.rect.height
        head = 0.035 * H     # the "AVAILABLE MARKS" header sits beside the first row, not above it
        spans = sorted((s for b in page.get_text("dict")["blocks"] for l in b.get("lines", []) for s in l["spans"]
                        if head <= s["bbox"][1] <= 0.945 * H and s["bbox"][0] <= 0.2 * W and s["text"].strip()),
                       key=lambda s: (round(s["bbox"][1] / 3), s["bbox"][0]))
        glued = []          # a label set in two spans ("(b" ")", "(" "b)") is one
        for s in spans:
            g = glued[-1] if glued else None
            if g and abs(g["bbox"][1] - s["bbox"][1]) < 3 and 0 <= s["bbox"][0] - g["bbox"][2] < 1.5 and re.search(r"\(\s*\w*$", g["text"]):
                g["text"] += s["text"]
                g["bbox"] = (g["bbox"][0], g["bbox"][1], s["bbox"][2], s["bbox"][3])
            else:
                glued.append({"text": s["text"], "bbox": tuple(s["bbox"])})
        for s in glued:
            x0, y0 = s["bbox"][0], s["bbox"][1]
            m = LEAD.match(s["text"])
            if len(s["text"]) - len(s["text"].lstrip()) > 3 and not s["text"].lstrip().startswith("("):
                continue            # indented working ("              4 "), not a label
            q, labs = m.group(1), re.findall(r"\(\s*([a-h]|[ivx]{1,4})\s*\)", m.group(2))
            if q and x0 > 0.085 * W:
                q = None            # a number in the answer column
                labs = []
            if q and m.end() < len(s["text"].rstrip()) and not labs and not re.match(r"\s", s["text"][m.end(1):m.end(1) + 1] or " "):
                q = None            # "18AC": not a label
            if q or labs:
                events.append((pno, y0, q, labs, x0))
    events.sort(key=lambda e: (e[0], round(e[1]), e[4]))
    # walk the paper's refs in order, taking each label as it comes
    want = [(_ref_parts(r), r) for r in refs]
    k = 0
    found = []            # (page, y, ref)
    cur_q, cur = None, []
    for pno, y, q, labs, x in events:
        if k >= len(want):
            break
        if q and cur_q is not None and q != cur_q and not 0 < int(q) - int(cur_q) <= 2:
            q = None            # a number in the working ("40 – 32 = 8"), not the next question
        if q:
            if q != want[k][0][0]:
                # a question whose parts the paper split but the scheme did not, or noise
                nxt = next((j for j in range(k, len(want)) if want[j][0][0] == q), None)
                if nxt is None:
                    continue
                k = nxt
            cur_q, cur = q, []
        elif cur_q is None:
            continue
        for lab in labs:
            cur = [lab] if re.fullmatch(r"[a-h]", lab) else cur[:1] + [lab]
        ref = cur_q + "".join(f"({c})" for c in cur)
        if labs and any(r == ref for _, _, r in found) and k < len(want) and want[k][0][0] == cur_q:
            ref = want[k][1]        # a misprinted label ("(a)" again for "(c)"): the question's next part
        # match: this event is the start of the wanted ref, or of a later one in the same question
        hit = next((j for j in range(k, len(want)) if want[j][1] == ref), None)
        if hit is None:
            # a scheme row for a parent ("3" while the paper wants "3(a)") starts that part
            hit = next((j for j in range(k, len(want)) if want[j][1].startswith(ref + "(") or ref.startswith(want[j][1] + "(")), None)
            if hit is not None and want[hit][0][0] != cur_q:
                hit = None
        if hit is not None and (not found or found[-1][2] != want[hit][1]):
            found.append((pno, y, want[hit][1]))
            k = hit + 1
    # rows: each found ref to the next
    out = {}
    last = pages[-1]
    for i, (pno, y, ref) in enumerate(found):
        end = found[i + 1][:2] if i + 1 < len(found) else (last, _bottom(doc[last]))
        out[ref] = _strips(doc, pages, (pno, y - 3), (end[0], end[1] - 3))
    # a part the scheme gives no row of its own (its "(b)" covers the paper's (b)(i) and (b)(ii), or the
    # question has one table row) shares the rows of the part before it in the same question
    shared = {}
    for i, r in enumerate(refs):
        if r not in out:
            q = _ref_parts(r)[0]
            prev = next((refs[j] for j in range(i - 1, -1, -1) if _ref_parts(refs[j])[0] == q and refs[j] in out), None)
            if prev:
                out[r] = shared[r] = out[prev]
    missing = [r for r in refs if r not in out]
    return doc, out, missing


def _top(page):
    H = page.rect.height
    tops = [s["bbox"][1] for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])
            for s in l["spans"] if s["text"].strip() and s["bbox"][1] > 0.035 * H and s["bbox"][0] < 0.8 * page.rect.width]
    return (min(tops) - 3) if tops else 0.045 * H


def _bottom(page):
    H = page.rect.height
    foot = [s["bbox"][1] for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])
            for s in l["spans"] if s["bbox"][1] > 0.945 * H and s["text"].strip()]
    # the last table text above the footer
    body = [s["bbox"][3] for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])
            for s in l["spans"] if s["text"].strip() and s["bbox"][1] < (min(foot) - 2 if foot else 0.94 * H)]
    return min((max(body) + 4) if body else 0.92 * H, (min(foot) - 1) if foot else 0.945 * H)


def _strips(doc, pages, start, end):
    out = []
    for pno in range(start[0], end[0] + 1):
        if pno not in pages:
            continue
        page = doc[pno]
        top = start[1] if pno == start[0] else _top(page)
        bottom = min(end[1], _bottom(page)) if pno == end[0] else _bottom(page)
        if bottom - top > 6:
            out.append((pno, top, bottom))
    return out


def question_totals(doc, out, total=None):
    """{question: marks} from the scheme's "AVAILABLE MARKS" column, over each question's rows.

    The column ends with the paper's total, labelled "Total" or not: a last number
    equal to the sum of all the others, or to the paper's total, is that, not the last question's marks."""
    seen = []             # (question, marks) in reading order
    done = set()          # a strip that two parts share counts once
    for ref, strips in out.items():
        q = re.match(r"\d+", ref).group(0)
        for pno, top, bottom in strips:
            if (pno, top, bottom) in done:
                continue
            done.add((pno, top, bottom))
            page = doc[pno]
            W = page.rect.width
            spans = [s for b in page.get_text("dict")["blocks"] for l in b.get("lines", []) for s in l["spans"]]
            nums = sorted((s["bbox"][1], int(s["text"])) for s in spans
                          if s["bbox"][0] > 0.84 * W and top <= s["bbox"][1] < bottom and re.fullmatch(r"\d{1,3}", s["text"].strip()))
            seen += [(q, v) for _, v in nums]
    if len(seen) > 1 and seen[-1][1] in (sum(v for _, v in seen[:-1]), total):
        seen.pop()
    tot = {}
    for q, v in seen:
        tot[q] = tot.get(q, 0) + v
    return tot


def paper_total(doc):
    m = re.search(r"total mark for this paper is\s*(\d+)", doc[0].get_text())
    return int(m.group(1)) if m else None
