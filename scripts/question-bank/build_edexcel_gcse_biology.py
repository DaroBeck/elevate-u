"""Index Pearson Edexcel GCSE Biology (1BI0) past papers into question-bank parts (as build_edexcel_chemistry).

    python3 build_edexcel_chemistry.py papers.json out.json

papers.json is as for build_ocr_biology.py. Each question paper is split by
pearson_split, each part's mark-scheme rows found by ocr_split.split_scheme
(Pearson's tables are labelled "1(b)(i)" in a "Question Number" column), and
each part tagged with ElevateU's own subdivisions of the specification
(edexcel_chemistry_topics), limited to the topics its paper assesses.
"""
import json
import math
import re
import sys

import pymupdf

import ocr_split
import pearson_split
from build_ocr_biology import classify_skills, combine, difficulty, lead_ins, pick, title_for
import importlib
import os

# The topics module: GCSE Biology by default; TOPICS=edexcel_a_level_biology_a_topics for A level Biology A, and so on.
_topics = importlib.import_module(os.environ.get("TOPICS", "edexcel_gcse_biology_topics"))
PAPER_TOPICS, TOPICS = _topics.PAPER_TOPICS, _topics.TOPICS


def topic_of(key):
    return key.split(".")[0]

MARGIN = re.compile(r"DO NOT WRITE IN THIS AREA|\*P\d+[A-Z]*\d*\*|Turn over|[-]+|\.{4,}")

COMPILED = {
    code: [(re.compile(r"(?<![\w-])(?:" + (m.group(1) if (m := re.fullmatch(r"(.*):(\d+)", t)) else t) + r")(?![\w-])", re.I),
            int(m.group(2)) if m else 1) for t in terms]
    for code, terms in TOPICS.items()
}

# Parts whose wording names no topic keyword, filed by reading the question:
# (paper, session, part) -> codes.
TOPIC_OVERRIDES = getattr(_topics, "TOPIC_OVERRIDES", {})


def topic_scores(text, allowed):
    scores = {}
    for code, pats in COMPILED.items():
        if topic_of(code.split(".")[0]) not in allowed:
            continue
        s = sum(w * (1 + math.log(n)) for pat, w in pats if (n := len(pat.findall(text))))
        if s:
            scores[code] = s
    return scores


def qp_text(doc, regs):
    """A question paper's text in regions, inside the "DO NOT WRITE IN THIS AREA" margins."""
    out = []
    for pno, top, bottom in regs:
        page = doc[pno]; W = page.rect.width
        out.append(page.get_text("text", clip=pymupdf.Rect(0.055 * W, top, 0.94 * W, bottom)))
    return " ".join(out)


def clean(text):
    return re.sub(r"\s+", " ", MARGIN.sub(" ", text)).strip()


def is_mcq(doc, regs):
    """Pearson's multiple choice: the options A to D in bold, in a column left of their text."""
    letters = set()
    for pno, top, bottom in regs:
        page = doc[pno]; W = page.rect.width
        for t, (x0, y0, x1, y1), bold in ocr_split._spans(page):
            if bold and len(t) == 1 and t in "ABCD" and top <= y0 <= bottom and 0.1 * W < x0 < 0.8 * W:
                letters.add(t)
    return letters == set("ABCD")


ANSWER = re.compile(r"(?:only\s+)?correct\s+answer\s+is\s+([A-D])\b", re.I)


def trim_scheme(md, rows):
    """Pearson repeats the table's header row above each question's rows: end a
    row's region above a header that falls inside it."""
    out = []
    for pno, top, bottom in rows:
        page = md[pno]; M = page.rotation_matrix
        heads = [(pymupdf.Rect(b) * M).y0 for t, b, _ in ocr_split._spans(page) if t in ("Question", "Questio")]
        cut = [y for y in heads if top + 12 < y < bottom]
        bottom = min(cut) - 4 if cut else bottom
        if bottom - top > 10:
            out.append((pno, top, bottom))
    return out


def mcq_answer(ms_text):
    """"The only correct answer is B", else the one letter not listed as "X is not correct"."""
    if (m := ANSWER.search(ms_text)):
        return m.group(1).upper()
    wrong = set(re.findall(r"\b([A-D])\s+is\s+(?:not\s+|in)correct", ms_text))
    if len(wrong) == 3:
        return next(iter(set("ABCD") - wrong))
    m = re.match(r"\s*\d{1,2}(?:\([a-h]\))?(?:\([ivx]+\))?\s+([A-D])\b(?!\s+is\b)", ms_text)   # 2016: the letter alone
    return m.group(1) if m else None


# Scheme rows with no question label: (paper, session, part) -> (labelled row above, its region).
UNLABELLED_ROWS = getattr(_topics, "UNLABELLED_ROWS", {})

# Rows whose table has no ruled lines, so the row found above the label starts
# too high and swallows the row before: (paper, session, part) -> regions, read
# from the scheme's page.
SCHEME_REGIONS = {
    ("1BI0/2F", "June 2019", "3(a)(ii)"): [(9, 358.0, 470.0)],
    ("1BI0/2F", "June 2019", "3(b)"): [(9, 522.0, 620.3)],
    ("1BI0/1H", "June 2019", "5(b)(i)"): [(14, 235.0, 697.4)],
    **getattr(_topics, "SCHEME_REGIONS", {}),
}


def build(papers):
    out = []
    for p in papers:
        if p.get("skip"):
            continue
        faint = pearson_split.FAINT_MARKS.get((p["code"], p["session"]), ())
        # A scanned paper is split from its OCR text layer (ocr_scan.py), cut from the scan.
        doc, parts, total, totals = pearson_split.split_paper(p.get("scan_file") or p["qp_file"], faint, ocr="scan_file" in p)
        got = sum(x["marks"] for x in parts)
        total = total or p.get("total")            # a scan's total may not read: its list entry gives it
        if not parts or got != total:
            print("skipped:", p["code"], p["session"], "marks", got, "of", total, file=sys.stderr)
            continue
        md, ms = ocr_split.split_scheme(p["ms_file"], centred_labels=True)
        # A first part whose "(a)" the splitter missed: "4" beside "4(b)(i)…" when the scheme has "4(a)".
        for x in parts:
            q = x["q"]
            if (x["ref"] == q and f"{q}(a)" in ms and any(y["q"] == q and y is not x for y in parts)
                    and not any(y["ref"].startswith(f"{q}(a)") for y in parts)):
                x["ref"] = f"{q}(a)"
        # "1 (a) Figure 1 shows..." on one line: the splitter misses that "(a)",
        # so its numerals come out as "1(i)", "1(ii)" (and a lone first "(i)" as "1").
        for k, x in enumerate(parts):
            q, ref = x["q"], x["ref"]
            m = re.fullmatch(r"(\d+)\(([ivx]+)\)", ref)
            following = parts[k + 1]["ref"] if k + 1 < len(parts) else ""
            if m and ref not in ms and f"{q}(a)({m.group(2)})" in ms and not any(y["ref"] == f"{q}(a)({m.group(2)})" for y in parts):
                x["ref"] = f"{q}(a)({m.group(2)})"
            elif ref == q and ref not in ms and following == f"{q}(ii)" and f"{q}(a)(i)" in ms:
                x["ref"] = f"{q}(a)(i)"
        # Rows Pearson printed without their label, filed under the row above them.
        for (code, session, ref), (above, index) in UNLABELLED_ROWS.items():
            if (code, session) == (p["code"], p["session"]) and ref not in ms:
                ms[ref] = [ms[above].pop(index)]
        shared = lead_ins(doc, parts, p)
        allowed = PAPER_TOPICS[p["code"]]
        qtexts, q_ms = {}, {}
        for q in dict.fromkeys(x["q"] for x in parts):
            q_parts = [x for x in parts if x["q"] == q]
            qtexts[q] = clean(qp_text(doc, ocr_split.regions(doc, q_parts[0]["qStart"], q_parts[-1]["end"])))
        for x in parts:
            rows = ocr_split.scheme_rows_for(ms, x["ref"])
            q_ms[x["q"]] = q_ms.get(x["q"], "") + (" " + ocr_split.part_text(md, rows) if rows else "")
        for x in parts:
            own = ocr_split.regions(doc, x["start"], x["end"])
            stems = ocr_split.join_strips(
                [r for a, b in shared.get(x["q"], []) for r in ocr_split.regions(doc, a, b, pad_top=0, pad_bottom=-2)]
                + [r for a, b in x["stems"] for r in ocr_split.regions(doc, a, b, pad_bottom=-2)])
            own_text = clean(qp_text(doc, own))
            stem_text = clean(qp_text(doc, stems))
            rows = SCHEME_REGIONS.get((p["code"], p["session"], x["ref"])) or trim_scheme(md, ocr_split.scheme_rows_for(ms, x["ref"]))
            ms_text = ocr_split.part_text(md, rows) if rows else ""
            mcq = x["marks"] == 1 and is_mcq(doc, own)
            answer = mcq_answer(ms_text) if mcq else None
            levels = bool(re.search(r"level of response|indicative content|Level 3", ms_text, re.I)) or x["ref"].startswith("*")
            fmt = "multiple-choice" if mcq else ("extended-response" if levels or x["marks"] >= 6 else "structured")
            scores = combine((topic_scores(own_text, allowed), 1.6), (topic_scores(stem_text, allowed), 0.5),
                             (topic_scores(ms_text, allowed), 0.8), (topic_scores(qtexts[x["q"]], allowed), 0.25),
                             (topic_scores(q_ms[x["q"]], allowed), 0.1))
            codes = TOPIC_OVERRIDES.get((p["code"], p["session"], x["ref"])) or pick(scores)
            skills = classify_skills(stem_text + " " + own_text, own_text, ms_text)
            out.append({
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": p.get("title"),
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": answer, "levels": levels,
                "difficulty": difficulty(x["marks"], fmt, skills, ms_text, levels),
                "prompt": title_for(re.sub(r"\(\d{1,2}\)", " ", own_text)),
                "stemRegions": [list(r) for r in stems], "ownRegions": [list(r) for r in own],
                "schemeRegions": [list(r) for r in rows], "insertRegions": [],
                "text": own_text[:600],
            })
        print(p["code"], p["session"], len(parts), "parts", file=sys.stderr)
    return out


if __name__ == "__main__":
    rows = build(json.load(open(sys.argv[1])))
    json.dump(rows, open(sys.argv[2], "w"), indent=1)
    print(len(rows), "parts")
