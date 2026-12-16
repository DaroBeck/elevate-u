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


def history_skills(qtext, own):
    out = []
    if re.search(r"\b(?:Source|Interpretation)s?\s+[A-F]\b", own):
        out.append("source-analysis")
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
    "english-language": {"topics": "aqa_english_language_topics", "skills": lambda qtext, own: [], "total": 80, "scheme": "flow"},
    "english-literature": {"topics": "aqa_english_literature_topics", "skills": lambda qtext, own: [], "optional": "always", "scheme": "headed", "lead_topics": 3},
    "history": {"topics": "aqa_history_topics", "skills": history_skills, "spag": 4, "booklet_topics": 0.4},
}

MARK_TOKEN = re.compile(r"\[\s*(\d{1,2})\s*marks?\s*\]", re.I)


def mark_tokens(doc):
    """Every "[n marks]" printed after the cover: a paper with optional questions prints no total for them all."""
    return [int(m) for pno in range(1, doc.page_count) for m in MARK_TOKEN.findall(doc[pno].get_text())]


BOOKLET_REF = re.compile(r"\bFigures?\s+(\d+)(?:\s*(?:,|and)\s*(\d+))?[^.?]{0,60}?\b(?:resources booklet|insert)\b", re.I)


def booklet_labels(text):
    """The figures a lead-in sends the reader to: "Study Figure 2 in the resources booklet" → {"Figure 2"}."""
    return {f"Figure {n}" for m in BOOKLET_REF.finditer(text) for n in m.groups() if n}


HEADING = re.compile(r"(?m)^\s*(?:Source|Interpretation|Figure)\s+[A-Z0-9]+\s*$")
NO_SOURCE = re.compile(r"There is no source material printed on this page|END OF SOURCES?\b", re.I)


def booklet_pages(path, labels, runs=False):
    """Pages of a resources booklet (Geography Paper 3) or sources insert (History) holding the given labels:
    "Figure 2" and "Figure 2 continued" each fill a page; "Interpretation A" and "Interpretation B" may share one. (page, top, bottom) above the page's foot."""
    if not labels:
        return []
    doc = pymupdf.open(path)
    out = []
    running = False
    for pno in range(1, doc.page_count):
        page = doc[pno]; H = page.rect.height
        text = page.get_text()
        hit = any(re.search(rf"(?m)^\s*{re.escape(l)}(?:\s+continued)?(?:\s*$|\s{{2,}}\S)", text, re.I) for l in labels)
        if runs:        # an English source runs on over pages that carry no heading of their own
            if not hit and (HEADING.search(text) or NO_SOURCE.search(text)):
                running = False
            hit = hit or running
            running = hit and not NO_SOURCE.search(text)
        if not hit:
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


def scheme_of(cfg, path, science):
    if cfg.get("scheme") == "flow":
        return aqa_split.split_scheme_flow(path)
    if cfg.get("scheme") == "headed":
        return aqa_split.split_scheme_flow(path, aqa_split.HEADED_LABEL)
    return aqa_split.split_scheme(path, science=science)


def build(subject, papers):
    cfg = BANKS[subject]
    mod = importlib.import_module(cfg["topics"])
    compiled = compile_topics(mod.TOPICS)
    overrides = getattr(mod, "TOPIC_OVERRIDES", {})
    out, skipped = [], []
    for p in papers:
        if p.get("scan_file"):          # a scanned paper, given an OCR text layer (ocr_scan.py)
            _, refs = scheme_of(cfg, p["ms_file"], True)
            doc, parts, total = aqa_split.split_scanned(p["scan_file"], list(refs)) or (None, [], None)
        else:
            doc, parts, total = aqa_split.split_paper(p["qp_file"])
        split_parts = list(parts)        # every question the paper prints, before any is left out
        if total is None and cfg.get("total"):
            total = cfg["total"]         # a cover printed as an image (8700/1 June 2023)
        gone = WITHDRAWN.get((p["code"], p["session"]), set())
        if gone:
            total -= sum(x["marks"] for x in parts if x["q"] in gone)
            parts = [x for x in parts if x["q"] not in gone]
        withheld = getattr(mod, "WITHHELD", {}).get((p["code"], p["session"]))
        if withheld:                     # a source AQA did not reproduce: its questions out, the rest checked on their own
            parts = [x for x in parts if str(int(x["q"])) not in withheld]
            _, ms_refs = scheme_of(cfg, p["ms_file"], True)
            total = sum(x["marks"] for x in parts) if all(x["ref"] in ms_refs for x in parts) else -1
        got = sum(x["marks"] for x in parts)
        if cfg.get("spag") and parts and total == got + cfg["spag"]:
            total = got          # History: the printed total counts 4 marks for SPaG, which no part shows as its own
        if cfg.get("optional") and (total is None or cfg["optional"] == "always") and parts:
            # optional questions: no printed total covers them all, so every "[n marks]" must be a part's
            # and every part must have its scheme row (checked below, before the paper is kept)
            toks = mark_tokens(doc)
            for x in parts:     # "Either (hot deserts) … [9 marks] Or (cold environments) … [9 marks]": one is answered
                own = ocr_split.part_text(doc, ocr_split.regions(doc, x["start"], x["end"]))
                if re.search(r"\bEither\b.{0,200}\[\s*\d+\s*marks?\s*\].{0,40}\bOr\b", own, re.S | re.I) and x["marks"] % 2 == 0:
                    x["marks"] //= 2
                    toks.remove(x["marks"])
            got = sum(x["marks"] for x in parts)
            _, ms_refs = scheme_of(cfg, p["ms_file"], True)
            refs = [x["ref"] for x in parts]
            # a label can carry two prompts of a mark each (8035/2 June 2025 04.3), so marks are compared in sum
            total = got if (sum(toks) == got and sorted(refs) == sorted(ms_refs)) else -1
        if not parts or got != total:
            skipped.append((p["code"], p["session"], got, total))
            print("skipped:", p["code"], p["session"], got, "of", total, file=sys.stderr)
            continue
        md, ms = scheme_of(cfg, p["ms_file"], any("." in x["ref"] for x in parts))
        refs = [x["ref"] for x in parts]
        if cfg.get("scheme") in ("flow", "headed"):     # one scheme for a question printed in parts (specimen 8700/1 01.1–01.4)
            ms.update({r: ms[r.split(".")[0]] for r in refs if r not in ms and r.split(".")[0] in ms})
        no_rows = [r for r in refs if not ocr_split.scheme_rows_for(ms, r)]
        if no_rows:
            print("  no scheme rows:", p["code"], p["session"], no_rows, file=sys.stderr)
        shared = {}                     # lead-ins inside a question are aqa_split's
        limits = getattr(mod, "PAPER_TOPICS", {}).get(paper_number(p["code"]))
        limits_for = getattr(mod, "topic_limits", None)   # a question's own option (History)

        def within(lims):
            sub = {c: v for c, v in compiled.items() if not lims or any(c == l or c.startswith(l + ".") for l in lims)}
            return sub, {c.split(".")[0] for c in sub}
        labels_of = getattr(mod, "booklet_labels", booklet_labels)
        qtexts = {}
        for q in dict.fromkeys(x["q"] for x in parts):
            qp = [x for x in parts if x["q"] == q]
            qtexts[q] = ocr_split.part_text(doc, ocr_split.regions(doc, qp[0]["qStart"], qp[-1]["end"]))
        mine = []
        figs, figs_q, figs_seen = set(), None, None
        # where the paper sends the reader to the booklet: (page, y, figures), in reading order
        leads = [((pno, b[1]), labels_of(b[4])) for pno in range(doc.page_count) for b in doc[pno].get_text("blocks")
                 if p.get("insert_file") and labels_of(b[4])]
        # a part's own words are its own: only a lead-in standing outside every part serves the parts after it
        leads = [(at, labels) for at, labels in leads if not any(tuple(x["start"]) <= at < tuple(x["end"]) for x in split_parts)]
        for x in parts:
            own = ocr_split.regions(doc, x["start"], x["end"])
            stems = ocr_split.join_strips(
                [r for a, b in shared.get(x["q"], []) for r in ocr_split.regions(doc, a, b, pad_top=0, pad_bottom=-2)]
                + [r for a, b in x["stems"] for r in ocr_split.regions(doc, a, b, pad_bottom=-2)])
            own_text = clean(ocr_split.part_text(doc, own))
            stem_text = clean(ocr_split.part_text(doc, stems))
            rows = ocr_split.scheme_rows_for(ms, x["ref"])
            ms_text = ocr_split.part_text(md, rows) if rows else ""
            paper_compiled, allowed = within(limits_for(p["code"], x["q"], session=p["session"]) if limits_for else limits)
            fmt = ("extended-response" if x["marks"] >= 6 else
                   "multiple-choice" if x["marks"] == 1 and MCQ.search(own_text) else "structured")
            scores = combine((topic_scores(own_text, allowed, paper_compiled), 1.6), (topic_scores(stem_text, allowed, paper_compiled), 0.6),
                             (topic_scores(ms_text, allowed, paper_compiled), 0.5), (topic_scores(qtexts[x["q"]], allowed, paper_compiled), 0.3))
            if cfg.get("lead_topics"):     # the set text's title, printed as a heading above its question (English Literature)
                prev = max([tuple(o["end"]) for o in split_parts if int(o["q"]) < int(x["q"])], default=(x["qStart"][0], 0))
                lead = clean(ocr_split.part_text(doc, ocr_split.regions(doc, list(prev), x["qStart"]))) if tuple(prev) < tuple(x["qStart"]) else ""
                scores = combine((scores, 1), (topic_scores(lead, allowed, paper_compiled), cfg["lead_topics"]))
            codes = overrides.get((p["code"], p["session"], x["ref"])) or pick(scores)
            section = getattr(mod, "section_code", None)
            fixed = section and section(p["code"], x["q"], ref=x["ref"], session=p["session"])
            if fixed:                   # the paper's section names the topic (Geography Paper 3)
                codes = [fixed] + [c for c in codes if c != fixed and not c.startswith(fixed.rsplit(".", 1)[0] + ".")][:1]
            if p.get("insert_file"):
                # a lead-in's "Study Figure 2 in the resources booklet" serves the parts after it, up to the
                # next one; "use evidence from the resources booklet" (the whole booklet) adds no figure
                if x["q"] != figs_q:
                    figs, figs_q = set(), x["q"]
                prev_end = max([tuple(o["end"]) for o in split_parts if int(o["q"]) < int(x["q"])], default=(-1, 0))
                before = [labels for at, labels in leads if prev_end <= at <= tuple(x["start"])]
                if before and before[-1] is not figs_seen:
                    figs = figs_seen = before[-1]
                figs = labels_of(own_text) or figs
                booklet = booklet_pages(p["insert_file"], figs, getattr(mod, "BOOKLET_RUNS", False))
            else:
                booklet = []
            if booklet and cfg.get("booklet_topics"):   # a source's own words say what a short source question is about
                ins = pymupdf.open(p["insert_file"])
                extra = topic_scores(" ".join(ins[pg].get_text() for pg, _, _ in booklet), allowed, paper_compiled)
                if not overrides.get((p["code"], p["session"], x["ref"])) and not fixed:
                    codes = pick(combine((scores, 1), (extra, cfg["booklet_topics"])))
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
