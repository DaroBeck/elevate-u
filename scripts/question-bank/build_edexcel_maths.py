"""Index Pearson Edexcel A Level Mathematics (9MA0) past papers into question-bank parts.

    python3 build_edexcel_maths.py papers.json out.json

papers.json is as for build_ocr_biology.py, with "code" 9MA0/1, 9MA0/2, 9MA0/31
(Paper 3 section A, statistics), 9MA0/32 (section B, mechanics) or 9MA0/3 (the
2018 paper, both sections in one booklet). Each question paper is split by
pearson_split, its mark-scheme rows (and notes) found by pearson_maths_scheme and
folded onto the paper's parts as for MEI maths, and each part
tagged with ElevateU's topic codes (edexcel_maths_topics), limited to the topics
its paper examines.
"""
import json
import re
import sys

import ocr_split
import pearson_maths_scheme
import pearson_split
from build_mei_maths import compile_topics, reconcile, skills_of
from build_ocr_biology import combine, difficulty, lead_ins, pick, title_for
from edexcel_maths_topics import PAPER_TOPICS, TOPICS

ocr_split.ROMAN.discard("x")          # "(x)" in a mark scheme is f(x), never a part

COMPILED = compile_topics(TOPICS)
TITLES = {"9MA0/1": "Paper 1 · Pure", "9MA0/2": "Paper 2 · Pure", "9MA0/3": "Paper 3 · Statistics and Mechanics",
          "9MA0/31": "Paper 3 · Statistics", "9MA0/32": "Paper 3 · Mechanics"}

# Parts whose wording names no topic keyword, filed by reading the question:
# (paper, session, part) -> codes. June 2019 Paper 1 prints θ in a font that reads "ș".
TOPIC_OVERRIDES = {
    ("9MA0/1", "June 2019", "6(a)"): ["P5.5", "P5.8"],      # 5 sin 2θ = 9 tan θ
    ("9MA0/1", "June 2019", "6(b)"): ["P5.5"],
    ("9MA0/1", "June 2019", "11(a)"): ["P4.3"],             # each kilometre 5% slower: geometric
    ("9MA0/1", "June 2019", "11(b)"): ["P4.3"],
    ("9MA0/1", "June 2019", "11(c)"): ["P4.3"],
}


# Labels the splitter reads wrongly where a paper numbers its parts unusually:
# (paper, session) -> {label read: label printed}.
REF_FIXES = {
    ("9MA0/1", "June 2022"): {"13(a)": "13(ii)(a)", "13(b)": "13(ii)(b)", "13(c)": "13(ii)(c)"},   # 13(i), then 13(ii)(a)-(c)
    ("9MA0/32", "October 2020"): {"3(a)": "3(i)(a)", "3(b)": "3(i)(b)", "3(b)(ii)": "3(ii)"},       # 3(i)(a), 3(i)(b), 3(ii)
}


def fold_refs(parts, key=None):
    """A part answered as one across its "(i)" and "(ii)" (one mark for both) is
    labelled by its last line, "2(a)(ii)": it is "2(a)", as the scheme marks it."""
    for x in parts:
        x["ref"] = REF_FIXES.get(key, {}).get(x["ref"], x["ref"])
    refs = {x["ref"] for x in parts}
    for x in parts:
        m = re.fullmatch(r"(.*)\((?:ii|iii|iv)\)", x["ref"])
        if m and m.group(1) + "(i)" not in refs:
            x["ref"] = m.group(1)
    return parts


def topic_scores(text, allowed):
    import math
    scores = {}
    for code, pats in COMPILED.items():
        if code.split(".")[0] not in allowed:
            continue
        s = sum(w * (1 + math.log(n)) for pat, w in pats if (n := len(pat.findall(text))))
        if s:
            scores[code] = s
    return scores


def build(papers):
    out = []
    for p in papers:
        if p.get("skip") or p["code"] not in PAPER_TOPICS:
            continue
        # A scanned paper is split from its OCR text layer (ocr_scan.py), cut from the scan.
        doc, parts, total, totals = pearson_split.split_paper(p.get("scan_file") or p["qp_file"], ocr="scan_file" in p,
                                                                   run_on=False)
        got = sum(x["marks"] for x in parts)
        total = total or p.get("total")            # a scan's totals may not read: its list entry gives it
        if not parts or got != total or (totals and got != sum(totals.values())):
            print("skipped:", p["code"], p["session"], "marks", got, "of", total, sum(totals.values()), file=sys.stderr)
            continue
        fold_refs(parts, (p["code"], p["session"]))
        md, ms = pearson_maths_scheme.split_scheme(p["ms_file"])
        ms = reconcile(ms, [x["ref"] for x in parts])
        shared = lead_ins(doc, parts, p)
        allowed = PAPER_TOPICS[p["code"]]
        qtexts = {}
        for q in dict.fromkeys(x["q"] for x in parts):
            qp = [x for x in parts if x["q"] == q]
            qtexts[q] = ocr_split.part_text(doc, ocr_split.regions(doc, qp[0]["qStart"], qp[-1]["end"]))
        mine = []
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
            mine.append({
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": TITLES[p["code"]],
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": None, "levels": False,
                "difficulty": difficulty(x["marks"], fmt, skills, ms_text, False),
                "prompt": title_for(re.sub(r"\(\d{1,2}\)", " ", own_text)),
                "stemRegions": [list(r) for r in stems], "ownRegions": [list(r) for r in own],
                "schemeRegions": [list(r) for r in rows], "insertRegions": [],
                "text": own_text[:600],
            })
        # A part with no keyword of its own takes the topic its question's other parts share.
        for r in mine:
            if not r["codes"]:
                sib = [c for o in mine if o["q"] == r["q"] and o is not r for c in o["codes"]]
                if sib:
                    r["codes"] = [max(sib, key=sib.count)]
        out += mine
        print(p["code"], p["session"], len(mine), "parts", file=sys.stderr)
    return out


if __name__ == "__main__":
    rows = build(json.load(open(sys.argv[1])))
    json.dump(rows, open(sys.argv[2], "w"), indent=1)
    print(len(rows), "parts")
