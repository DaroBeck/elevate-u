"""Index OCR A Level Mathematics B (MEI) (H640/H630) past papers into question-bank parts.

    python3 build_mei_maths.py papers.json out.json

papers.json is as for build_ocr_biology.py. The papers are in OCR's house
layout, so they are split by ocr_split; each part is tagged with ElevateU's own
subdivisions of the specification (mei_maths_topics), limited to the topics its
paper examines. Paper 3's comprehension section (questions on an article in a
separate insert) is kept with the article's pages as each question's lead-in,
when the paper has its insert (`insert_file`); without one it is left out.
"""
import json
import math
import re
import sys

import pymupdf

import ocr_split
from build_ocr_biology import combine, difficulty, lead_ins, pick, title_for
from mei_maths_topics import PAPER_TOPICS, TOPICS

ocr_split.ROMAN.discard("x")          # "(x)" in a mark scheme is f(x), never a part


def compile_topics(topics):
    """{code: [(pattern, weight)]} for a {code: ["term", "term:3"]} table."""
    return {
        code: [(re.compile(r"(?<![\w-])(?:" + (m.group(1) if (m := re.fullmatch(r"(.*):(\d+)", t)) else t) + r")(?![\w-])", re.I),
                int(m.group(2)) if m else 1) for t in terms]
        for code, terms in topics.items()
    }


COMPILED = compile_topics(TOPICS)

# Parts whose wording names no topic keyword, filed by reading the question.
TOPIC_OVERRIDES = {
    ("H640/02", "June 2024", "1"): ["P5.1"],
    ("H640/03", "June 2024", "3"): ["P9.5"],
    ("H640/01", "June 2023", "3"): ["P9.5"],
    ("H640/02", "June 2022", "1"): ["P7.5"],
    ("H640/02", "November 2021", "3"): ["P2.3"],
    ("H640/03", "November 2021", "8"): ["P2.1"],
    ("H640/01", "November 2020", "1"): ["P2.1"],
    ("H640/03", "November 2020", "1"): ["P6.1"],
    ("H640/03", "June 2019", "4"): ["P2.1"],
    ("H640/03", "June 2019", "7(a)"): ["P8.2"],
    ("H640/03", "June 2019", "7(b)"): ["P8.2"],
    ("H640/02", "June 2018", "1"): ["P2.1"],
    ("H640/02", "June 2018", "7"): ["P9.5"],
    ("H640/03", "June 2018", "7"): ["P2.4", "P2.3"],
    ("H630/02", "June 2019", "1"): ["P2.1"],
    ("H640/02", "June 2022", "2"): ["P6.3"],
    ("H630/02", "June 2024", "1"): ["P2.4"],
    # Comprehension questions on the article, filed by what they ask.
    ("H640/03", "June 2023", "15"): ["P6.1"],
    ("H640/03", "June 2019", "13(a)(i)"): ["P5.2"],
    ("H640/03", "June 2019", "13(a)(ii)"): ["P5.2"],
    ("H640/03", "June 2019", "13(b)(i)"): ["P5.2"],
    ("H640/03", "June 2019", "13(b)(ii)"): ["P5.2"],
    ("H640/03", "Sample assessment papers", "1"): ["P2.5"],
    ("H640/03", "Sample assessment papers", "4"): ["P8.2"],
    ("H630/01", "Sample assessment papers", "1"): ["P2.1"],
}

# Expected totals, for papers whose cover does not print one OCR's splitter reads.
TOTALS = {"H640/01": 100, "H640/02": 100, "H640/03": 75, "H630/01": 70, "H630/02": 70}

COMPREHENSION = re.compile(r"refer to the article on the Insert", re.I)


def article_pages(path):
    """The insert's article: every page but the cover and the copyright page, down to its footer."""
    doc = pymupdf.open(path)
    out = []
    for pno in range(doc.page_count):
        page = doc[pno]; H = page.rect.height
        text = page.get_text()
        if re.search(r"INFORMATION FOR CANDIDATES|INSTRUCTIONS?\b", text) or re.search(r"Copyright Information", text):
            continue
        blocks = [b for b in page.get_text("blocks") if 0.06 * H < b[1] < 0.93 * H and b[4].strip()
                  and not re.fullmatch(r"\s*(\d{1,2}|H640/03/I \w+|© OCR \d{4}|Turn over)\s*", b[4])]
        boxes = [(b[1], b[3]) for b in blocks]
        boxes += [(r.y0, r.y1) for img in page.get_images() for r in page.get_image_rects(img[0])
                  if r.height > 20 and 0.06 * H < r.y1 and r.y0 < 0.93 * H]
        if boxes:
            out.append((pno, max(0.06 * H, min(t for t, _ in boxes) - 6), min(0.93 * H, max(b for _, b in boxes) + 6)))
    return out
CALC = re.compile(r"\bcalculat|\bfind the value|\bdetermine\b|\bgive your answer|significant figures?|decimal places?|\bevaluate\b|\bsolve\b", re.I)
PROOF = re.compile(r"\bprove\b|\bshow that\b|\bproof\b|\bdisprove\b", re.I)
MODEL = re.compile(r"\bmodel(led|ling)?\b|\bassumption|\brefine\b|\bcriticise\b|\bcomment on\b", re.I)
DATA = re.compile(r"\b(Fig\.|Figure|Table)\s*\d|\blarge data set\b|\bspreadsheet\b|\boutput\b", re.I)


def topic_scores(text, allowed, compiled=COMPILED):
    scores = {}
    for code, pats in compiled.items():
        if code.split(".")[0] not in allowed:
            continue
        s = sum(w * (1 + math.log(n)) for pat, w in pats if (n := len(pat.findall(text))))
        if s:
            scores[code] = s
    return scores


def skills_of(qtext, own_text):
    out = []
    if CALC.search(own_text):
        out.append("calculation")
    if PROOF.search(own_text):
        out.append("proof")
    if MODEL.search(own_text):
        out.append("modelling")
    if DATA.search(qtext):
        out.append("data-interpretation")
    return out


def reconcile(ms, refs):
    """Fold mark-scheme labels the question paper does not have (a misread "(v)",
    a "(ii)" the paper's splitter missed) into the part they belong to: the first
    part of the same question with no rows yet, else the part before them."""
    def fits(k):
        return k in refs or any(r.startswith(k + "(") for r in refs)
    good = {k: list(v) for k, v in ms.items() if fits(k)}
    last = None
    for k, rows in ms.items():
        if fits(k):
            last = k
            continue
        # A label below a part the paper does not divide ("13(c)(v)": suvat's v read
        # as a numeral) is more of that part's rows.
        owner = next((r for r in refs if k.startswith(r + "(")), None)
        if owner:
            good.setdefault(owner, []).extend(rows)
            last = owner
            continue
        q = re.match(r"\d+", k).group(0) if re.match(r"\d+", k) else None
        free = [r for r in refs if re.match(r"\d+", r).group(0) == q
                and r not in good and not any(g.startswith(r + "(") for g in good)]   # no rows of its own yet
        to = free[0] if free else (last if last and q and last.startswith(q) else None)
        if to:
            good.setdefault(to, []).extend(rows)
    # A question number printed lower in its first part's row ("(c)" at the row's top,
    # "5" mid-row) starts a row of its own that overlaps the part's: the part takes it.
    for k in [k for k in good if k not in refs]:
        for row in good[k]:
            owner = next((r for r in refs if r.startswith(k + "(") and any(
                o[0] == row[0] and min(o[2], row[2]) - max(o[1], row[1]) > 8 for o in good.get(r, []))), None)
            if owner:
                good[owner].append(row)
    # Overlapping rows of one part become one.
    for k, rows in good.items():
        merged = []
        for row in sorted(rows, key=lambda r: (r[0], r[1])):
            if merged and merged[-1][0] == row[0] and row[1] < merged[-1][2]:
                merged[-1] = (row[0], merged[-1][1], max(merged[-1][2], row[2]))
            else:
                merged.append(tuple(row))
        good[k] = merged
    return good


def build(papers):
    out = []
    for p in papers:
        doc, parts, total = ocr_split.split_paper(p["qp_file"])
        total = total or TOTALS[p["code"]]
        if not parts or sum(x["marks"] for x in parts) != total:
            print("skipped:", p["code"], p["session"], sum(x["marks"] for x in parts), "of", total, file=sys.stderr)
            continue
        # Paper 3's comprehension section: from the page that sends candidates to the insert.
        cut = next((pno for pno in range(doc.page_count) if COMPREHENSION.search(doc[pno].get_text())), None)
        article, first = [], None
        if cut is not None:
            first = next((x["q"] for x in parts if x["qStart"][0] >= cut), None)
            if p.get("insert_file"):
                article = article_pages(p["insert_file"])
            else:
                parts = [x for x in parts if first is None or int(x["q"]) < int(first)]
        on_article = lambda x: bool(article) and first is not None and int(x["q"]) >= int(first)
        md, ms = ocr_split.split_scheme(p["ms_file"])
        ms = reconcile(ms, [x["ref"] for x in parts])
        shared = lead_ins(doc, parts, p)
        allowed = PAPER_TOPICS[p["code"]]
        qtexts = {}
        for q in dict.fromkeys(x["q"] for x in parts):
            qp = [x for x in parts if x["q"] == q]
            qtexts[q] = ocr_split.part_text(doc, ocr_split.regions(doc, qp[0]["qStart"], qp[-1]["end"]))
        for x in parts:
            own = ocr_split.regions(doc, x["start"], x["end"])
            stems = ocr_split.join_strips(
                [r for a, b in shared.get(x["q"], []) for r in ocr_split.regions(doc, a, b, pad_top=0, pad_bottom=-2)]
                + [r for a, b in x["stems"] for r in ocr_split.regions(doc, a, b, pad_bottom=-2)])
            own_text = ocr_split.part_text(doc, own)
            stem_text = ocr_split.part_text(doc, stems)
            rows = ocr_split.scheme_rows_for(ms, x["ref"])
            ms_text = ocr_split.part_text(md, rows) if rows else ""
            fmt = "extended-response" if x["marks"] >= 6 else "structured"
            scores = combine((topic_scores(own_text, allowed), 1.6), (topic_scores(stem_text, allowed), 0.6),
                             (topic_scores(ms_text, allowed), 0.7), (topic_scores(qtexts[x["q"]], allowed), 0.3))
            codes = TOPIC_OVERRIDES.get((p["code"], p["session"], x["ref"])) or pick(scores)
            skills = skills_of(stem_text + " " + own_text, own_text)
            if on_article(x):
                skills = ["comprehension", *skills]        # its own filter in the bank
            out.append({
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": p.get("title"),
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": None, "levels": False,
                "difficulty": difficulty(x["marks"], fmt, skills, ms_text, False),
                "prompt": title_for(own_text),
                "stemRegions": [list(r) for r in stems], "ownRegions": [list(r) for r in own],
                "schemeRegions": [list(r) for r in rows],
                "insertRegions": [list(r) for r in article] if on_article(x) else [],
                "text": own_text[:600],
            })
        # A part with no keyword of its own takes the topic its question's other parts share.
        mine = [r for r in out if r["qp"] == p["qp"]]
        for r in mine:
            if not r["codes"]:
                sib = [c for o in mine if o["q"] == r["q"] and o is not r for c in o["codes"]]
                if sib:
                    r["codes"] = [max(sib, key=sib.count)]      # ties: the first part's
        print(p["code"], p["session"], len([x for x in out if x["qp"] == p["qp"]]), "parts", file=sys.stderr)
    return out


if __name__ == "__main__":
    rows = build(json.load(open(sys.argv[1])))
    json.dump(rows, open(sys.argv[2], "w"), indent=1)
    print(len(rows), "parts")
