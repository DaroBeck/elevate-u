"""Remove Plumi files that carry another revision site's branding.

Some Plumi files are copies from Physics & Maths Tutor ("PMT" on each page)
or PapaCambridge rather than the board's own PDF. ElevateU hosts clean board
copies only, so this drops those files from the addon: a paper whose question
paper is branded is removed whole, otherwise only the branded mark scheme,
report or insert goes. The removed papers are printed so they can be listed
as missing.

Usage: python scripts/plumi/drop_watermarked.py addon.json watermarked.json removed.json
(watermarked.json: {url: [brand, ...]} from scanning each file's text.)
"""
import json, sys
addon_path, marked_path, out_path = sys.argv[1:4]
addon = json.load(open(addon_path)); marked = json.load(open(marked_path))
# A branded question paper that already merges into a clean board copy is never shown.
aliased = json.load(open("src/lib/paperArchives/same-file-aliases.json"))
removed, dropped_files = [], 0
for route, entry in addon.items():
    keep = []
    for p in entry["papers"]:
        if p.get("questionPaper") in marked and p["questionPaper"] not in aliased:
            removed.append({"route": route, **{k: p.get(k) for k in ("session", "title", "code", "year")},
                            "files": [p.get(k) for k in ("questionPaper", "markScheme", "examinerReport") if p.get(k)],
                            "brand": marked[p["questionPaper"]]})
            continue
        for k in ("markScheme", "examinerReport"):
            if p.get(k) in marked: p.pop(k); dropped_files += 1
        if p.get("extras"):
            p["extras"] = [e for e in p["extras"] if e["url"] not in marked]
            if not p["extras"]: p.pop("extras")
        if p.get("questionPaper") or p.get("markScheme") or p.get("examinerReport"): keep.append(p)
    entry["papers"] = keep
addon = {r: e for r, e in addon.items() if e["papers"]}
json.dump(addon, open(addon_path, "w"), indent=1, ensure_ascii=False); open(addon_path, "a").write("\n")
json.dump(removed, open(out_path, "w"), indent=1)
print(f"Removed {len(removed)} papers with a branded question paper and {dropped_files} other branded files.")
