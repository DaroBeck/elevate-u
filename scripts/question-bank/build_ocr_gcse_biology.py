"""Index OCR GCSE Biology A (Gateway, J247) past papers into question-bank parts.

    python3 build_ocr_gcse_biology.py papers.json out.json

papers.json is as for build_ocr_biology.py. Each question paper is split by
ocr_split, each part's mark-scheme rows found by ocr_split.split_scheme, and
each part tagged with the J247 learning outcomes (ocr_gcse_biology_topics),
limited to the topics its paper assesses. Papers 2 and 4 assume B1-B3, so a
part there is filed under B1-B3 only when it fits nothing in B4-B6 nearly as
well. A paper whose parts do not add up to its printed total is reported and
left out.
"""
import json
import math
import re
import sys

import ocr_split
from build_ocr_biology import classify_skills, combine, difficulty, lead_ins, pick, title_for
from ocr_gcse_biology_topics import PAPER_TOPICS, PRACTICAL, PRIMARY, TOPICS, topic_of

COMPILED = {
    code: [(re.compile(r"(?<![\w-])(?:" + (m.group(1) if (m := re.fullmatch(r"(.*):(\d+)", t)) else t) + r")(?![\w-])", re.I),
            int(m.group(2)) if m else 1) for t in terms]
    for code, terms in TOPICS.items()
}

# Parts whose wording names no topic keyword, filed by reading the question:
# (paper, session, part) -> codes.
TOPIC_OVERRIDES = {
    ("J247/01", "Specimen", "14"): ["B1.3d"],     # Benedict's test; "Lipid" is only an option
}

# Scheme rows the splitter files under another label: (paper, session) -> {(label, index): label}.
MS_ALIAS = {}

ASSUMED_WEIGHT = 0.5


def topic_scores(text, allowed, primary=None):
    scores = {}
    for code, pats in COMPILED.items():
        if topic_of(code) not in allowed:
            continue
        s = sum(w * (1 + math.log(n)) for pat, w in pats if (n := len(pat.findall(text))))
        if s:
            scores[code] = s * (ASSUMED_WEIGHT if primary and topic_of(code) not in primary else 1)
    return scores


def build(papers):
    out = []
    for p in papers:
        if p.get("skip"):
            continue
        doc, parts, total = ocr_split.split_paper(p["qp_file"])
        got = sum(x["marks"] for x in parts)
        if not parts or (total and got != total):
            print("skipped:", p["code"], p["session"], "marks", got, "of", total, file=sys.stderr)
            continue
        md, ms = ocr_split.split_scheme(p["ms_file"])
        for (k, n), to in MS_ALIAS.get((p["code"], p["session"]), {}).items():
            if k in ms and len(ms[k]) > n:
                ms[to] = ms[k][n:n + 1] if n else ms.pop(k)
                if n:
                    del ms[k][n]
        shared = lead_ins(doc, parts, p)
        allowed, primary = PAPER_TOPICS[p["code"]], PRIMARY.get(p["code"])
        qtexts, q_ms = {}, {}
        for q in dict.fromkeys(x["q"] for x in parts):
            q_parts = [x for x in parts if x["q"] == q]
            qtexts[q] = ocr_split.part_text(doc, ocr_split.regions(doc, q_parts[0]["qStart"], q_parts[-1]["end"]))
        for x in parts:
            rows = ocr_split.scheme_rows_for(ms, x["ref"])
            q_ms[x["q"]] = q_ms.get(x["q"], "") + (" " + ocr_split.part_text(md, rows) if rows else "")
        for x in parts:
            own = ocr_split.regions(doc, x["start"], x["end"])
            stems = ocr_split.join_strips(
                [r for a, b in shared.get(x["q"], []) for r in ocr_split.regions(doc, a, b, pad_top=0, pad_bottom=-2)]
                + [r for a, b in x["stems"] for r in ocr_split.regions(doc, a, b, pad_bottom=-2)])
            own_text = ocr_split.part_text(doc, own)
            stem_text = ocr_split.part_text(doc, stems)
            rows = ocr_split.scheme_rows_for(ms, x["ref"])
            ms_text = ocr_split.part_text(md, rows) if rows else ""
            mcq = "Your answer" in own_text and x["marks"] == 1
            answer = ocr_split.scheme_answer(md, rows) if (mcq and rows) else None
            levels = bool(re.search(r"Level 3|Level 2|level of response", ms_text, re.I)) or x["ref"].endswith("*")
            fmt = "multiple-choice" if mcq else ("extended-response" if levels or x["marks"] >= 6 else "structured")
            ts = lambda t: topic_scores(t, allowed, primary)
            scores = combine((ts(own_text), 1.6), (ts(stem_text), 0.5), (ts(ms_text), 0.8),
                             (ts(qtexts[x["q"]]), 0.25), (ts(q_ms[x["q"]]), 0.1))
            codes = TOPIC_OVERRIDES.get((p["code"], p["session"], x["ref"])) or pick(scores)
            skills = classify_skills(stem_text + " " + own_text, own_text, ms_text)
            if "practical" in skills and PRACTICAL not in codes:
                codes = codes + [PRACTICAL]
            out.append({
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": p.get("title"),
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": answer, "levels": levels,
                "difficulty": difficulty(x["marks"], fmt, skills, ms_text, levels),
                "prompt": title_for(own_text),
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
