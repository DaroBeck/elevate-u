#!/usr/bin/env python3
"""Find and verify public pre-reform Pearson GCSE/GCE resources, without editing the site.

Cache external discovery/progress so an interrupted check can resume. Outputs verified-only
JSON for review and route mapping. No authenticated APIs or private credentials. No rehosting.
"""
import argparse, collections, concurrent.futures as futures, html, json, pathlib, re
import urllib.parse as urlparse
import urllib.request as request

BASE = "https://qualifications.pearson.com"
ROOT = pathlib.Path(__file__).resolve().parents[1]
SEED = BASE + "/en/qualifications/btec-nationals/applied-science-2016.coursematerials.html"
KINDS = {"question-paper": "Question paper", "mark-scheme": "Mark scheme",
         "examiner-report": "Examiner report", "specification": "Specification"}

def open_url(url, headers=None, first=None):
    with request.urlopen(request.Request(url, headers=headers or {}), timeout=25) as r:
        return r.read() if first is None else r.read(first), r.geturl()

def signature(link):
    return urlparse.unquote(link).split("#", 1)[0].split("?", 1)[0].lower().replace("https://www.", "https://")

def norm(value):
    return re.sub(r"[^a-z0-9]+", "", value.lower())

def slug(value):
    return re.sub(r"[^a-z0-9]+", "-", value.lower().replace("&", " and ")).strip("-")

def facets(hit, key):
    return [tag.split("/")[-1] for tag in hit.get("category", []) if "Pearson-UK:" + key + "/" in tag]

def existing_urls():
    seen = set()
    for f in ROOT.joinpath("src").rglob("*"):
        if f.suffix not in (".json", ".ts", ".tsx") or not f.is_file() or f.stat().st_size > 40_000_000:
            continue
        for url in re.findall(r'https?://[^\s"\'<>\\]+', f.read_text(errors="ignore"), re.I):
            seen.add(signature(url))
    compact = ROOT / "src/lib/paperArchives/addons/pearson-legacy-subjects.json"
    if compact.exists():
        data = json.loads(compact.read_text())
        for row in data["rows"]:
            for item in row:
                if isinstance(item, str) and re.match(r"^\d+\|", item):
                    prefix, tail = item.split("|", 1)
                    seen.add(signature(BASE + "/content/dam/pdf/" + data["prefixes"][int(prefix)] + tail))
    return seen

def directory_alias(link):
    """Ignore alternate space/hyphen spellings of official folders, never filenames."""
    url = signature(link)
    if not url.startswith(BASE+"/content/dam/pdf/"):
        return None
    parts = url.split("/")
    return "/".join(norm(part) for part in parts[:-1])+"/"+parts[-1]

def historical_routes():
    routes = {}
    for f in ROOT.joinpath("src/lib/paperArchives/addons").glob("legacy-publisher-1220-*.json"):
        for group in json.loads(f.read_text()):
            if not group["id"].startswith("legacy-pearson"):
                continue
            for record in group["records"]:
                for doc in record.get("resources", []):
                    m = re.search(r"/pdf/([^/]+)/([^/]+)/(\d{4})/", urlparse.unquote(doc["href"]), re.I)
                    if m:
                        routes[(norm(m[1]), norm(m[2]), m[3])] = (group["id"], record)
    extra = ROOT / "src/lib/paperArchives/addons/pearson-legacy-route-specs-dec24.json"
    if extra.exists():
        for group, records in json.loads(extra.read_text()).items():
            for record in records:
                m = re.search(r"/pdf/([^/]+)/([^/]+)/(\d{4})/", urlparse.unquote(record["source"]), re.I)
                if m:
                    key = (norm(m[1]), norm(m[2]),m[3])
                    routes[key] = (group, record)
        if ("gcse","mathematicsa","2010") in routes:
            routes[("gcse","mathematics","2010")] = routes[("gcse","mathematicsa","2010")]
    early = ROOT / "src/lib/paperArchives/addons/pearson-early-igcse-2003-dec24.json"
    if early.exists():
        for group in json.loads(early.read_text()):
            for record in group["records"]:
                m = re.search(r"/pdf/([^/]+)/([^/]+)/(\d{4})/", urlparse.unquote(record["source"]), re.I)
                if m:
                    routes[(norm(m[1]),norm(m[2]),m[3])] = (group["id"],record)
    return routes

def public_index(cache, groups=None, cache_name="public-index.json"):
    path = cache / cache_name
    if groups is None:
        groups = [("Question-paper", "Question-papers"), ("Mark-scheme", "Examiner-report"), ("Specification",)]
    if path.exists():
        return json.loads(path.read_text())
    seed, actual = open_url(SEED)
    if urlparse.urlparse(actual).hostname != "qualifications.pearson.com":
        raise RuntimeError("Unexpected issuer page redirect")
    seed = seed.decode(errors="ignore")
    app, key, index = [html.unescape(re.search(r'value="([^"]+)" class="algolia'+x, seed)[1])
                       for x in ("AppId", "APIKey", "IndexName")]
    headers = {"X-Algolia-Application-Id":app, "X-Algolia-API-Key":key,
               "Origin":BASE, "Referer":BASE+"/"}
    category = lambda value: "category:" + json.dumps("Pearson-UK:" + value)
    rows = []
    for family in ["GCSE", "A-level", "International-GCSE", "International-Advanced-Level"]:
        for kinds in groups:
            filter_ = " AND ".join(['type:"dam:Asset"', category("Qualification-Family/"+family),
                "("+ " OR ".join(category("Accreditation-From-date/"+str(year)) for year in range(2000,2015))+")",
                "("+ " OR ".join(category("Document-Type/"+kind) for kind in kinds)+")"])
            for page in range(30):
                url = f"https://{app}-dsn.algolia.net/1/indexes/{index}?" + urlparse.urlencode({
                    "query":"", "filters":filter_, "page":page, "hitsPerPage":500,
                    "attributesToHighlight":"", "attributesToRetrieve":"url,title,category,description,gating,datecreated"})
                result, _ = open_url(url, headers)
                result = json.loads(result)
                rows.extend(result["hits"])
                if page+1 >= result["nbPages"]:
                    break
            else:
                print("Index search truncated:", family, kinds)
    path.write_text(json.dumps(rows, ensure_ascii=False))
    return rows

def candidates(rows):
    seen, routes, found = existing_urls(), historical_routes(), collections.defaultdict(list)
    aliases = {directory_alias(link) for link in seen}
    known_index = collections.defaultdict(set)
    for hit in rows:
        known_index[urlparse.unquote(hit.get("url","")).lower()].update(v.upper() for v in facets(hit,"Specification-Code"))
    source_tags = collections.defaultdict(set)
    for group, record in routes.values():
        if group not in ("legacy-pearson-ial-2013","legacy-pearson-igcse-specifications"):continue
        for resource in record.get("resources",[]):
            source_tags[(group,record["title"])].update(known_index.get(urlparse.urlparse(urlparse.unquote(resource["href"])).path.lower(),set()))
    for hit in rows:
        url = urlparse.unquote(hit.get("url",""))
        m = re.search(r"^/content/dam/pdf/([^/]+)/([^/]+)/(\d{4})/",url,re.I)
        if not m or hit.get("gating") is not False or not url.lower().endswith(".pdf"):
            continue
        route = routes.get((norm(m[1]),norm(m[2]),m[3]))
        if not route:
            continue
        group, record = route
        kind = next((KINDS[k.lower()] for k in facets(hit,"Document-Type") if k.lower() in KINDS), None)
        title, desc = hit.get("title","").strip(), hit.get("description","").strip()
        if not kind or re.search(r"\b(welsh|translation|shadow|secure|confidential|draft|erratum|errata|amendment)\b", title+" "+desc+" "+url,re.I):
            continue
        dates = facets(hit,"Exam-Series")
        secure = [tag.lower() for tag in hit.get("category",[]) if "secure-content" in tag.lower()]
        if any(tag != "pearson-uk:secure-content/silver" for tag in secure):
            continue
        if secure and len(dates) != 1:
            continue
        if kind != "Specification" and (len(dates)!=1 or not re.fullmatch(r"[A-Za-z]+-20(?:0\d|1\d|20)",dates[0])):
            continue
        if kind == "Specification" and re.search(r"guide|notice|mapping|summary|amendment|update",title,re.I):
            continue
        if kind == "Question paper" and re.search(r"\b(?:insert|source booklet|answer booklet|resource booklet|transcript|audio script|formula sheet|data booklet|recording|instructions to invigilators)\b", title+" "+desc+" "+url,re.I):
            kind="Paper insert or companion"
        codes = set(re.findall(r"\b[0-9XY][A-Z]{1,3}\d{1,2}\b",record.get("code","").upper()))
        explicit = {
            ("legacy-pearson-gce-2008","Mathematics (modular)"):{"9371"},
            ("legacy-pearson-gce-2008","Design and Technology Product Design"):{"9PD01","9RM01","9GR01"},
            ("legacy-pearson-gce-2008","Global Development"):{"9GL01","8GL01"},
            ("legacy-pearson-gce-2008","Business Studies and Economics"):{"9BS01","9EB01"},
            ("legacy-pearson-gcse-specifications","Mathematics A"):{"GCSE10-MATHSA"},
            ("legacy-pearson-ial-2013","Mathematics (modular)"):{"IAL-MATHS"},
            ("legacy-pearson-ial-2013","Accounting"):{"IAL-ACCOUNTING"},
            ("legacy-pearson-ial-2013","Law"):{"IAL-LAW"},
            ("legacy-pearson-igcse-specifications","Human Biology"):{"IGCSE-HUM-BIO"},
            ("legacy-pearson-igcse-specifications","Mathematics A"):{"IGCSE-MATHSA"},
            ("legacy-pearson-igcse-specifications","Accounting"):{"IGCSE-ACCOUNTING"},
        }.get((group,record["title"]))
        if group == "legacy-pearson-igcse-2003":
            explicit=set(record["code"].split(" / "))
            if len(dates)!=1 or not re.fullmatch(r"[A-Za-z]+-20(?:0\d|1[0-2])",dates[0]):
                continue
            if kind=="Question paper" and re.search(r"intro(?:duction)?[_ -]frame|source[_ -]booklet|insert|answer[_ -]booklet|resource[_ -]booklet",url+" "+title,re.I):
                kind="Paper companion"
        recovered=source_tags.get((group,record["title"]))
        if recovered:explicit=(explicit or set()) | recovered
        if explicit:codes=explicit
        tags = {v.upper() for v in facets(hit,"Specification-Code")}
        if (explicit and not explicit.intersection(tags)) or (not explicit and codes and tags and not codes.intersection(tags)):
            continue
        href = BASE + urlparse.quote(url,safe="/%._()-")
        if signature(href) in seen or directory_alias(href) in aliases:
            continue
        label = "Pearson Edexcel · " + kind
        if dates:
            label += " · "+dates[0].replace("-"," ")
        if tags:
            label += " · "+" / ".join(sorted(tags & codes or tags))
        if kind not in ("Paper companion","Paper insert or companion"):
            if title.lower() not in label.lower():
                label += " · "+title
            if desc and len(desc)<100 and desc.lower() not in label.lower():
                label += " · "+desc
        route_title = record["title"]
        if route_title == "Mathematics (modular)" and kind != "Specification":
            if group == "legacy-pearson-gce-2008":
                unit_codes = set(re.findall(r"(?<!\d)6[6-7]\d\d(?!\d)",title+" "+url))
                # Exact 18 units from verified 2008 GCE specification code table.
                names={"6663":"C1","6664":"C2","6665":"C3","6666":"C4","6667":"FP1","6668":"FP2","6669":"FP3",
                    "6677":"M1","6678":"M2","6679":"M3","6680":"M4","6681":"M5","6683":"S1","6684":"S2",
                    "6691":"S3","6686":"S4","6689":"D1","6690":"D2"}
                old_names={"6671":"P1","6672":"P2","6673":"P3","6674":"P4 / earlier FP1","6675":"P5 / earlier FP2",
                    "6676":"P6 / earlier FP3","6682":"M6","6685":"earlier S3","6687":"S5","6688":"S6"}
                if len(unit_codes)!=1:continue
                code=next(iter(unit_codes))
                if not code in names and not code in old_names:continue
                if int(dates[0].split("-")[-1])<2009 or code in old_names:
                    group="legacy-pearson-gce-maths-earlier"
                    route_title="Mathematics – earlier modular units"
                unit_label=(names.get(code) or old_names[code])+" ("+code+")"
            else:
                unit_codes = set(re.findall(r"(?<![A-Z0-9])W[A-Z]{2}\d{2}(?![A-Z0-9])",(title+" "+url).upper()))
                if len(unit_codes)!=1:continue
                unit_label=next(iter(unit_codes))
            label = "Pearson Edexcel · "+kind+" · "+dates[0].replace("-"," ")+" · Unit "+unit_label
        key = group+"/"+slug(route_title)
        found[key].append({"route":key,"label":label[:220],"href":href})
        seen.add(signature(href))
    for items in found.values():
        items.sort(key=lambda v:(0 if "Question paper" in v["label"] else 1 if "Mark scheme" in v["label"] else 2 if "Specification" in v["label"] else 3,v["href"]))
    return [items[i] for i in range(max(map(len,found.values()),default=0)) for items in found.values() if i<len(items)]

def verify(item):
    try:
        data, actual = open_url(item["href"],{"Range":"bytes=0-15","User-Agent":"Mozilla/5.0"},16)
        url = urlparse.urlparse(actual)
        if url.hostname != "qualifications.pearson.com" or not urlparse.unquote(url.path).lower().startswith("/content/dam/pdf/") or not data.startswith(b"%PDF-"):
            raise ValueError("Not the public publisher PDF")
        return {**item,"verified":True}
    except Exception as e:
        return {**item,"verified":False,"error":str(e)}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache-dir", type=pathlib.Path, required=True)
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--workers", type=int, default=12)
    args = parser.parse_args()
    cache = args.cache_dir
    cache.mkdir(parents=True,exist_ok=True)
    rows = public_index(cache)
    items = candidates(rows)
    progress = cache/"checked.jsonl"
    done = {}
    if progress.exists():
        for line in progress.read_text().splitlines():
            try:
                row = json.loads(line)
                done[row["href"]] = row
            except ValueError:
                pass
    remaining = [x for x in items if x["href"] not in done]
    if args.limit:
        remaining = remaining[:args.limit]
    print(len(items),"new candidates;",len(remaining),"to check",flush=True)
    with futures.ThreadPoolExecutor(max_workers=max(1,min(args.workers,18))) as pool:
        for result in futures.as_completed([pool.submit(verify,x) for x in remaining]):
            row = result.result()
            done[row["href"]] = row
            with progress.open("a") as f:
                f.write(json.dumps(row,ensure_ascii=False)+"\n")
    present = {x["href"] for x in items}
    grouped = collections.defaultdict(list)
    seen_documents = set()
    for row in sorted(done.values(),key=lambda item:item["href"]):
        document = (row["route"],urlparse.unquote(row["href"]).rsplit("/",1)[-1].lower())
        if row["verified"] and row["href"] in present and document not in seen_documents:
            grouped[row["route"]].append({k:row[k] for k in ["label","href"]})
            seen_documents.add(document)
    output = cache/"verified-review.json"
    output.write_text(json.dumps(grouped,ensure_ascii=False,indent=2)+"\n")
    print(sum(map(len,grouped.values())),"verified links on",len(grouped),"routes at",output)

if __name__ == "__main__":
    main()
