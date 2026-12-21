"""Index OCR GCSE Biology A (Gateway, J247) past papers into question-bank parts.

    python3 build_ocr_gcse_biology.py papers.json out.json [topics module]

The topics module defaults to ocr_gcse_biology_topics (Biology A); pass
ocr_gcse_biology_b_topics for Biology B (J257).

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

import importlib

import ocr_split
from build_ocr_biology import classify_skills, combine, difficulty, lead_ins, pick, title_for

spec = importlib.import_module(sys.argv[3] if len(sys.argv) > 3 else "ocr_gcse_biology_topics")
PAPER_TOPICS, PRACTICAL, TOPICS, topic_of = spec.PAPER_TOPICS, spec.PRACTICAL, spec.TOPICS, spec.topic_of
PRIMARY = getattr(spec, "PRIMARY", {})
MCQ_PAPERS = getattr(spec, "MCQ_PAPERS", set())
# A topics module may bring its own splitter, for a layout ocr_split does not read (AQA's legacy papers)
SPLIT_PAPER, SPLIT_SCHEME = getattr(spec, "split_paper", None), getattr(spec, "split_scheme", None)
SCHEME_ALIASES = getattr(spec, "SCHEME_ALIASES", {})   # {(code, session): {scheme label: paper label}}

COMPILED = {
    code: [(re.compile(r"(?<![\w-])(?:" + (m.group(1) if (m := re.fullmatch(r"(.*):(\d+)", t)) else t) + r")(?![\w-])", re.I),
            int(m.group(2)) if m else 1) for t in terms]
    for code, terms in TOPICS.items()
}

# Parts whose wording names no topic keyword, filed by reading the question:
# (paper, session, part) -> codes.
TOPIC_OVERRIDES = {
    ("J247/01", "Specimen", "14"): ["B1.3d"],     # Benedict's test; "Lipid" is only an option
} | getattr(spec, "TOPIC_OVERRIDES", {})

# Marks tokens the print does not give as text: (paper, session) -> [(page, y, marks)].
EXTRA_MARKS = {
    ("J257/04", "Specimen"): [(2, 312, 1)],         # 1(a)(ii): the table's "[1]" is not in the text
    ("J257/03", "June 2022"): [(20, 235, 1)],       # 11(d): the scan's last "[1]" is not read
} | getattr(spec, "EXTRA_MARKS", {})

# Labels a scan's splitting gets wrong, as the scheme prints them: (paper, session) -> {ref: ref}.
# J257/03 November 2020: 10(c) is read as a new question 11, so 11 and 12 come out as 12 and 13.
REF_FIX = {
    ("J257/03", "November 2020"): {"11(i)": "10(c)(i)", "11(ii)": "10(c)(ii)", "11(iii)": "10(c)(iii)", "11(d)": "10(d)",
                                   "12(a)": "11(a)", "12(b)": "11(b)", "13": "12(a)", "13(b)(i)": "12(b)(i)", "13(b)(ii)": "12(b)(ii)"},
}

# Scheme rows the splitter files under another label: (paper, session) -> {(label, index): label}.
MS_ALIAS = {}

ASSUMED_WEIGHT = 0.5
PAPER_TOTAL = 90          # every J247 and J257 paper; a scan's cover may not give it (a topics module may give PAPER_TOTALS)


def repair_refs(parts, ms):
    """Labels the splitter got without their letter, mended from the scheme's own:
    "4" for "4(a)" and "4(i)" for "4(a)(i)", where only the scheme's form exists."""
    for x in parts:
        q, ref = x["q"], x["ref"]
        if ref in ms:
            continue
        if ref == q and f"{q}(a)" in ms and not any(y["ref"].startswith(f"{q}(a)") for y in parts):
            x["ref"] = f"{q}(a)"
        elif (m := re.fullmatch(r"(\d+)\(([ivx]+)\)", ref)) and f"{q}(a)({m.group(2)})" in ms:
            x["ref"] = f"{q}(a)({m.group(2)})"
        elif ref == q and f"{q}(a)(i)" in ms and not any(y["ref"].startswith(f"{q}(a)") for y in parts):
            x["ref"] = f"{q}(a)(i)"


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
        if p["code"] in MCQ_PAPERS:
            import cambridge_split
            doc, parts, total = cambridge_split.split_mcq(p["qp_file"])
        elif SPLIT_PAPER:
            doc, parts, total = SPLIT_PAPER(p["qp_file"], EXTRA_MARKS.get((p["code"], p["session"]), ()))
        else:
            split = ocr_split.split_scanned if p.get("scanned") else ocr_split.split_paper
            doc, parts, total = split(p["qp_file"], EXTRA_MARKS.get((p["code"], p["session"]), ()))
        total = total or getattr(spec, "PAPER_TOTALS", {}).get(p["code"], PAPER_TOTAL)
        got = sum(x["marks"] for x in parts)
        if got > total and p["code"] in getattr(spec, "EITHER_OR", ()):
            # "Answer one question": the last two questions are alternatives worth the same; both are kept
            qs = list(dict.fromkeys(x["q"] for x in parts))
            last = [sum(x["marks"] for x in parts if x["q"] == q) for q in qs[-2:]]
            if len(last) == 2 and last[0] == last[1] and got - last[0] == total:
                got = total
        if not parts or got != total:
            print("skipped:", p["code"], p["session"], "marks", got, "of", total, file=sys.stderr)
            continue
        md, ms = (SPLIT_SCHEME or ocr_split.split_scheme)(p["ms_file"])
        for old, new in SCHEME_ALIASES.get((p["code"], p["session"]), {}).items():
            ms = {(new if k == old else k): v for k, v in ms.items()}   # a label the scheme misprints
        for x in parts:
            if (to := REF_FIX.get((p["code"], p["session"]), {}).get(x["ref"])):
                x["ref"], x["q"] = to, to.split("(")[0]
        repair_refs(parts, ms)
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
            if re.search(r"question discounted", ms_text, re.I):
                continue                      # the board did not mark it, so neither can the bank
            mcq = ("Your answer" in own_text or p["code"] in MCQ_PAPERS) and x["marks"] == 1
            answer = ocr_split.scheme_answer(md, rows) if (mcq and rows) else None
            levels = bool(re.search(r"Level 3|Level 2|level of response", ms_text, re.I)) or x["ref"].endswith("*")
            fmt = "multiple-choice" if mcq else ("extended-response" if levels or x["marks"] >= 6 else "structured")
            ts = lambda t: topic_scores(t, allowed, primary)
            scores = combine((ts(own_text), 1.6), (ts(stem_text), 0.5), (ts(ms_text), 0.8),
                             (ts(qtexts[x["q"]]), 0.25), (ts(q_ms[x["q"]]), 0.1))
            codes = TOPIC_OVERRIDES.get((p["code"], p["session"], x["ref"])) or pick(scores)
            skills = classify_skills(stem_text + " " + own_text, own_text, ms_text)
            if PRACTICAL and "practical" in skills and PRACTICAL not in codes:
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
