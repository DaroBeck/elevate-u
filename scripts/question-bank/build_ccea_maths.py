"""Index CCEA GCSE Mathematics (2017 specification) past papers into question-bank parts.

    python3 build_ccea_maths.py papers.json out.json

papers.json: [{route, code, session, year, title, tier, qp, ms, er, qp_file, ms_file}].
Question papers (GMC11 … GMC82) are split by wjec_split, whose layout CCEA shares:
a question number at the margin, part letters and numerals, "[n]" marks at the
right. Each question's parts must add up to the total the mark scheme's
"AVAILABLE MARKS" column gives, and the paper to the cover's total, or the paper
is reported and left out. Scheme rows come from ccea_split, and parts are filed
under ElevateU's GCSE Mathematics skills with the AQA 8300 keyword table
(aqa_maths_topics), which covers the same content, plus the CCEA overrides in
ccea_maths_topics.
"""
import json
import re
import sys

import aqa_maths_topics
import ccea_maths_topics
import ccea_split
import wjec_split
from build_aqa import clean, maths_skills
from build_mei_maths import compile_topics, topic_scores
from build_ocr_biology import combine, difficulty, pick, title_for

TOPICS = {c: t for c, t in aqa_maths_topics.TOPICS.items() if not c.startswith(ccea_maths_topics.LEAVE_OUT)}
for code, terms in ccea_maths_topics.EXTRA_TERMS.items():
    TOPICS[code] = TOPICS.get(code, []) + terms
COMPILED = compile_topics(TOPICS)
ALLOWED = {c.split(".")[0] for c in TOPICS}
FALLBACK = aqa_maths_topics.FALLBACK
SIGNALS = ccea_maths_topics.SCHEME_SIGNALS

# Page furniture the text takes in with a part: the barcode ("*32GMC1111*"), the job number in
# the footer ("11932", "12990.06 R") and "Turn over".
BARCODE = re.compile(r"\*\d*GMC\d+\*|\[?Turn over\b|THIS IS THE END OF THE QUESTION PAPER|DO NOT WRITE ON THIS PAGE|BLANK PAGE")


def job_numbers(doc):
    """The paper's job number(s), as its footers print them."""
    out = set()
    for page in doc:
        H, W = page.rect.height, page.rect.width
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = "".join(s["text"] for s in l["spans"]).strip()
                if l["bbox"][1] > 0.8 * H and l["bbox"][0] < 0.2 * W and re.fullmatch(r"\d{5}(?:\.\d{2})?(?:\s+[A-Z])?", t):
                    out.add(t)
    return sorted(out, key=len, reverse=True)


def footer_tops(doc):
    """{page: y} where each page's footer starts: its "Turn over", job number, barcode and corner marks."""
    out = {}
    for pno, page in enumerate(doc):
        H, W = page.rect.height, page.rect.width
        ys = [l["bbox"][1] for b in page.get_text("dict")["blocks"] for l in b.get("lines", [])
              if l["bbox"][1] > 0.8 * H and re.fullmatch(r"\[?Turn over|\*\d*GMC\d+\*|\d{5}(?:\.\d{2})?(?:\s+[A-Z])?",
                                                        "".join(s["text"] for s in l["spans"]).strip())]
        ys += [d["rect"].y0 for d in page.get_drawings()
               if d["rect"].y0 > 0.8 * H and (d["rect"].x1 < 0.12 * W or d["rect"].x0 > 0.88 * W) and d["rect"].height < 30]
        if ys:
            out[pno] = min(ys) - 3
    return out


def above_footer(regions, tops):
    return [(pno, top, min(bottom, tops.get(pno, bottom))) for pno, top, bottom in regions
            if min(bottom, tops.get(pno, bottom)) - top > 4]


def ccea_clean(text, jobs):
    text = BARCODE.sub(" ", text)
    for j in jobs:
        text = re.sub(r"(?<![\d.])" + re.escape(j) + r"(?![\d.])", " ", text)
    return clean(text)
OVERRIDES = ccea_maths_topics.TOPIC_OVERRIDES
MCQ = re.compile(r"\bCircle your answer\b|\bTick (\(✓\) )?(one|the correct) box\b|\bcircle the correct\b", re.I)


def ts(text):
    return topic_scores(text, ALLOWED, COMPILED)


def build(papers):
    out, skipped = [], []
    for p in papers:
        if p.get("skip"):
            continue
        doc, parts, _maxima, _cover = wjec_split.split_paper(p["qp_file"], ccea_maths_topics.EXTRA_MARKS.get((p["code"], p["session"]), ()))
        # a question whose parts share one mark at its end ("(a) … (d) [4]") is one part
        for q in dict.fromkeys(x["q"] for x in parts):
            qp = [x for x in parts if x["q"] == q]
            if len(qp) == 1 and qp[0]["ref"] != q:
                x = qp[0]
                x.update(ref=q, start=x["qStart"], stems=[])
        md = None
        refs = [x["ref"] for x in parts]
        md, rows_of, missing = ccea_split.split_scheme(p["ms_file"], refs)
        total = ccea_split.paper_total(doc)
        scheme_q = ccea_split.question_totals(md, rows_of, total)
        by_q = {}
        for x in parts:
            by_q[x["q"]] = by_q.get(x["q"], 0) + x["marks"]
        fixes = ccea_maths_topics.MARK_FIXES.get((p["code"], p["session"]), {})
        for ref, m in fixes.items():        # a part the paper prints with the wrong mark
            for x in parts:
                if x["ref"] == ref:
                    by_q[x["q"]] += m - x["marks"]
                    x["marks"] = m
        # The scheme's question totals are right where the paper repeats a mark beside each of a part's
        # answer lines ("Adult ____ [3]  Senior Citizen ____ [3]" for one 3-mark answer) or prints none:
        # take the scheme's, part by part, only when the paper then adds up to its cover's total.
        if total and sum(by_q.values()) != total and sum(scheme_q.values()) == total:
            for q in [q for q in by_q if scheme_q.get(q) and by_q[q] != scheme_q[q]]:
                q_parts = [x for x in parts if x["q"] == q]
                rest = lambda x: sum(o["marks"] for o in q_parts if o is not x)
                fit = [x for x in q_parts if 0 < scheme_q[q] - rest(x) and x["marks"] % (scheme_q[q] - rest(x)) == 0]
                if len(q_parts) == 1 or len(fit) == 1:
                    x = q_parts[0] if len(q_parts) == 1 else fit[0]
                    print("  marks from the scheme:", p["code"], p["session"], x["ref"], x["marks"], "->", scheme_q[q] - rest(x), file=sys.stderr)
                    x["marks"] = scheme_q[q] - rest(x)
                    by_q[q] = scheme_q[q]
        # a question the scheme gives no total for (GMC11 November 2024, 2) is checked by the paper's total alone
        bad = {q: (by_q.get(q), scheme_q.get(q)) for q in by_q if by_q.get(q) != scheme_q.get(q) and (q in scheme_q or not total)}
        if not parts or bad or (total and sum(by_q.values()) != total) or any(x["unmarked"] for x in parts) or missing:
            print("skipped:", p["code"], p["session"], "marks (paper, scheme):", bad, "total", sum(by_q.values()), total,
                  "no rows:", missing, file=sys.stderr)
            skipped.append(p)
            continue
        jobs = job_numbers(doc)
        tops = footer_tops(doc)
        qtexts = {}
        for q in dict.fromkeys(x["q"] for x in parts):
            q_parts = [x for x in parts if x["q"] == q]
            qtexts[q] = ccea_clean(wjec_split.part_text(doc, wjec_split.regions(doc, q_parts[0]["qStart"], q_parts[-1]["end"])), jobs)
        mine = []
        for x in parts:
            own = above_footer(wjec_split.regions(doc, x["start"], x["end"]), tops)
            stems = above_footer(wjec_split.join_strips([r for a, b in x["stems"] for r in wjec_split.regions(doc, a, b, pad_bottom=-2)]), tops)
            own_text = ccea_clean(wjec_split.part_text(doc, own), jobs)
            stem_text = ccea_clean(wjec_split.part_text(doc, stems), jobs)
            rows = rows_of[x["ref"]]
            ms_text = wjec_split.part_text(md, rows)
            fmt = ("extended-response" if x["marks"] >= 6 else
                   "multiple-choice" if x["marks"] == 1 and MCQ.search(own_text) else "structured")
            scores = combine((ts(own_text), 1.6), (ts(stem_text), 0.6), (ts(ms_text), 0.5), (ts(qtexts[x["q"]]), 0.3))
            codes = OVERRIDES.get((p["code"], p["session"], x["ref"])) or pick(scores)
            sig = next((c for pat, c in SIGNALS if pat.search(own_text) or pat.search(ms_text)), None)
            if sig and (p["code"], p["session"], x["ref"]) not in OVERRIDES:
                codes = [sig] + [c for c in codes if c != sig][:1]
            skills = maths_skills(stem_text + " " + own_text, own_text)
            mine.append({
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": p.get("title"), "tier": p.get("tier"),
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": None, "levels": False,
                "difficulty": difficulty(x["marks"], fmt, skills, ms_text, False),
                "prompt": title_for(own_text),
                "stemRegions": [list(r) for r in stems], "ownRegions": [list(r) for r in own],
                "schemeRegions": [list(r) for r in rows], "insertRegions": [],
                "text": own_text[:600],
            })
        for r in mine:          # a part with no keyword of its own takes its question's commonest topic
            if not r["codes"]:
                sib = [c for o in mine if o["q"] == r["q"] and o is not r for c in o["codes"]]
                if sib:
                    r["codes"] = [max(sib, key=sib.count)]
                else:           # a calculation in a setting ("Mr Evans paid a deposit of £300 …")
                    r["codes"] = [ccea_maths_topics.FALLBACK]
        out += mine
        print(p["code"], p["session"], len(mine), "parts", file=sys.stderr)
    print(len(skipped), "papers skipped", file=sys.stderr)
    return out


if __name__ == "__main__":
    rows = build(json.load(open(sys.argv[1])))
    json.dump(rows, open(sys.argv[2], "w"), indent=1)
    print(len(rows), "parts")
