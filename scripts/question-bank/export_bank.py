"""Write the indexed parts (after render_crops.py) as the app's question-bank data.

    python3 export_bank.py parts.json papers.json prefix out.json

Output, keyed by route: the papers, and for each part a compact record the
app expands in src/lib/questionBankIndexed.ts. Image entries are
[key, width, height]; the key is the file name under prefix in storage.
"""
import json
import sys

LABELS = {
    "H420/01": ("Paper 1", "Biological processes"), "H420/02": ("Paper 2", "Biological diversity"),
    "H420/03": ("Paper 3", "Unified biology"), "H020/01": ("AS Paper 1", "Breadth in biology"),
    "H020/02": ("AS Paper 2", "Depth in biology"),
}


def main(parts_path, papers_path, prefix, out_path):
    parts = json.load(open(parts_path))
    papers = json.load(open(papers_path))
    out = {}
    index = {}
    for p in papers:
        if not any(x["qp"] == p["qp"] for x in parts):
            continue
        route = out.setdefault(p["route"], {"prefix": prefix, "papers": [], "parts": []})
        label, title = LABELS[p["code"]]
        index[p["qp"]] = len(route["papers"])
        route["papers"].append({
            "code": p["code"], "sitting": p["session"], "year": p["year"], "label": label, "title": title,
            "qp": p["qp"], "ms": p["ms"], **({"er": p["er"]} if p.get("er") else {}),
        })
    key = lambda imgs: [[k.rsplit("/", 1)[-1].removesuffix(".webp"), w, h] for k, w, h in imgs]
    for x in parts:
        route = out[x["route"]]
        if not x["own"]:
            continue
        row = {
            "p": index[x["qp"]], "ref": x["ref"], "m": x["marks"], "f": x["format"], "d": x["difficulty"],
            "c": x["codes"], "t": x["prompt"],
            "q": key(x["own"]),
        }
        if x["skills"]:
            row["s"] = x["skills"]
        if x["stem"] or x.get("insert"):
            row["st"] = key(x["stem"] + x.get("insert", []))     # the insert's figure, after the lead-in text
        if x["scheme"]:
            row["ms"] = key(x["scheme"])
        if x["answer"]:
            row["a"] = x["answer"]
        route["parts"].append(row)
    json.dump(out, open(out_path, "w"), separators=(",", ":"), ensure_ascii=False)
    for r, v in out.items():
        print(r, len(v["papers"]), "papers,", len(v["parts"]), "parts")


if __name__ == "__main__":
    main(*sys.argv[1:5])
