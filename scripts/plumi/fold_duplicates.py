"""Fold Plumi papers that repeat a paper the catalogue already lists.

The matcher compares codes as written, so 9BN0/1 and 9BN0/01 looked like two
papers. This points each such Plumi entry at the listed paper's question
paper, so mergePaperArchives fills only that paper's missing mark scheme,
report and inserts instead of listing the paper twice.

Usage: python scripts/plumi/fold_duplicates.py catalogue.json addon.json
(catalogue.json: the merged catalogue as scripts/plumi/dump_catalogue.ts writes it,
with the {route: {papers: [...]}} or {route: [...]} shape.)
"""
import collections, json, re, sys

def ncode(c):
    parts = re.split(r"[/_-]", (c or "").upper().replace(" ", ""))
    return "/".join([parts[0]] + [p.lstrip("0") or "0" for p in parts[1:]]) if c else None

def tier(p):
    t = " ".join(str(p.get(k) or "") for k in ("title", "variant", "code")).lower()
    return "f" if re.search(r"\bfoundation\b|\d[f]\b", t) else "h" if re.search(r"\bhigher\b|\d[h]\b", t) else ""

def key(p):
    v = p.get("variant") if p.get("variant") not in ("Higher", "Foundation") else None
    return p.get("session"), ncode(p.get("code")), tier(p), v

plumi = lambda u: "tryplumi.app" in (u or "")
cat = json.load(open(sys.argv[1])); addon_path = sys.argv[2]; addon = json.load(open(addon_path))
folded = 0
for route, entry in addon.items():
    listed = cat.get(route, {}); listed = listed.get("papers", []) if isinstance(listed, dict) else listed
    base = collections.defaultdict(list)
    for p in listed:
        qp = p.get("questionPaper") or p.get("qp")
        if qp and not plumi(qp) and not p.get("modified") and p.get("code") and p.get("kind", "past") == "past":
            base[key({**p, "questionPaper": qp})].append(qp)
    for p in entry["papers"]:
        if not plumi(p.get("questionPaper")) or p.get("kind", "past") != "past" or not p.get("code"): continue
        hits = base.get(key(p), [])
        if len(hits) == 1:
            p["questionPaper"] = hits[0]; folded += 1
json.dump(addon, open(addon_path, "w"), indent=1, ensure_ascii=False); open(addon_path, "a").write("\n")
print(f"Folded {folded} repeated papers into the papers already listed.")
