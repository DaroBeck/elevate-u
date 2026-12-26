"""Index WJEC GCSE Biology (3400) past papers into question-bank parts.

    python3 build_wjec_gcse_biology.py papers.json out.json

papers.json: [{route, code, session, year, title, variant, qp, ms, er, qp_file, ms_file}].
Each question paper is split by wjec_split (each question's parts must add up to
the maximum its cover gives, or the paper is reported and left out), each part's
rows are found in the tier's half of the scheme, and each part is tagged with the
3400 sections its unit assesses (wjec_gcse_biology_topics).
"""
import json
import math
import re
import sys

import importlib
import os

import wjec_split

# The topics module: GCSE Biology by default; TOPICS=wjec_a_level_biology_topics (with BOARD=wjec or eduqas) for A level.
spec = importlib.import_module(os.environ.get("TOPICS", "wjec_gcse_biology_topics"))
from build_ocr_biology import classify_skills, combine, difficulty, pick, title_for

COMPILED = {
    code: [(re.compile(r"(?<![\w-])(?:" + (m.group(1) if (m := re.fullmatch(r"(.*):(\d+)", t)) else t) + r")(?![\w-])", re.I),
            int(m.group(2)) if m else 1) for t in terms]
    for code, terms in spec.TOPICS.items()
}

# Parts whose wording names no topic keyword, filed by reading the question:
# (paper, session, part) -> codes.
TOPIC_OVERRIDES = getattr(spec, "TOPIC_OVERRIDES", {})

# Marks tokens the print does not give as text: (paper, session) -> [(page, y, marks)].
EXTRA_MARKS = getattr(spec, "EXTRA_MARKS", {})
SCHEME_REGIONS = getattr(spec, "SCHEME_REGIONS", {})   # {(code, session, ref): [(page, top, bottom)]}: a scheme's misprinted or missing labels


def topic_scores(text, allowed):
    scores = {}
    for code, pats in COMPILED.items():
        if spec.topic_of(code) not in allowed:
            continue
        s = sum(w * (1 + math.log(n)) for pat, w in pats if (n := len(pat.findall(text))))
        if s:
            scores[code] = s
    return scores


def build(papers):
    out = []
    for p in papers:
        if p.get("skip"):
            continue
        doc, parts, maxima, total = wjec_split.split_paper(p["qp_file"], EXTRA_MARKS.get((p["code"], p["session"]), ()))
        by_q = {}
        for x in parts:
            by_q[int(x["q"])] = by_q.get(int(x["q"]), 0) + x["marks"]
        bad = {q: (by_q.get(q), m) for q, m in maxima.items() if by_q.get(q) != m}
        # a paper ending in a choice of options (A, B, C): the last questions, of which a candidate answers one
        options = {}
        if p["code"] in getattr(spec, "OPTION_PAPERS", ()) and sum(by_q.values()) != total:     # 2022's papers had no options
            last = sorted(by_q)[-len(spec.OPTION_CODES):]
            options = dict(zip((str(q) for q in last), spec.OPTION_CODES))
        counted = sum(m for q, m in by_q.items() if str(q) not in options) + max((by_q[int(q)] for q in options), default=0)
        if options and len({by_q[int(q)] for q in options}) != 1:
            bad["options"] = [by_q[int(q)] for q in options]
        if not parts or bad or (total and counted != total) or any(x["unmarked"] for x in parts):
            print("skipped:", p["code"], p["session"], "question marks (got, cover):", bad, file=sys.stderr)
            continue
        md, ms = wjec_split.split_scheme(p["ms_file"], p.get("variant"))
        allowed = spec.PAPER_TOPICS[p["code"]]
        qtexts, q_ms = {}, {}
        for q in dict.fromkeys(x["q"] for x in parts):
            q_parts = [x for x in parts if x["q"] == q]
            qtexts[q] = wjec_split.part_text(doc, wjec_split.regions(doc, q_parts[0]["qStart"], q_parts[-1]["end"]))
        for x in parts:
            rows = SCHEME_REGIONS.get((p["code"], p["session"], x["ref"])) or wjec_split.rows_for(ms, x["ref"])
            q_ms[x["q"]] = q_ms.get(x["q"], "") + (" " + wjec_split.part_text(md, rows) if rows else "")
        for x in parts:
            own = wjec_split.regions(doc, x["start"], x["end"])
            stems = wjec_split.join_strips([r for a, b in x["stems"] for r in wjec_split.regions(doc, a, b, pad_bottom=-2)])
            own_text = wjec_split.part_text(doc, own)
            stem_text = wjec_split.part_text(doc, stems)
            rows = SCHEME_REGIONS.get((p["code"], p["session"], x["ref"])) or wjec_split.rows_for(ms, x["ref"])
            if not rows:
                print("  no scheme rows:", p["code"], p["session"], x["ref"], file=sys.stderr)
            ms_text = wjec_split.part_text(md, rows) if rows else ""
            levels = bool(re.search(r"QER|Indicative content|\d\s*-\s*\d\s*marks", own_text + " " + ms_text))
            fmt = "extended-response" if levels or x["marks"] >= 6 else "structured"
            ts = lambda t: topic_scores(t, allowed)
            scores = combine((ts(own_text), 1.6), (ts(stem_text), 0.5), (ts(ms_text), 0.8),
                             (ts(qtexts[x["q"]]), 0.25), (ts(q_ms[x["q"]]), 0.1))
            codes = TOPIC_OVERRIDES.get((p["code"], p["session"], x["ref"])) or ([options[x["q"]]] if x["q"] in options else pick(scores))
            if not codes:            # nothing named: the question's own topic
                codes = pick(combine((ts(qtexts[x["q"]]), 1), (ts(q_ms[x["q"]]), 0.5)))
            skills = classify_skills(stem_text + " " + own_text, own_text, ms_text)
            if "practical" in skills and spec.PRACTICAL and spec.PRACTICAL not in codes:
                codes = codes + [spec.PRACTICAL]
            out.append({
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": p.get("title"),
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": None, "levels": levels,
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
