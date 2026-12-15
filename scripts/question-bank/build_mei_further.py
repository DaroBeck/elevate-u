"""Index OCR A Level Further Mathematics B (MEI) (H645/H635) past papers into question-bank parts.

    python3 build_mei_further.py papers.json out.json

As build_mei_maths.py: the papers are in OCR's house layout, split by ocr_split,
and each part is tagged with ElevateU's subdivisions (mei_further_topics), limited
to those its component examines.
"""
import json
import sys
import unicodedata

import ocr_split
from build_mei_maths import combine, difficulty, lead_ins, pick, reconcile, skills_of, title_for
import build_mei_maths
from mei_further_topics import PAPER_TOPICS, TOPICS

ocr_split.ROMAN.discard("x")

# Totals for papers whose cover does not print one OCR's splitter reads.
TOTALS = {"Y420/01": 144, "Y421/01": 120, "Y422/01": 120}

# Parts whose wording names no topic keyword, filed by reading the question.
# (Extra pure's proofs that a number is irrational are filed under core pure's proof
# by contradiction: the code is shared, so the core pure topic lists them too.)
TOPIC_OVERRIDES = {
    ("Y435/01", "June 2024", "5(a)"): ["C1.4"],
    ("Y435/01", "June 2024", "5(b)"): ["C1.4"],
    ("Y435/01", "November 2021", "6(a)"): ["C1.4"],
    ("Y435/01", "November 2021", "6(b)"): ["C1.4"],
    ("Y435/01", "November 2021", "6(c)"): ["C1.4"],
    ("Y420/01", "November 2020", "12(a)"): ["C2.5"],
    ("Y420/01", "November 2020", "12(b)"): ["C2.5"],
    ("Y420/01", "June 2019", "1"): ["C6.1"],
    ("Y410/01", "June 2018", "3"): ["C2.1"],
    ("Y410/01", "June 2018", "7(i)"): ["C6.2"],
    ("Y410/01", "June 2018", "7(ii)"): ["C6.2"],
}

# Scheme rows printed without their label: (code, session, labelled part) -> (missing part,
# page, y). The labelled part's rows from that point on are the missing part's.
UNLABELLED_ROWS = {("Y414/01", "June 2018", "4(iv)"): ("4(v)", 9, 500)}

# Scheme rows whose labels are misprinted: (code, session) -> [(printed, meant)], in order.
# Y436 November 2021: "(iv)" is part (iii)'s second figure, "(v)" the paper's part (iv).
MISLABELLED = {("Y436/01", "November 2021"): [("4(b)(iv)", "4(b)(iii)"), ("4(b)(v)", "4(b)(iv)")]}

# Rows two parts share in one table row (one network drawn for both): (code, session) ->
# {part: regions}, replacing the labels read there.
SHARED_ROWS = {("Y413/01", "November 2021"): {"5(b)(i)": None, "5(c)": None,
                                             "5(b)": [(10, 267.4, 528)], "5(c)(i)": [(10, 267.4, 528)]}}


def relabel(ms, p):
    for ref, rows in SHARED_ROWS.get((p["code"], p["session"]), {}).items():
        if rows is None:
            ms.pop(ref, None)
        else:
            ms[ref] = rows
    for printed, meant in MISLABELLED.get((p["code"], p["session"]), []):
        rows = ms.pop(printed, [])
        if meant in ms:
            ms[meant] = ms[meant] + rows
        else:
            ms[meant] = rows
    return ms


def split_unlabelled(ms, p):
    for (code, session, ref), (missing, page, y) in UNLABELLED_ROWS.items():
        if (code, session) != (p["code"], p["session"]) or missing in ms or ref not in ms:
            continue
        before, after = [], []
        for pg, top, bot in ms[ref]:
            if (pg, bot) <= (page, y):
                before.append((pg, top, bot))
            elif (pg, top) >= (page, y):
                after.append((pg, top, bot))
            else:
                before.append((pg, top, y - 4))
                after.append((pg, y - 6, bot))
        ms[ref], ms[missing] = before, after
    return ms


def build(papers):
    compiled = build_mei_maths.compile_topics(TOPICS)
    out = []
    for p in papers:
        doc, parts, total = ocr_split.split_paper(p["qp_file"])
        total = total or TOTALS.get(p["code"], 60)
        if not parts or sum(x["marks"] for x in parts) != total:
            print("skipped:", p["code"], p["session"], sum(x["marks"] for x in parts), "of", total, file=sys.stderr)
            continue
        md, ms = ocr_split.split_scheme(p["ms_file"])
        ms = relabel(split_unlabelled(ms, p), p)
        ms = reconcile(ms, [x["ref"] for x in parts])
        shared = lead_ins(doc, parts, p)
        allowed = PAPER_TOPICS[p["code"]]
        keys = {c.split(".")[0] for c in allowed}
        mine_codes = {c: v for c, v in compiled.items() if c in allowed}
        # Mark schemes write letters in maths italic (𝜃, 𝑥): NFKC reads them as θ, x.
        scores_of = lambda text: build_mei_maths.topic_scores(unicodedata.normalize("NFKC", text), keys, mine_codes)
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
            scores = combine((scores_of(own_text), 1.6), (scores_of(stem_text), 0.6),
                             (scores_of(ms_text), 0.7), (scores_of(qtexts[x["q"]]), 0.3))
            codes = TOPIC_OVERRIDES.get((p["code"], p["session"], x["ref"])) or pick(scores)
            skills = skills_of(stem_text + " " + own_text, own_text)
            mine.append({
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": p.get("title"),
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": None, "levels": False,
                "difficulty": difficulty(x["marks"], fmt, skills, ms_text, False),
                "prompt": title_for(own_text),
                "stemRegions": [list(r) for r in stems], "ownRegions": [list(r) for r in own],
                "schemeRegions": [list(r) for r in rows], "insertRegions": [],
                "text": own_text[:600],
            })
        # A part with no keyword of its own takes the topic its question's other parts share.
        for r in mine:
            if not r["codes"]:
                sib = [c for o in mine if o["q"] == r["q"] and o is not r for c in o["codes"]]
                if sib:
                    r["codes"] = [max(sib, key=sib.count)]      # ties: the first part's
        out += mine
        print(p["code"], p["session"], len(mine), "parts", file=sys.stderr)
    return out


if __name__ == "__main__":
    rows = build(json.load(open(sys.argv[1])))
    json.dump(rows, open(sys.argv[2], "w"), indent=1)
    print(len(rows), "parts")
