"""Index AQA past papers into question-bank parts.

    python3 build_aqa.py SUBJECT papers.json out.json

SUBJECT is a key of BANKS (maths, biology, …). Papers are split by aqa_split;
each part is tagged with ElevateU's topics for the subject (the bank's topic
list), limited to what its paper examines. A paper whose parts do not add up
to its printed total is reported and left out, so nothing half-split reaches
the bank.
"""
import importlib
import json
import re
import sys

import pymupdf

import aqa_split
import ocr_split
from build_mei_maths import compile_topics, topic_scores
from build_ocr_biology import CALC as SCI_CALC, DATA as SCI_DATA, PRACTICAL, combine, difficulty, lead_ins, pick, title_for

CALC = re.compile(r"\bwork out\b|\bcalculat|\bshow (that|your working)|significant figures?|decimal places?|\bestimate\b|\bsolve\b|\bsimplify\b|"
                  r"\bexpand\b|\bfactorise\b|\bgive your answer\b", re.I)
PROOF = re.compile(r"\bprove\b|\bshow that\b|\bproof\b|\bexplain why\b|\bgive a reason\b|\bwhat mistake\b|\bis .{0,40} correct\?", re.I)
DATA = re.compile(r"\b(table|graph|chart|diagram|figure)\b", re.I)
MCQ = re.compile(r"\bCircle your answer\b|\bTick \(✓\) one box\b|\bTick one box\b", re.I)


MARGIN = re.compile(r"\b(?:Do not write )?outside the\s+box\b|\bDo not write\b", re.I)


def clean(text):
    """A part's text without the page margin's "Do not write outside the box"."""
    return re.sub(r"\s+", " ", MARGIN.sub(" ", text)).strip()


def maths_skills(qtext, own):
    out = []
    if CALC.search(own):
        out.append("calculation")
    if PROOF.search(own):
        out.append("proof")
    if DATA.search(qtext):
        out.append("data-interpretation")
    return out


def science_skills(qtext, own):
    out = []
    if SCI_CALC.search(own):
        out.append("calculation")
    if PRACTICAL.search(own):
        out.append("practical")
    if SCI_DATA.search(qtext):
        out.append("data-interpretation")
    return out


def geography_skills(qtext, own):
    out = []
    if re.search(r"\bcalculate\b|\bwork out\b|\bpercentage\b|\bmedian\b|\bmean\b|\binterquartile\b|\bhow many times\b|\bshow your working\b", own, re.I):
        out.append("calculation")
    if re.search(r"\b(?:Figure|Table)\s+\d|\bgrid reference\b|\bOS map\b|\bgraph\b|\bphotograph\b", qtext, re.I):
        out.append("data-interpretation")
    if re.search(r"\bfieldwork\b|\benquiry\b|\bdata collection\b|\bsampling\b", own, re.I):
        out.append("practical")
    return out


def paper_number(code):
    """"1" for 8461/1H."""
    m = re.search(r"/(\d)", code)
    return m.group(1) if m else None


BANKS = {
    "maths": {"topics": "aqa_maths_topics", "skills": maths_skills},
    "biology": {"topics": "aqa_biology_topics", "skills": science_skills},
    "chemistry": {"topics": "aqa_chemistry_topics", "skills": science_skills},
    "physics": {"topics": "aqa_physics_topics", "skills": science_skills},
    "geography": {"topics": "aqa_geography_topics", "skills": geography_skills, "optional": True},
}

MARK_TOKEN = re.compile(r"\[\s*(\d{1,2})\s*marks?\s*\]", re.I)


def mark_tokens(doc):
    """Every "[n marks]" printed after the cover: a paper with optional questions prints no total for them all."""
    return [int(m) for pno in range(1, doc.page_count) for m in MARK_TOKEN.findall(doc[pno].get_text())]


BOOKLET_REF = re.compile(r"\bFigures?\s+(\d+)(?:\s*(?:,|and)\s*(\d+))?[^.?]{0,60}?\b(?:resources booklet|insert)\b", re.I)


def booklet_labels(text):
    """The figures a lead-in sends the reader to: "Study Figure 2 in the resources booklet"."""
    return {n for m in BOOKLET_REF.finditer(text) for n in m.groups() if n}


def booklet_pages(path, labels):
    """Pages of a resources booklet (Geography Paper 3) holding the given figures:
    "Figure 2" and "Figure 2 continued" each fill a page. (page, top, bottom) above the page's foot."""
    if not labels:
        return []
    doc = pymupdf.open(path)
    out = []
    for pno in range(1, doc.page_count):
        page = doc[pno]; H = page.rect.height
        if not any(re.search(rf"(?m)^\s*Figure {l}(?:\s+continued)?\s*$", page.get_text()) for l in labels):
            continue
        boxes = [(b[1], b[3]) for b in page.get_text("blocks") if 0.05 * H < b[1] < 0.93 * H and not re.search(r"Turn over|Copyright|©|^\s*\d+\s*$", b[4])]
        boxes += [(r.y0, r.y1) for img in page.get_images() for r in page.get_image_rects(img[0]) if r.height > 20]
        if boxes:
            out.append((pno, max(0.04 * H, min(t for t, _ in boxes) - 6), min(0.93 * H, max(b for _, b in boxes) + 6)))
    return out

# Questions AQA withdrew after the exam: no mark scheme, so not in the bank.
WITHDRAWN = {
    ("8461/1H", "June 2018"): {"6"},
}


def build(subject, papers):
    cfg = BANKS[subject]
    mod = importlib.import_module(cfg["topics"])
    compiled = compile_topics(mod.TOPICS)
    overrides = getattr(mod, "TOPIC_OVERRIDES", {})
    out, skipped = [], []
    for p in papers:
        if p.get("scan_file"):          # a scanned paper, given an OCR text layer (ocr_scan.py)
            _, refs = aqa_split.split_scheme(p["ms_file"], science=True)
            doc, parts, total = aqa_split.split_scanned(p["scan_file"], list(refs)) or (None, [], None)
        else:
            doc, parts, total = aqa_split.split_paper(p["qp_file"])
        gone = WITHDRAWN.get((p["code"], p["session"]), set())
        if gone:
            total -= sum(x["marks"] for x in parts if x["q"] in gone)
            parts = [x for x in parts if x["q"] not in gone]
        got = sum(x["marks"] for x in parts)
        if cfg.get("optional") and total is None and parts:
            # optional questions: no printed total covers them all, so every "[n marks]" must be a part's
            # and every part must have its scheme row (checked below, before the paper is kept)
            toks = mark_tokens(doc)
            for x in parts:     # "Either (hot deserts) … [9 marks] Or (cold environments) … [9 marks]": one is answered
                own = ocr_split.part_text(doc, ocr_split.regions(doc, x["start"], x["end"]))
                if re.search(r"\bEither\b.{0,200}\[\s*\d+\s*marks?\s*\].{0,40}\bOr\b", own, re.S | re.I) and x["marks"] % 2 == 0:
                    x["marks"] //= 2
                    toks.remove(x["marks"])
            got = sum(x["marks"] for x in parts)
            _, ms_refs = aqa_split.split_scheme(p["ms_file"], science=True)
            refs = [x["ref"] for x in parts]
            # a label can carry two prompts of a mark each (8035/2 June 2025 04.3), so marks are compared in sum
            total = got if (sum(toks) == got and sorted(refs) == sorted(ms_refs)) else -1
        if not parts or got != total:
            skipped.append((p["code"], p["session"], got, total))
            print("skipped:", p["code"], p["session"], got, "of", total, file=sys.stderr)
            continue
        md, ms = aqa_split.split_scheme(p["ms_file"], science=any("." in x["ref"] for x in parts))
        refs = [x["ref"] for x in parts]
        no_rows = [r for r in refs if not ocr_split.scheme_rows_for(ms, r)]
        if no_rows:
            print("  no scheme rows:", p["code"], p["session"], no_rows, file=sys.stderr)
        shared = {}                     # lead-ins inside a question are aqa_split's
        limits = getattr(mod, "PAPER_TOPICS", {}).get(paper_number(p["code"]))
        paper_compiled = {c: v for c, v in compiled.items() if not limits or any(c == l or c.startswith(l + ".") for l in limits)}
        allowed = {c.split(".")[0] for c in paper_compiled}
        qtexts = {}
        for q in dict.fromkeys(x["q"] for x in parts):
            qp = [x for x in parts if x["q"] == q]
            qtexts[q] = ocr_split.part_text(doc, ocr_split.regions(doc, qp[0]["qStart"], qp[-1]["end"]))
        mine = []
        figs, figs_q, figs_seen = set(), None, None
        # where the paper sends the reader to the booklet: (page, y, figures), in reading order
        leads = [((pno, b[1]), booklet_labels(b[4])) for pno in range(doc.page_count) for b in doc[pno].get_text("blocks")
                 if p.get("insert_file") and booklet_labels(b[4])]
        for x in parts:
            own = ocr_split.regions(doc, x["start"], x["end"])
            stems = ocr_split.join_strips(
                [r for a, b in shared.get(x["q"], []) for r in ocr_split.regions(doc, a, b, pad_top=0, pad_bottom=-2)]
                + [r for a, b in x["stems"] for r in ocr_split.regions(doc, a, b, pad_bottom=-2)])
            own_text = clean(ocr_split.part_text(doc, own))
            stem_text = clean(ocr_split.part_text(doc, stems))
            rows = ocr_split.scheme_rows_for(ms, x["ref"])
            ms_text = ocr_split.part_text(md, rows) if rows else ""
            fmt = ("extended-response" if x["marks"] >= 6 else
                   "multiple-choice" if x["marks"] == 1 and MCQ.search(own_text) else "structured")
            scores = combine((topic_scores(own_text, allowed, paper_compiled), 1.6), (topic_scores(stem_text, allowed, paper_compiled), 0.6),
                             (topic_scores(ms_text, allowed, paper_compiled), 0.5), (topic_scores(qtexts[x["q"]], allowed, paper_compiled), 0.3))
            codes = overrides.get((p["code"], p["session"], x["ref"])) or pick(scores)
            section = getattr(mod, "section_code", None)
            fixed = section and section(p["code"], x["q"])
            if fixed:                   # the paper's section names the topic (Geography Paper 3)
                codes = [fixed] + [c for c in codes if c != fixed and not c.startswith(fixed.rsplit(".", 1)[0] + ".")][:1]
            if p.get("insert_file"):
                # a lead-in's "Study Figure 2 in the resources booklet" serves the parts after it, up to the
                # next one; "use evidence from the resources booklet" (the whole booklet) adds no figure
                if x["q"] != figs_q:
                    figs, figs_q = set(), x["q"]
                before = [labels for at, labels in leads if at <= tuple(x["start"])]
                if before and before[-1] is not figs_seen:
                    figs = figs_seen = before[-1]
                figs = booklet_labels(own_text) or figs
                booklet = booklet_pages(p["insert_file"], figs)
            else:
                booklet = []
            skills = cfg["skills"](stem_text + " " + own_text, own_text)
            row = {
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": p.get("title"), "tier": p.get("tier"),
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": None, "levels": False,
                "difficulty": difficulty(x["marks"], fmt, skills, ms_text, False),
                "prompt": re.sub(r"^box\s+", "", aqa_split.MARKS.sub("", title_for(own_text))).strip(),
                "stemRegions": [list(r) for r in stems], "ownRegions": [list(r) for r in own],
                "schemeRegions": [list(r) for r in rows], "insertRegions": [list(r) for r in booklet],
                "text": own_text[:600],
            }
            mine.append(row)
        skill_only = getattr(mod, "SKILL_PREFIX", None)
        if skill_only:          # a part filed under skills alone (a median, a plot) also takes its question's topic
            for r in mine:
                if r["codes"] and all(c.startswith(skill_only) for c in r["codes"]):
                    sib = [c for o in mine if o["q"] == r["q"] for c in o["codes"] if not c.startswith(skill_only)]
                    if sib:
                        r["codes"] = [max(sib, key=sib.count)] + r["codes"][:1]
        fallback = getattr(mod, "FALLBACK", None)
        for r in mine:          # a part with no keyword of its own takes its question's commonest topic
            if not r["codes"]:
                sib = [c for o in mine if o["q"] == r["q"] and o is not r for c in o["codes"]]
                if sib:
                    r["codes"] = [max(sib, key=sib.count)]
                elif fallback and re.search(fallback[1], r["text"], re.I):
                    r["codes"] = [fallback[0]]
        out += mine
        print(p["code"], p["session"], len(mine), "parts", file=sys.stderr)
    print(len(skipped), "papers skipped", file=sys.stderr)
    return out


if __name__ == "__main__":
    rows = build(sys.argv[1], json.load(open(sys.argv[2])))
    json.dump(rows, open(sys.argv[3], "w"), indent=1)
    print(len(rows), "parts")
