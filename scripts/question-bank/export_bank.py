"""Write the indexed parts (after render_crops.py) as the app's question-bank data.

    python3 export_bank.py parts.json papers.json prefix out.json [examiner_dir]

Output, keyed by route: the papers, and for each part a compact record the
app expands in src/lib/questionBankIndexed.ts. Image entries are
[key, width, height]; the key is the file name under prefix in storage.

With examiner_dir (the app's public/question-bank/examiner), each paper whose
entry has a local examiners' report (`er_file`) gets a JSON file there of the
report's comments by question (examiner_comments.py), fetched when a student
opens them; each part lists the comments that are about it ("e"). A part whose
own strips include the paper's printed answer lines (runs of dots) is marked
"ln"; the app's paper PDF rules answer lines under every other written part.
"""
import json
import os
import re
import sys

import pymupdf

from examiner_comments import comments

DOTTED = re.compile(r"\.{20,}|…{8,}")


def has_answer_lines(path, regions, docs={}):
    """Whether a part's own strips include the paper's printed answer lines (runs of dots)."""
    if not path:
        return False
    doc = docs.setdefault(path, pymupdf.open(path))
    for pno, top, bottom in regions:
        page = doc[pno]
        if DOTTED.search(page.get_text(clip=pymupdf.Rect(0, top, page.rect.width, bottom))):
            return True
    return False

LABELS = {
    "7401/1": ("Paper 1", "AS Paper 1"), "7401/2": ("Paper 2", "AS Paper 2"),
    "7402/1": ("Paper 1", "Paper 1"), "7402/2": ("Paper 2", "Paper 2"), "7402/3": ("Paper 3", "Paper 3"),
    "8BN0/1": ("Paper 1", "AS Paper 1: Core biology"), "8BN0/2": ("Paper 2", "AS Paper 2: Core biology and practical skills"),
    "9BN0/1": ("Paper 1", "The natural environment and species survival"), "9BN0/2": ("Paper 2", "Energy, exercise and co-ordination"),
    "9BN0/3": ("Paper 3", "General and practical applications in biology"),
    "8BI0/1": ("Paper 1", "AS Paper 1: Core cellular biology and microbiology"), "8BI0/2": ("Paper 2", "AS Paper 2: Core physiology and ecology"),
    "9BI0/1": ("Paper 1", "Advanced biochemistry, microbiology and genetics"), "9BI0/2": ("Paper 2", "Advanced physiology, evolution and ecology"),
    "9BI0/3": ("Paper 3", "General and practical principles in biology"),
    "H022/01": ("Component 1", "Foundations of biology"), "H022/02": ("Component 2", "Biology in depth"),
    "H422/01": ("Component 1", "Fundamentals of biology"), "H422/02": ("Component 2", "Scientific literacy in biology"),
    "H422/03": ("Component 3", "Practical skills in biology"),
    "2400U10": ("Unit 1", "Basic biochemistry and cell organisation"), "2400U20": ("Unit 2", "Biodiversity and physiology of body systems"),
    "1400U30": ("Unit 3", "Energy, homeostasis and the environment"), "1400U40": ("Unit 4", "Variation, inheritance and options"),
    "B400U10": ("Component 1", "Basic biochemistry and cell organisation"), "B400U20": ("Component 2", "Biodiversity and physiology of body systems"),
    "A400U10": ("Component 1", "Energy for life"), "A400U20": ("Component 2", "Continuity of life"),
    "A400U30": ("Component 3", "Requirements for life"),
    **{f"WBI1{n}/01": (f"Unit {n}", t) for n, t in enumerate(("Molecules, diet, transport and health", "Cells, development, biodiversity and conservation",
                                                               "Practical skills in biology I", "Energy, environment, microbiology and immunity",
                                                               "Respiration, internal environment, coordination and gene technology",
                                                               "Practical skills in biology II"), 1)},
    **{f"9700/{p}{v}": (f"Paper {p}", t) for p, t in ((1, "Multiple choice"), (2, "AS Level structured questions"),
                                                       (4, "A Level structured questions"), (5, "Planning, analysis and evaluation"))
       for v in (1, 2, 3)},
    "H420/01": ("Paper 1", "Biological processes"), "H420/02": ("Paper 2", "Biological diversity"),
    "H420/03": ("Paper 3", "Unified biology"), "H020/01": ("AS Paper 1", "Breadth in biology"),
    "H020/02": ("AS Paper 2", "Depth in biology"),
    "9CH0/01": ("Paper 1", "Advanced inorganic and physical chemistry"),
    "9CH0/02": ("Paper 2", "Advanced organic and physical chemistry"),
    "9CH0/03": ("Paper 3", "General and practical principles in chemistry"),
    "8CH0/01": ("AS Paper 1", "Core inorganic and physical chemistry"),
    "8CH0/02": ("AS Paper 2", "Core organic and physical chemistry"),
    "9MA0/1": ("Paper 1", "Pure mathematics 1"), "9MA0/2": ("Paper 2", "Pure mathematics 2"),
    "9MA0/31": ("Paper 3", "Statistics"), "9MA0/32": ("Paper 3", "Mechanics"),
    "9MA0/3": ("Paper 3", "Statistics and mechanics"),
    "H640/01": ("Paper 1", "Pure mathematics and mechanics"),
    "H640/02": ("Paper 2", "Pure mathematics and statistics"),
    "H640/03": ("Paper 3", "Pure mathematics and comprehension"),
    "H630/01": ("AS Paper 1", "Pure mathematics and mechanics"),
    "H630/02": ("AS Paper 2", "Pure mathematics and statistics"),
    "Y420/01": ("Core pure", "Core pure"), "Y421/01": ("Mechanics major", "Mechanics major"),
    "Y422/01": ("Statistics major", "Statistics major"), "Y431/01": ("Mechanics minor", "Mechanics minor"),
    "Y432/01": ("Statistics minor", "Statistics minor"), "Y433/01": ("Modelling with algorithms", "Modelling with algorithms"),
    "Y434/01": ("Numerical methods", "Numerical methods"), "Y435/01": ("Extra pure", "Extra pure"),
    "Y436/01": ("Further pure with technology", "Further pure with technology"),
    "Y410/01": ("AS Core pure", "Core pure"), "Y411/01": ("AS Mechanics a", "Mechanics a"),
    "Y412/01": ("AS Statistics a", "Statistics a"), "Y413/01": ("AS Modelling with algorithms", "Modelling with algorithms"),
    "Y414/01": ("AS Numerical methods", "Numerical methods"), "Y415/01": ("AS Mechanics b", "Mechanics b"),
    "Y416/01": ("AS Statistics b", "Statistics b"),
}


def comment_keys(ref, found):
    """The report's comments on a part: its own, else its parent's, else its sub-parts'."""
    if ref in found:
        return [ref]
    parent = ref
    while "(" in parent:
        parent = re.sub(r"\([^)]*\)$", "", parent)
        if parent in found:
            return [parent]
    return sorted((k for k in found if k.startswith(ref + "(")), key=lambda k: list(found).index(k))


def safe(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def source_pages(part):
    """Physical one-based PDF pages from the source region lists.
    Separate inserts are not pages of the question paper and must not affect the
    question/context locator. A missing scheme is represented by zero."""
    first = lambda name: next((r[0] + 1 for r in part.get(name, []) if isinstance(r[0], int) and r[0] >= 0), 0)
    question = first("ownRegions")
    context = first("stemRegions") or question
    return [question, min(question, context) if question else 0, first("schemeRegions")]


def main(parts_path, papers_path, prefix, out_path, examiner_dir=None):
    parts = json.load(open(parts_path))
    papers = json.load(open(papers_path))
    out = {}
    index = {}
    reports = {}
    for p in papers:
        if not any(x["qp"] == p["qp"] for x in parts):
            continue
        route = out.setdefault(p["route"], {"prefix": prefix, "papers": [], "parts": []})
        # AQA and other boards' papers carry their label (the archive's paper group) and title
        label, title = LABELS.get(p["code"]) or (p["label"], p.get("paperTitle") or p["label"])
        index[p["qp"]] = len(route["papers"])
        entry = {
            "code": p["code"], "sitting": p["session"], "year": p["year"], "label": label, "title": title,
            "qp": p["qp"], "ms": p["ms"], **({"er": p["er"]} if p.get("er") else {}),
            **({"tier": p["tier"]} if p.get("tier") else {}),
            # a legacy specification's paper: the bank lists it under that specification, not the current one
            **({"lg": p.get("legacySpec") or "legacy"} if p.get("legacy") else {}),
        }
        if examiner_dir and p.get("er_file"):
            found = comments(p["er_file"], pearson=p.get("board") == "pearson")
            if found:
                name = f"{safe(p['route'])}-{safe(p['code'])}-{safe(p['session'])}.json"
                os.makedirs(examiner_dir, exist_ok=True)
                json.dump(found, open(os.path.join(examiner_dir, name), "w"), separators=(",", ":"), ensure_ascii=False)
                entry["erc"] = name
                reports[p["qp"]] = found
        route["papers"].append(entry)
    files = {p["qp"]: p.get("qp_file") for p in papers}
    key = lambda imgs: [[k.rsplit("/", 1)[-1].removesuffix(".webp"), w, h] for k, w, h in imgs]
    for x in parts:
        route = out[x["route"]]
        if not x["own"]:
            continue
        row = {
            "p": index[x["qp"]], "ref": x["ref"], "m": x["marks"], "f": x["format"], "d": x["difficulty"],
            "c": x["codes"], "t": x["prompt"],
            "q": key(x["own"]),
            "pg": source_pages(x),
        }
        if x.get("cropQuality"):
            row["qc"] = sorted(set(x["cropQuality"]))
        if x["format"] != "multiple-choice" and has_answer_lines(files.get(x["qp"]), x["ownRegions"]):
            row["ln"] = 1        # the crop has its own answer lines; the app's PDF adds lines to the rest
        if x["skills"]:
            row["s"] = x["skills"]
        if x["stem"] or x.get("insert"):
            row["st"] = key(x["stem"] + x.get("insert", []))     # the insert's figure, after the lead-in text
        if x["scheme"]:
            row["ms"] = key(x["scheme"])
        if x["answer"]:
            row["a"] = x["answer"]
        if x.get("audio"):
            row["au"] = x["audio"]        # a listening question's recording, uploaded under the prefix's audio/
        e = comment_keys(x["ref"], reports.get(x["qp"], {}))
        if e:
            row["e"] = e
        route["parts"].append(row)
    json.dump(out, open(out_path, "w"), separators=(",", ":"), ensure_ascii=False)
    for r, v in out.items():
        print(r, len(v["papers"]), "papers,", len(v["parts"]), "parts")


if __name__ == "__main__":
    main(*sys.argv[1:6])
