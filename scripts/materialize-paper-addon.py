"""Normalise an official supplemental archive without changing existing manifests."""
import json
from hashlib import sha256
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

OFFICIAL = ("ibo.org","collegeboard.org","aqa.org.uk","ocr.org.uk","pearson.com","wjec.co.uk","eduqas.co.uk","cbac.co.uk",
            "cambridgeinternational.org","oxfordaqa.com","oxfordaqa.org.uk","healthandcarelearning.wales","ccea.org.uk")
def allowed(url):
    if not isinstance(url,str):return False
    u=urlsplit(url)
    return u.scheme=="https" and not re.search(r"/(?:secure|school-support-hub|teach-cambridge)/",u.path,re.I) and any(u.hostname==h or (u.hostname or "").endswith("."+h) for h in OFFICIAL)

def build(infile, outfile):
    raw=json.loads(Path(infile).read_text())
    pieces=[]
    count=0
    for route, item in sorted(raw.items()):
        if not re.fullmatch(r"(gcse|igcse|o-level|level-2|level-3|as-level|a-level|ib|ap)/[a-z0-9-]+/[a-z0-9-]+",route):continue
        found=set()
        identities=set()
        keep=[]
        for p in item["papers"]:
            for k in ("questionPaper","markScheme","examinerReport"):
                if k in p and not allowed(p[k]):del p[k]
            if "extras" in p:
                p["extras"]=[r for r in p["extras"] if allowed(r["url"])]
            link=p.get("questionPaper") or p.get("markScheme") or p.get("examinerReport")
            if not link or link in found:continue
            found.add(link)
            if p.get("kind") not in ("past","specimen","sample","practice"):
                p.pop("kind",None)
            if not p.get("year") and not p.get("kind"):
                continue
            key=tuple(p.get(k) for k in ("year","session","group","title","code","variant","modified","modificationLabel","id"))
            if key in identities:
                p["id"]=sha256(link.encode()).hexdigest()[:12]
                key=key[:-1]+(p["id"],)
            identities.add(key)
            keep.append(p)
        info={k:item[k] for k in ("source","legacySource") if item.get(k) and allowed(item[k]["url"])}
        duplicates = [url for url in item.get("duplicateQuestionPaperUrls",[]) if allowed(url)]
        if duplicates:
            info["duplicateQuestionPaperUrls"]=duplicates
        if item.get("archiveNote"):
            info["archiveNote"]=item["archiveNote"]
        links=[r for r in item.get("collections",[]) if allowed(r.get("url"))]
        if links:info["collections"]=links
        if not keep and not links and not (info.get("source") and info.get("archiveNote")):continue
        header=json.dumps(info,ensure_ascii=False,separators=(",",":"))
        rows=",\n".join(json.dumps(p,ensure_ascii=False,separators=(",",":")) for p in keep)
        pieces.append(json.dumps(route)+":"+header[:-1]+("," if info else "")+'"papers":[\n'+rows+"\n]}")
        count+=len(keep)
    dest=Path(outfile)
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text("{\n"+",\n".join(pieces)+"\n}\n")
    print(len(pieces),"routes;",count,"records")
if __name__=="__main__":build(*sys.argv[1:3])
