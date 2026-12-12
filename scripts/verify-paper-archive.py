"""Verify official public asset signatures and read timing/marks from covers.

Usage: python scripts/verify-paper-archive.py input.json output.json
Only metadata is kept. PDFs are not written to the repository.
"""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import subprocess
import sys
from time import sleep
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ALLOWED = ("aqa.org.uk", "ocr.org.uk", "pearson.com", "wjec.co.uk", "eduqas.co.uk", "cbac.co.uk", "healthandcarelearning.wales")
FIELDS = ("questionPaper", "markScheme", "examinerReport")


def inspect(item):
    url, needs_cover = item
    host = (urlsplit(url).hostname or "").lower()
    if urlsplit(url).scheme != "https" or not any(host == d or host.endswith("." + d) for d in ALLOWED):
        return url, (False, None, None)
    for attempt in range(2):
        try:
            headers = {"User-Agent": "Mozilla/5.0"}
            if not needs_cover:
                headers["Range"] = "bytes=0-15"
            with urlopen(Request(url, headers=headers), timeout=16) as response:
                dest = (urlsplit(response.geturl()).hostname or "").lower()
                if not any(dest == d or dest.endswith("." + d) for d in ALLOWED + ("sanity.io",)):
                    return url, (False, None, None)
                start = response.read(12)
                if not start.startswith(b"%PDF-"):
                    ext = urlsplit(url).path.lower()
                    content_type = response.headers.get_content_type()
                    ok = (ext.endswith(".mp3") and (content_type == "audio/mpeg" or start.startswith(b"ID3"))) or (ext.endswith(".zip") and start.startswith(b"PK"))
                    return url, (ok, None, None)
                if not needs_cover:
                    return url, (True, None, None)
                limit = 12_000_000
                if int(response.headers.get("Content-Length", "0")) > limit:
                    return url, (True, None, None)
                rest = response.read(limit + 1)
                if len(rest) > limit:
                    return url, (True, None, None)
            cover = subprocess.run(["pdftotext", "-f", "1", "-l", "2", "-", "-"], input=start + rest, capture_output=True, timeout=6).stdout.decode(errors="replace")
            time = re.search(r"Time allowed\s*[:–-]?\s*(?:(\d+)\s*hours?)?\s*(?:and\s+)?(?:(\d+)\s*minutes?)?", cover, re.I)
            duration = int(time[1] or 0) * 60 + int(time[2] or 0) if time else 0
            m = re.search(r"(?:maximum mark for this paper is|total (?:number of )?marks?(?: for this paper)?\s*(?:is|:))\s*(\d+)", cover, re.I)
            marks = int(m[1]) if m and 0 < int(m[1]) <= 400 else None
            # Refuse an obvious opposite-tier PDF even when indexed under the wrong file name.
            tier = None
            for candidate in ("Foundation Tier", "Higher Tier"):
                if re.search(r"\b" + candidate + r"\b", cover[:1100], re.I):
                    tier = candidate.split()[0]
                    break
            return url, (True, duration if 15 <= duration <= 240 else None, marks, tier)
        except (OSError, ValueError, subprocess.SubprocessError):
            if not attempt: sleep(0.3)
    return url, (False, None, None)


def main():
    source, target = map(Path, sys.argv[1:3])
    catalog = json.loads(source.read_text())
    checks = {}
    for archive in catalog.values():
        for paper in archive["papers"]:
            for field in FIELDS:
                if url := paper.get(field):
                    checks[url] = checks.get(url, False) or (field == "questionPaper" and not paper.get("durationMinutes"))
            for extra in paper.get("extras", []):
                checks.setdefault(extra["url"], False)
    print(f"Checking {len(checks)} distinct official assets", flush=True, file=sys.stderr)
    results = {}
    with ThreadPoolExecutor(max_workers=16) as pool:
        for i, (url, result) in enumerate(pool.map(inspect, checks.items()), 1):
            results[url] = result
            if i % 100 == 0: print(f"{i}/{len(checks)}", flush=True, file=sys.stderr)
    gaps = Counter()
    for route, archive in catalog.items():
        keep = []
        for paper in archive["papers"]:
            head, *meta = results.get(paper.get("questionPaper"), (False,))
            if not head:
                gaps[(route, "question paper unavailable")] += 1
                continue
            duration, marks, *tier = meta
            if tier and tier[0] and paper.get("variant") and paper["variant"] != tier[0]:
                gaps[(route, "cover tier contradicts catalogue")] += 1
                continue
            if duration and not paper.get("durationMinutes"): paper["durationMinutes"] = duration
            if marks and not paper.get("maxMarks"): paper["maxMarks"] = marks
            for field in FIELDS[1:]:
                if paper.get(field) and not results[paper[field]][0]:
                    del paper[field]
                    gaps[(route, field + " unavailable")] += 1
            if "extras" in paper:
                paper["extras"] = [x for x in paper["extras"] if results[x["url"]][0]]
            keep.append(paper)
        archive["papers"] = keep
    merged = {key: value for key, value in catalog.items() if value["papers"]}
    target.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n")
    for (route, reason), count in sorted(gaps.items()):
        print(route, reason, count, file=sys.stderr)
    print(f"Verified {sum(len(v['papers']) for v in merged.values())} papers across {len(merged)} routes", file=sys.stderr)


if __name__ == "__main__":
    main()
