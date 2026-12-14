"""Index OCR Biology A (H420/H020) past papers into question-bank parts.

    python3 build_ocr_biology.py papers.json out.json

papers.json lists the papers: code, session, year, route, qp, ms, er (official
URLs) and qp_file, ms_file (local copies). For each paper the script splits
the question paper into parts (ocr_split), finds each part's mark-scheme
rows, reads multiple-choice answers, tags each part with ElevateU's own
subdivisions of the specification (ocr_biology_topics), its format, skills
and an estimated difficulty, and records the page regions to crop.

Classification is ElevateU's own: keyword scores against our subdivisions,
limited to the modules each paper assesses.
"""
import json
import math
import re
import sys

import pymupdf

import ocr_split
from ocr_biology_topics import TOPICS

# Modules each component assesses (module 1, practical skills, is in all).
PAPER_MODULES = {
    "H420/01": {"2", "3", "5"},
    "H420/02": {"2", "4", "6"},
    "H420/03": {"2", "3", "4", "5", "6"},
    "H020/01": {"2", "3", "4"},
    "H020/02": {"2", "3", "4"},
}


def compile_topics():
    out = {}
    for code, terms in TOPICS.items():
        pats = []
        for term in terms:
            m = re.fullmatch(r"(.*):(\d+)", term)
            pat, w = (m.group(1), int(m.group(2))) if m else (term, 1)
            pats.append((re.compile(r"(?<![\w-])(?:" + pat + r")(?![\w-])", re.I), w))
        out[code] = pats
    return out


COMPILED = compile_topics()


def topic_scores(text, allowed):
    scores = {}
    for code, pats in COMPILED.items():
        if code.split(".")[0] not in allowed:
            continue
        s = 0.0
        for pat, w in pats:
            n = len(pat.findall(text))
            if n:
                s += w * (1 + math.log(n))
        if s:
            scores[code] = s
    return scores


def combine(*weighted):
    out = {}
    for scores, w in weighted:
        for k, v in scores.items():
            out[k] = out.get(k, 0) + v * w
    return out


def pick(scores):
    if not scores:
        return []
    ranked = sorted(scores.items(), key=lambda kv: -kv[1])
    best = ranked[0][1]
    if best < 2:
        # weak evidence: still file the part under its likeliest topic, so topic filters can find it
        return [ranked[0][0]] if best > 0 else []
    codes = [ranked[0][0]]
    for code, s in ranked[1:3]:
        if s >= 0.8 * best:
            codes.append(code)
    return codes


CALC = re.compile(r"\bcalculat|\bshow your working|significant figures?|decimal places?|\bestimate the\b|percentage (change|increase|decrease)|"
                  r"\bratio\b|\bmagnification\b|\bmean\b|\brate of\b.*\bunits?\b|\bstandard deviation\b|\bchi[- ]squared?\b|\bt[- ]test\b|Simpson", re.I)
PRACTICAL = re.compile(r"\binvestigat|\bexperiment|\bprocedure\b|\bapparatus\b|\bmethod\b|\bvariables?\b|\breliab|\bvalid|\buncertaint|"
                       r"\brepeat|\bprecis|\baccura|\bpercentage error\b|\bcontrol(led)?\b|\bresolution of\b|\bpractical\b|\bresults?\b.*\bimprove", re.I)
DATA = re.compile(r"\b(Fig\.|Figure|Table)\s*\d", re.I)
DRAW = re.compile(r"\b(draw|sketch|plot|complete the graph|label)\b", re.I)


def classify_skills(qtext, own_text, mstext):
    skills = []
    if CALC.search(own_text) or re.search(r"correct answer\s*=?\s*\d+\s*marks|award \d+ marks? for (the )?correct answer|marks? for (correct )?working", mstext, re.I):
        skills.append("calculation")
    if PRACTICAL.search(own_text):
        skills.append("practical")
    if DATA.search(qtext):
        skills.append("data-interpretation")
    return skills


# Module 1 (practical skills) stages, for parts that test them.
PRACTICAL_STAGES = [
    ("1.1.1", re.compile(r"\b(plan|design|describe how|outline how|method|procedure|hypothes[ie]s|variables? (that|which) (should|must) be controlled|risk|safety)\b", re.I)),
    ("1.1.2", re.compile(r"\b(apparatus|equipment|measur(e|ing)|record|graticule|colorimeter|potometer|technique|set up|pipette|dilution)\b", re.I)),
    ("1.1.3", re.compile(r"\b(calculate|plot|draw a graph|graph|table|mean|standard deviation|statistical|t-test|chi|correlation|conclusion|trend|analyse)\b", re.I)),
    ("1.1.4", re.compile(r"\b(evaluat|limitation|improve|reliab|valid|accura|precis|uncertaint|percentage error|anomal|repeat)\w*", re.I)),
]


def practical_codes(own_text):
    return [code for code, pat in PRACTICAL_STAGES if pat.search(own_text)][:2]


def difficulty(marks, fmt, skills, mstext, levels):
    """ElevateU's estimate: marks, demand of the command word, and skills."""
    score = 0.0
    score += {1: 0, 2: 1, 3: 1.6, 4: 2.2, 5: 2.6}.get(marks, 3.2)
    if fmt == "multiple-choice":
        score -= 0.4
    if "calculation" in skills:
        score += 0.6
    if levels:
        score += 1
    if re.search(r"\bmax\b", mstext):
        score += 0.2
    if score < 0.5:
        return "warm-up"
    if score < 1.6:
        return "core"
    if score < 2.6:
        return "stretch"
    return "challenge"


COMMAND = re.compile(r"\b(Explain|Describe|Suggest|Evaluate|Discuss|Calculate|State|Name|Identify|Outline|Compare|Analyse|Deduce|Draw|Complete|"
                     r"Determine|Estimate|Give|Use|Which|What|Sketch|Plot|Show|Justify|Predict|Assess|Comment|Define|Label)\b")


def title_for(own_text):
    t = re.sub(r"\s+", " ", own_text)
    t = re.sub(r"^\s*(\d{1,2}\s*)?(\([a-h]\)\*?\s*)?(\([ivx]+\)\s*)?", "", t)
    m = COMMAND.search(t)
    s = t[m.start():] if m else t
    s = re.split(r"(?<=[.?])\s|\.{4,}|\[\d+\]|Your answer", s)[0].strip()
    return (s[:117] + "…") if len(s) > 120 else s


INSERT_REF = re.compile(r"\b(Fig\.?|Table)\s*(\d{1,2}(?:\.\d)?[a-z]?)\b(?:(?!\b(?:Fig|Table)\b).){0,40}?\b(?:on|in) the insert",
                        re.I | re.S)


def insert_pages(path, qtext):
    """Insert pages holding the figures and tables a question says are on the insert: (page, top, bottom).

    A page's part is what lies above its copyright notice. Pages are matched
    by the figure's label; where the label is part of a picture, every page
    with content is used (short inserts carry one figure or table each).
    """
    labels = {m.group(2) for m in INSERT_REF.finditer(qtext)}
    if not labels and not re.search(r"\b(?:on|in) the insert\b", qtext, re.I):
        return []
    doc = pymupdf.open(path)
    content = {}
    for pno in range(doc.page_count):
        page = doc[pno]; H = page.rect.height
        blocks = page.get_text("blocks")
        if any(re.search(r"INSTRUCTIONS", b[4]) for b in blocks):
            continue                                            # the cover
        cut = min([b[1] for b in blocks if re.search(r"Copyright Information|Summary of updates", b[4])] + [0.915 * H])
        if cut < 0.15 * H:
            continue                                            # a copyright or updates page
        boxes = [(b[1], b[3]) for b in blocks if 0.06 * H < b[1] < cut]
        boxes += [(r.y0, r.y1) for img in page.get_images() for r in page.get_image_rects(img[0])
                  if r.height > 20 and r.y0 < cut and r.y1 > 0.06 * H]
        if boxes:
            top = max(0.06 * H, min(t for t, _ in boxes) - 6)
            content[pno] = (top, min(cut - 4, max(b for _, b in boxes) + 6), page.get_text())
    pages = [p for p, (_, _, text) in content.items()
             if any(re.search(rf"\b(?:Fig\.?|Table)\s*{re.escape(l)}(?!\.?\d)", text) for l in labels)]
    if not pages:
        pages = list(content)
    return [(p, content[p][0], content[p][1]) for p in pages]


LEADIN_SKIP = re.compile(r"SECTION [AB]|Answer all|You should spend|put the letter|Turn over|BLANK PAGE|END OF|©|"
                         r"ADDITIONAL ANSWER|DO NOT WRITE|answer space|\.{6}")
# Lead-ins that name no questions but serve more than the next one, read by hand.
LEADIN_ALSO = {("H420/01", "June 2025", "7"): ["8"]}


def lead_ins(doc, parts, paper):
    """Shared lead-ins: text between one question's last mark and the next question's number.

    Returns {question: [(start, end)]} for the questions each lead-in serves:
    those it names ("Use the diagram to answer questions 14 and 15"), else the next one.
    """
    out, prev, seen = {}, None, set()
    for x in parts:
        if x["q"] in seen:
            prev = x["end"]
            continue
        seen.add(x["q"])
        if prev:
            start = (prev[0], prev[1] + 2)
            text = ocr_split.part_text(doc, ocr_split.regions(doc, start, x["qStart"], pad_top=0, pad_bottom=-2))
            lines = [l for l in re.split(r"\s{2,}|\n", text) if l.strip() and not LEADIN_SKIP.search(l)]
            m = re.search(r"questions?\s+(\d+)\s*(and|to|-|–)\s*(\d+)", text, re.I)
            named = bool(m) and int(m.group(1)) == int(x["q"])
            # a scan's OCR text is too rough to trust a lead-in that names no questions
            if named or (not paper.get("scanned") and len(" ".join(lines)) > 25):
                if named:
                    a, z = int(m.group(1)), int(m.group(3))
                    targets = [str(n) for n in range(a, z + 1)] if m.group(2) != "and" else [str(a), str(z)]
                else:
                    targets = [x["q"]] + LEADIN_ALSO.get((paper["code"], paper["session"], x["q"]), [])
                for q in targets:
                    out.setdefault(q, []).append((start, x["qStart"]))
        prev = x["end"]
    return out


# Parts whose wording names no topic keyword, filed by reading the question.
TOPIC_OVERRIDES = {
    ("H420/02", "June 2024", "9"): ["3.1.1.1"],                # SA:VOL of a 4 cm cube
    ("H420/02", "November 2021", "8"): ["4.1.1.4"],            # how many people have lupus (autoimmune)
    ("H420/01", "November 2020", "9"): ["4.2.2.3"],            # reading a Spearman's rank result
    ("H420/01", "June 2018", "9"): ["3.1.1.3"],                # peak expiratory flow graph
    ("H420/02", "Practice paper set 2", "5"): ["2.1.4.2"],     # energy graph of an enzyme-controlled reaction
}

# Mark-scheme rows whose printed label disagrees with the question paper (read by
# hand): (scheme label, which of its rows) -> the question paper's reference.
MS_ALIAS = {
    ("H020/01", "November 2021"): {("23(a)(ii)", 1): "23(a)(iii)"},   # "(ii)" printed twice
    ("H020/02", "November 2020"): {("3(c)(i)", 0): "3(c)"},
    ("H020/02", "June 2017"): {("2(a)", 0): "2"},                     # the paper prints no "(a)"
    ("H420/02", "Practice paper set 2"): {("16(b)(i)", 0): "16(b)", ("18(c)(i)", 0): "18(c)",
                                          ("21(b)(iii)", 0): "21(b)"},
}


def build(papers):
    out = []
    for p in papers:
        split = ocr_split.split_scanned if p.get("scanned") else ocr_split.split_paper
        # Positions and text come from OCR's own file, not a copy with figures redrawn (redraw_figures.py).
        doc, parts, total = split(p.get("qp_original") or p["qp_file"])
        if not parts:
            print("skipped (no text layer or no parts):", p["code"], p["session"], file=sys.stderr)
            continue
        md, ms = ocr_split.split_scheme(p["ms_file"])
        for (k, n), to in MS_ALIAS.get((p["code"], p["session"]), {}).items():
            if k in ms and len(ms[k]) > n:
                ms[to] = ms[k][n:n + 1] if n else ms.pop(k)
                if n:
                    del ms[k][n]
        shared = lead_ins(doc, parts, p)
        allowed = PAPER_MODULES[p["code"]]
        # Whole-question text, to steady the tagging of short parts.
        qtexts = {}
        for x in parts:
            regs = ocr_split.regions(doc, x["qStart"], x["end"])
            qtexts.setdefault(x["q"], "")
        for q in qtexts:
            q_parts = [x for x in parts if x["q"] == q]
            regs = ocr_split.regions(doc, q_parts[0]["qStart"], q_parts[-1]["end"])
            qtexts[q] = ocr_split.part_text(doc, regs)
        q_insert = {q: insert_pages(p["insert_file"], t) for q, t in qtexts.items()} if p.get("insert_file") else {}
        q_ms = {}
        for x in parts:
            rows = ocr_split.scheme_rows_for(ms, x["ref"])
            q_ms[x["q"]] = q_ms.get(x["q"], "") + " " + ocr_split.part_text(md, rows) if rows else q_ms.get(x["q"], "")
        for x in parts:
            own = ocr_split.regions(doc, x["start"], x["end"])
            stems = ocr_split.join_strips(
                [r for a, b in shared.get(x["q"], []) for r in ocr_split.regions(doc, a, b, pad_top=0, pad_bottom=-2)]
                + [r for a, b in x["stems"] for r in ocr_split.regions(doc, a, b, pad_bottom=-2)])
            own_text = ocr_split.part_text(doc, own)
            stem_text = ocr_split.part_text(doc, stems)
            rows = ocr_split.scheme_rows_for(ms, x["ref"])
            ms_text = ocr_split.part_text(md, rows) if rows else ""
            mcq = "Your answer" in own_text and x["marks"] <= 2
            answer = ocr_split.scheme_answer(md, rows) if (mcq and rows) else None
            levels = bool(re.search(r"Level 3|Level 2|level of response", ms_text, re.I)) or x["ref"].endswith("*")
            fmt = "multiple-choice" if mcq else ("extended-response" if levels or x["marks"] >= 6 else "structured")
            scores = combine((topic_scores(own_text, allowed), 1.6), (topic_scores(stem_text, allowed), 0.5),
                             (topic_scores(ms_text, allowed), 0.8), (topic_scores(qtexts[x["q"]], allowed), 0.25),
                             (topic_scores(q_ms[x["q"]], allowed), 0.1))
            codes = TOPIC_OVERRIDES.get((p["code"], p["session"], x["ref"])) or pick(scores)
            skills = classify_skills(stem_text + " " + own_text, own_text, ms_text)
            if "practical" in skills:
                codes = codes + practical_codes(own_text)
            out.append({
                "paperCode": p["code"], "session": p["session"], "year": p["year"], "route": p["route"],
                "qp": p["qp"], "ms": p["ms"], "er": p.get("er"), "title": p.get("title"),
                "ref": x["ref"], "q": x["q"], "marks": x["marks"], "format": fmt, "skills": skills,
                "codes": codes, "answer": answer, "levels": levels,
                "difficulty": difficulty(x["marks"], fmt, skills, ms_text, levels),
                "prompt": title_for(own_text),
                "stemRegions": [list(r) for r in stems], "ownRegions": [list(r) for r in own],
                "schemeRegions": [list(r) for r in rows],
                "insertRegions": [list(r) for r in q_insert.get(x["q"], [])],
                "text": own_text[:600],
            })
    return out


if __name__ == "__main__":
    papers = json.load(open(sys.argv[1]))
    rows = build(papers)
    json.dump(rows, open(sys.argv[2], "w"), indent=1)
    print(len(rows), "parts")
