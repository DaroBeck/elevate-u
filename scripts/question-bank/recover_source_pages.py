"""Recover verified source pages for old AQA banks without changing crops.

Only exact publisher URLs already in the index are fetched. Match the question
label, printed marks and the original extracted prompt (not a fuzzy match).
A mark scheme page needs its own exact label. Unmatched rows stay unknown.
Output is a compact sidecar keyed by route and exact paper URLs; revalidate
question ref, marks and prompt against the current bank on read.
"""
import argparse
import concurrent.futures
import json
import os
import re
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

import aqa_split
import ocr_split
from build_aqa import clean, scheme_of, BANKS
from build_ocr_biology import title_for

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "src/lib/questionBankData"

def official(url):
    return urllib.parse.urlparse(url).hostname in {"www.aqa.org.uk", "filestore.aqa.org.uk"} and url.startswith("https://")

def fetch(url, path):
    if not official(url):
        return False
    try:
        with urllib.request.urlopen(url, timeout=18) as response:
            if not official(response.geturl()):
                return False
            data = response.read(24 * 1024 * 1024 + 1)
        if len(data) > 24 * 1024 * 1024 or not data.startswith(b"%PDF"):
            return False
        path.write_bytes(data)
        return True
    except Exception:
        return False

def pages_for(task):
    route, paper, parts, subject = task
    data = {"qp": paper["qp"], "ms": paper["ms"], "rows": []}
    with tempfile.TemporaryDirectory() as tmp:
        qp = Path(tmp) / "qp.pdf"
        ms = Path(tmp) / "ms.pdf"
        if not fetch(paper["qp"], qp):
            return route, data
        try:
            doc, split, _ = aqa_split.split_paper(str(qp))
            try:
                rows = {}
                for x in split:
                    own = ocr_split.regions(doc, x["start"], x["end"])
                    prompt = re.sub(r"^box\s+", "", aqa_split.MARKS.sub("", title_for(clean(ocr_split.part_text(doc, own))))).strip()
                    k = (x["ref"], x["marks"], prompt)
                    rows.setdefault(k, []).append(x)
                scheme = {}
                if fetch(paper["ms"], ms):
                    try:
                        md, scheme = scheme_of(BANKS[subject], str(ms), any("." in x["ref"] for x in split))
                        md.close()
                    except Exception:
                        pass
                for p in parts:
                    found = rows.get((p["ref"], p["m"], p["t"]), [])
                    if len(found) != 1:
                        continue
                    x = found[0]
                    page = x["start"][0] + 1
                    context = min([page] + [a[0] + 1 for a, _ in x["stems"]])
                    # The exact original label is mandatory: no parent fallback.
                    scheme_page = scheme[p["ref"]][0][0] + 1 if scheme.get(p["ref"]) else 0
                    data["rows"].append([p["ref"], p["m"], p["t"], page, context, scheme_page])
            finally:
                doc.close()
        except Exception as exc:
            print(paper["code"],paper["sitting"],str(exc), flush=True)
    return route, data

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--subjects", nargs="+", default=["biology", "a-level-biology"])
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--max-papers", type=int, default=0)
    args = parser.parse_args()
    tasks=[]
    for subject in args.subjects:
        filename = "aqa-a-level-biology.json" if subject == "a-level-biology" else f"aqa-gcse-{subject}.json"
        for route, data in json.loads((DATA / filename).read_text()).items():
            for i, p in enumerate(data["papers"]):
                if official(p["qp"]):
                    tasks.append((route, p, [x for x in data["parts"] if x["p"]==i], subject))
    if args.max_papers:
        tasks = tasks[:args.max_papers]
    target = DATA / "verified-crop-pages.json"
    out = json.loads(target.read_text()) if target.exists() else {}
    def save():
        tmp = target.with_suffix(".tmp")
        tmp.write_text(json.dumps(out,ensure_ascii=False,separators=(",",":"))+"\n")
        os.replace(tmp,target)
    with concurrent.futures.ThreadPoolExecutor(max_workers=min(args.workers,6)) as pool:
        for future in concurrent.futures.as_completed([pool.submit(pages_for,t) for t in tasks]):
            route, data = future.result()
            if not data["rows"]:
                continue
            entries = out.setdefault(route, [])
            entries[:] = [e for e in entries if (e["qp"],e["ms"]) != (data["qp"],data["ms"])]
            entries.append(data)
            entries.sort(key=lambda e:e["qp"])
            print(route,len(data["rows"]),sum(r[5]>0 for r in data["rows"]),flush=True)
            save()

if __name__ == "__main__":
    main()
