"""Turn official board manifests into compact, reviewable repo data.

Usage: python scripts/materialize-gcse-paper-manifests.py routes.json name=manifest.json …
A route must already exist in ElevateU. Each output archive is deduplicated by
document URL and visible paper identity. No content is downloaded here.
"""
import json
from collections import Counter
from pathlib import Path
import sys
from urllib.parse import urlsplit

ALLOWED = {"aqa.org.uk", "ocr.org.uk", "qualifications.pearson.com", "wjec.co.uk", "eduqas.co.uk", "healthandcarelearning.wales", "cbac.co.uk"}

def allowed(value):
    if not isinstance(value,str): return False
    u = urlsplit(value)
    return u.scheme == "https" and any(u.hostname == x or (u.hostname or "").endswith("." + x) for x in ALLOWED) and "/secure/" not in u.path.lower()

def identity(p):
    return tuple(p.get(key) or "" for key in ("year","session","group","title","code","variant","modified"))

def manifest(filename, routes):
    raw=json.loads(Path(filename).read_text())
    out={}
    dropped=Counter()
    for route, item in sorted(raw.items()):
        if route not in routes or route=="gcse/biology/aqa":
            dropped["not a new site route"]+=1
            continue
        seen=set()
        ids=set()
        keep=[]
        for row in item["papers"]:
            url=row.get("questionPaper")
            if not allowed(url) and not allowed(row.get("markScheme")) and not allowed(row.get("examinerReport")):
                dropped["no official public document"]+=1
                continue
            if url and url in seen:
                dropped["duplicate question document"]+=1
                continue
            key=identity(row)
            if key in ids:
                # Keep distinct options distinguishable even when the board
                # reused its short display label. The file's official path is
                # used only as a collision key; it is not promoted to a title.
                from hashlib import sha256
                suffix=sha256((url or row.get("markScheme") or row.get("examinerReport")).encode()).hexdigest()[:8]
                key=identity(row)+(suffix,)
                if key in ids:
                    dropped["duplicate paper identity"]+=1
                    continue
                row["id"]=suffix
            ids.add(key)
            if url:seen.add(url)
            for prop in ("questionPaper","markScheme","examinerReport"):
                if prop in row and not allowed(row[prop]):del row[prop]
            if "extras" in row:row["extras"]=[x for x in row["extras"] if allowed(x["url"])]
            if not row.get("title"):row["title"]=row["group"]
            keep.append(row)
        if not keep:continue
        out[route]={"papers":keep}
        for prop in ("source","legacySource"):
            if item.get(prop) and allowed(item[prop]["url"]):
                out[route][prop]=item[prop]
    return out,dropped

def main():
    routes=set(json.loads(Path(sys.argv[1]).read_text()))
    dest=Path("src/lib/paperArchives/gcse")
    dest.mkdir(parents=True,exist_ok=True)
    for arg in sys.argv[2:]:
        board, filename=arg.split("=",1)
        data,dropped=manifest(filename,routes)
        # One paper per line keeps changes inspectable without excessive size.
        pieces=[]
        for route, item in data.items():
            info={k:v for k,v in item.items() if k!="papers"}
            header=json.dumps(info,ensure_ascii=False,separators=(",",":"))
            prefix=header[:-1]+(',' if info else '')+'"papers":[\n'
            rows=",\n".join(json.dumps(x,ensure_ascii=False,separators=(",",":")) for x in item["papers"])
            pieces.append(json.dumps(route)+":"+prefix+rows+"\n]}")
        (dest/f"{board}.json").write_text("{\n"+",\n".join(pieces)+"\n}\n")
        print(board,len(data),sum(len(x["papers"]) for x in data.values()),dict(dropped))

if __name__=="__main__":main()
