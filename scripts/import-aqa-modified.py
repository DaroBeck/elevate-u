"""Read public AQA assessment listings for accessibility versions of papers."""
import concurrent.futures as cf
from collections import defaultdict
import json,re,runpy,sys
from pathlib import Path
from urllib.parse import quote
from xml.etree import ElementTree

base=runpy.run_path(str(Path(__file__).with_name("import-aqa-papers.py")))
SUBJECTS=dict(base["SUBJECTS"],biology=["8461"])
AQA=base["AQA"]
months=base["MONTHS"]

def official_resources(url,max_year):
    q=base["resource_page"](url)
    code=str(q["specificationNumber"])
    paired=defaultdict(dict)
    for r in q["resources"]:
        if not isinstance(r,dict):continue
        t=r.get("title") or ""
        a=(r.get("file") or {}).get("asset") or {}
        f=a.get("originalFilename","").upper()
        if not re.search(r"modified|braille|large print|enlarged",t,re.I) or a.get("extension")!="pdf":continue
        component=re.match(r"^AQA[-_](\d{4})-?([A-Z0-9]+?)[-_](?:W-)?(QP|MS|SQP|SMS|INS\d*|SINS)\b",f)
        if not component or component[1]!=code:continue
        xtype=component[3]
        year=re.search(r"\b([A-Z]{3})(\d\d)\b",f)
        pub=r.get("publicationDate") or ""
        if year and year[1] in months:
            y=2000+int(year[2]); session=f"{months[year[1]]} {y}"; kind="past"
            if y>max_year:continue
        else:
            if xtype not in {"SQP","SMS","SINS"}:continue
            y=int(pub[:4]) if re.match(r"20\d\d-",pub) else 0
            session=f"Specimen (published {y})" if y else "Specimen"
            sample=re.search(r"sample set (\d+)",t,re.I)
            if sample:session+=f" · Set {sample[1]}"
            kind="specimen"
        meta=re.search(r"\(([^)]*(?:modified|braille|large print|enlarged)[^)]*)\)",t,re.I)
        if meta:
            fmt=meta[1].strip()
        else:
            mq=re.search(r"\bMQP(\d{2})(A[34])\b",f)
            fmt=f"Modified {mq[2]} {mq[1]}pt" if mq else "Braille" if re.search("braille",t,re.I) else "Modified format"
        sha=a.get("sha1hash","")
        if not re.fullmatch(r"[a-f0-9]{40}",sha):continue
        asset=f"{AQA}/files/{quote(r['_id'],safe='-._')}/{sha}.pdf"
        suffix=component[2]
        key=(session,suffix,fmt.lower())
        xtype={"SQP":"QP","SMS":"MS","SINS":"INS"}.get(xtype,xtype)
        paired[key].setdefault(xtype,(t,asset,y,kind,fmt))
    out=[]
    for (session,suffix,_),docs in paired.items():
        if "QP" not in docs:continue
        t,qp,y,kind,fmt=docs["QP"]
        group_match=re.search(r"\b(Paper|Component|Unit)\s*(\d+)",t,re.I)
        group=f"{group_match[1].title()} {group_match[2]}" if group_match else "Paper "+(suffix[0] if suffix[0].isdigit() else suffix)
        tier=re.search(r"\b(Foundation|Higher)\b",t,re.I)
        variant=tier[1].title() if tier else ({"F":"Foundation","H":"Higher"}.get(suffix[-1]) if len(suffix)>1 and suffix[-2].isdigit() else None)
        row={"year":y,"session":session,"kind":kind,"group":group,"title":f"{group}{' · '+variant if variant else ''}","code":f"{code}/{suffix}","questionPaper":qp,"modified":True,"modificationLabel":fmt}
        if variant:row["variant"]=variant
        if "MS" in docs:row["markScheme"]=docs["MS"][1]
        xs=[{"label":"Modified insert","url":doc[1]} for k,doc in docs.items() if k.startswith("INS")]
        if xs:row["extras"]=xs
        out.append(row)
    return out

def main():
    root=ElementTree.fromstring(base["download"](f"{AQA}/sitemap.xml",16_000_000))
    urls={}
    for n in root.findall(".//{*}loc"):
        s=n.text or ""
        m=re.fullmatch(r"https://www\.aqa\.org\.uk/subjects/[^/]+/gcse/[^/]+-(\d{4})",s)
        if m:urls[m[1]]=s+"/assessment-resources"
    jobs=[(f"gcse/{sub}/aqa",urls[c]) for sub,codes in SUBJECTS.items() for c in codes if c in urls]
    jobs.append(("level-2/further-maths/aqa",AQA+"/subjects/mathematics/aqa-certificate/mathematics-8365/assessment-resources"))
    def discover(job):
        key,url=job
        try:return key,url,official_resources(url,2025)
        except (OSError,ValueError,KeyError) as exc:
            print(key,exc,file=sys.stderr,flush=True)
            return key,url,[]
    result={}
    with cf.ThreadPoolExecutor(max_workers=8) as pool:
        for key,url,rows in pool.map(discover,jobs):
            if not rows:continue
            a=result.setdefault(key,{"source":{"label":"AQA assessment resources","url":url},"papers":[]})
            a["papers"].extend(rows)
            print(key,len(rows),file=sys.stderr,flush=True)
    Path(sys.argv[1]).write_text(json.dumps(result,ensure_ascii=False))
if __name__=="__main__":main()
