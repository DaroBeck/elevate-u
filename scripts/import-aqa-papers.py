"""Build an AQA archive manifest from official assessment resource pages.

No PDFs or private Drive records are stored. Run from the repository root.
The site catalog supplies the target slugs; AQA's sitemap supplies source URLs.
"""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
from pathlib import Path
import re
import sys
from urllib.parse import quote
from urllib.request import urlopen
from xml.etree import ElementTree

AQA = "https://www.aqa.org.uk"
# Multiple options on one route intentionally remain separate, with their
# specification code shown on each card.
SUBJECTS = {
    "art-and-design": ["8201", "8202", "8203", "8204", "8205", "8206"],
    "bengali": ["8638"], "business": ["8132"], "chemistry": ["8462"],
    "chinese": ["8673"], "citizenship-studies": ["8100"],
    "combined-science": ["8464", "8465"], "computer-science": ["8525"],
    "dance": ["8236"], "design-and-technology": ["8552"], "drama": ["8261"],
    "economics": ["8136"], "engineering": ["8852"], "english-language": ["8700"],
    "english-literature": ["8702"], "food-preparation-and-nutrition": ["8585"],
    "french": ["8652", "8658"], "geography": ["8035"], "german": ["8662", "8668"],
    "hebrew-modern": ["8678"], "history": ["8145"], "italian": ["8633"],
    "mathematics": ["8300"], "media-studies": ["8572"], "music": ["8271"],
    "panjabi": ["8683"], "physical-education": ["8582"], "physics": ["8463"],
    "polish": ["8688"], "psychology": ["8182"], "religious-studies": ["8061", "8062", "8063"],
    "sociology": ["8192"], "spanish": ["8692", "8698"], "statistics": ["8382"], "urdu": ["8648"],
}
LEGACY = {"8658", "8668", "8698", "8520"}
# Combined Science is represented as one subject by the existing routing.
SPEC_VARIANT = {"8464": "Trilogy", "8465": "Synergy"}
MONTHS = {"JAN": "January", "MAR": "March", "MAY": "May", "JUN": "June", "NOV": "November", "DEC": "December"}
DECODER = json.JSONDecoder()
FILE = re.compile(r"^AQA[-_](?P<component>[A-Z0-9_]+?)[-_](?P<kind>QP|MS|WRE|ER|INS[0-9]*|INSERT|SQP|SMS|SINS|SSF|SF|ST)(?:[-_](?P<series>[A-Z]{3}\d\d))?(?P<suffix>.*)\.(?:PDF|MP3|ZIP)$")


def download(url, limit=8_000_000):
    with urlopen(url, timeout=25) as response:
        return response.read(limit)


def resource_page(url):
    markup = download(url).decode()
    for item in re.findall(r"<script[^>]*>self\.__next_f\.push\((\[1,.*?)\)</script>", markup):
        try:
            chunk = json.loads(item)[1]
        except (ValueError, IndexError):
            continue
        if '"qualification":' not in chunk:
            continue
        for row in chunk.splitlines():
            if not re.match(r"^[\da-f]+:\[", row) or '"resources":' not in row:
                continue
            try:
                obj = DECODER.raw_decode(row.split(":", 1)[1])[0][3]["qualification"]
                if isinstance(obj.get("resources"), list):
                    return obj
            except (ValueError, KeyError, TypeError, IndexError):
                continue
    raise ValueError("assessment catalogue not found")


def component_and_kind(filename):
    # W-MS denotes a written paper mark scheme, not a different component.
    normalized = filename.upper()
    normalized = re.sub(r"^AQA-(\d{4})-([A-Z0-9]+)-(QP|MS|WRE|ER|INS[0-9]*|S[QMS][A-Z]*)\b", r"AQA-\1\2-\3", normalized)
    normalized = re.sub(r"-W-MS(?=-|\.)", "-MS", normalized)
    normalized = re.sub(r"-(INS[0-9]*)-OS-", r"-\1-", normalized)
    return FILE.match(normalized)


def parse(url, max_year):
    q = resource_page(url)
    code = str(q["specificationNumber"])
    if not re.fullmatch(r"\d{4}", code):
        raise ValueError(f"unknown qualification code {code}")
    grouped = defaultdict(dict)
    for r in q["resources"]:
        if not isinstance(r, dict):
            continue
        asset = (r.get("file") or {}).get("asset") or {}
        name = asset.get("originalFilename", "")
        title = r.get("title") or ""
        match = component_and_kind(name)
        if not match or (not match["component"].startswith(code) and not (code == "8525" and match["component"].startswith("8520"))):
            continue
        if re.search(r"modified|shadow|large print|braille|example\s+student", title, re.I):
            continue
        component, kind, series, suffix = [match[k] for k in ("component", "kind", "series", "suffix")]
        if series and series[:3] in MONTHS:
            year = 2000 + int(series[-2:])
            if not (2013 <= year <= max_year) or suffix not in {"", "-CR"}:
                continue
            session = f"{MONTHS[series[:3]]} {year}"
        else:
            sample = re.search(r"Sample set (\d+)(?: \(first exam (20\d\d)\))?", title, re.I)
            if not sample or kind not in {"SQP", "SMS", "SINS", "SSF"}:
                continue
            exam = sample[2]
            pub = r.get("publicationDate", "")
            if not re.match(r"20\d\d-", pub):
                continue
            year = int(pub[:4])
            session = f"Specimen set {sample[1]} ({'first exam ' + exam if exam else 'published ' + str(year)})"
            series = "S" + sample[1] + ("-" + exam if exam else "")
            kind = {"SQP": "QP", "SMS": "MS", "SINS": "INS", "SSF": "SF"}[kind]
        if len(component) <= len(code) and kind not in {"WRE", "ER", "INS"}:
            continue
        hash_ = asset.get("sha1hash", "")
        if not re.fullmatch(r"[0-9a-f]{40}", hash_):
            continue
        mime = asset.get("mimeType", "")
        ext = asset.get("extension", "")
        if not ((mime == "application/pdf" and ext == "pdf") or (kind == "SF" and ext == "mp3")):
            continue
        source = f"{AQA}/files/{quote(r['_id'], safe='._-')}/{hash_}.{ext}"
        grouped[(series, component)].setdefault(kind, (title, source, year, session))
    out = []
    for (series, component), docs in grouped.items():
        if "QP" not in docs:
            continue
        question_title, question_url, year, session = docs["QP"]
        spec = component[:4]
        # Board resource titles provide the full option text; filenames match exact components.
        title = re.sub(r"^(?:GCSE.*?)?Question paper\s*(?:\((?:Foundation|Higher)\))?\s*:\s*", "", question_title, flags=re.I)
        title = re.sub(r"\s*[-–:]\s*(?:(?:January|March|May|June|November|December)\s*20\d\d\b|Sample set \d+).*", "", title, flags=re.I).strip()
        if not title or len(title) > 110:
            title = f"Paper {component[len(code):]}"
        match = re.search(r"\b(Paper|Component|Unit)\s*(\d+)", title, re.I)
        group = f"{match[1].capitalize()} {match[2]}" if match else title
        tier = re.search(r"\b(Foundation|Higher)\b", question_title, re.I)
        variant = tier[1].capitalize() if tier else ""
        suffix = component[len(code):]
        if not variant and len(suffix) == 2 and suffix[0].isdigit() and suffix[-1] in "FH":
            variant = {"F": "Foundation", "H": "Higher"}[suffix[-1]]
        qualifier = SPEC_VARIANT.get(code)
        if code in {"8201", "8202", "8203", "8204", "8205", "8206"}:
            qualifier = q["name"].removeprefix("GCSE Art and Design").strip(": –-") or code
        shown = " · ".join(x for x in (title, qualifier, variant if variant and variant.lower() not in title.lower() else "") if x)
        row = {
            "year": year, "session": session, "title": shown,
            "group": group, "code": f"{spec}/{suffix}", "questionPaper": question_url,
        }
        if variant: row["variant"] = variant
        if spec in LEGACY: row["legacy"] = True
        joint = {}
        if code == "8525" and suffix in {"1A", "1B", "1C"}:
            joint = grouped.get((series, "85251"), {})
        if scheme := docs.get("MS") or joint.get("MS"):
            row["markScheme"] = scheme[1]
        common = grouped.get((series, spec), {})
        for report in ('WRE', 'ER'):
            if linked := docs.get(report) or joint.get(report) or common.get(report):
                row["examinerReport"] = linked[1]
                break
        extras = []
        for k, (label, link, _year, _session) in docs.items():
            if k.startswith("INS") or k in {"SF", "ST"}:
                extras.append({"label": "Listening audio" if k == "SF" else "Transcript" if k == "ST" else "Insert" if k == "INS" else f"Insert {k[3:]}", "url": link})
        if extras: row["extras"] = extras
        out.append(row)
    return sorted(out, key=lambda r: (-r["year"], r["session"], r["group"], r["code"]))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-year", type=int, default=date.today().year - 1)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--only", nargs="*")
    args = parser.parse_args()
    urls = {}
    tree = ElementTree.fromstring(download(f"{AQA}/sitemap.xml", 16_000_000))
    for node in tree.findall(".//{*}loc"):
        val = node.text or ""
        match = re.fullmatch(r"https://www\.aqa\.org\.uk/subjects/[^/]+/gcse/[^/]+-(\d{4})", val)
        if match:
            urls[match[1]] = val + "/assessment-resources"
    for key, path in {"8658": "french", "8668": "german", "8698": "spanish"}.items():
        urls.setdefault(key, f"{AQA}/subjects/{path}/gcse/{path}-{key}/assessment-resources")
    choices = {k: codes for k, codes in SUBJECTS.items() if not args.only or k in args.only}
    wanted = set(code for codes in choices.values() for code in codes if code in urls)
    def load(code):
        try: return code, parse(urls[code], args.max_year)
        except (OSError, ValueError, KeyError) as exc:
            print(f"{code}: {exc}", file=sys.stderr)
            return code, []
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = dict(pool.map(load, sorted(wanted)))
    archive = {}
    for slug, codes in choices.items():
        papers = [paper for code in codes for paper in results.get(code, [])]
        if not papers:
            print(f"{slug}: no matched official papers", file=sys.stderr)
            continue
        key = f"gcse/{slug}/aqa"
        source_urls = [urls[code] for code in codes if results.get(code) and code not in LEGACY]
        legacy_urls = [urls[code] for code in codes if results.get(code) and code in LEGACY]
        source = {"label": "AQA assessment resources", "url": source_urls[0]}
        if len(source_urls) > 1:
            source = {"label": "AQA past-paper finder", "url": f"{AQA}/past-papers-and-mark-schemes-finder"}
        archive[key] = {"source": source, "papers": papers}
        if legacy_urls:
            archive[key]["legacySource"] = {"label": "AQA legacy assessment resources", "url": legacy_urls[0]}
        print(f"{key}: {len(papers)} papers ({sum('markScheme' in p for p in papers)} with mark schemes)", file=sys.stderr)
    args.output.write_text(json.dumps(archive, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
