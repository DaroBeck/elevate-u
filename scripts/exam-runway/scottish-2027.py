"""Build a reviewed Qualifications Scotland 2027 timetable update.

Requires PyMuPDF and Node/tsx (for the current exact course catalogue).
Defaults to downloading the publisher's PDF, then prints a diff summary.
Use --pdf for a locally saved copy of that same official document, and --write
to replace ONLY the Scottish source rows after checking the summary.
No PDF is mirrored or committed. Unknown courses, omitted timetable entries,
invalid dates, missing/duplicate papers, or revised absences fail closed.
"""
import argparse
import datetime as dt
import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "src/lib/examRunway2027.json"
URL = "https://www.sqa.org.uk/sqa/files_ccc/nq-2027-exam-timetable.pdf"
SOURCE = "sqa-2027"
LEVELS = {"National 5": "national-5", "Higher": "higher", "Advanced Higher": "advanced-higher"}
GAELIC_LEVELS = {"Nàiseanta 5", "Àrd Ìre", "Àrd Ìre Adhartach"}
ALIASES = {
    "English for Speakers of Other Languages": "ESOL",
    "Mandarin Simplified": "Mandarin (Simplified)",
    "Mandarin Traditional": "Mandarin (Traditional)",
}
# Music: Portfolio is an alternative to the same timetabled Music assessment,
# not a second exam a learner should automatically be told to sit.
ALTERNATIVES = {"Music: Portfolio"}
MONTHS = {"April": 4, "May": 5, "June": 6}


def clean(s):
    return " ".join((s or "").split())


def day(value):
    m = re.fullmatch(r"(Monday|Tuesday|Wednesday|Thursday|Friday) (\d{1,2}) (April|May|June)", clean(value))
    if not m:
        raise ValueError("Unrecognised date: " + value)
    d = dt.date(2027, MONTHS[m[3]], int(m[2]))
    if d.strftime("%A") != m[1] or not dt.date(2027, 4, 26) <= d <= dt.date(2027, 6, 3):
        raise ValueError("Date inconsistent with the 2027 sitting: " + value)
    return d.isoformat()


def get_routes():
    expression = """
const {sqaSubjectsFor,SCOTTISH_LEVELS}=require('./src/lib/sqaCourses');
const {slugify}=require('./src/lib/subjects');
console.log(JSON.stringify(Object.fromEntries(SCOTTISH_LEVELS.map(l=>[l,Object.fromEntries(sqaSubjectsFor(l).map(x=>[x,slugify(x)]))]))))
"""
    return json.loads(subprocess.check_output(["node", "--import", "tsx", "-e", expression], cwd=ROOT))


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def parse(pdf, routes):
    doc = fitz.open(pdf)
    cover = clean(doc[0].get_text())
    m = re.search(r"Exam Timetable 2027 Version (\d+) Published: ([A-Za-z]+ 2026|[A-Za-z]+ 2027)", cover)
    if not m:
        raise ValueError("Not the official 2027 timetable cover")
    revision = f"Version {m[1]} · {m[2]}"
    rows = []
    subject_dates = {}
    index = {}
    index_level = None
    index_started = False
    for number, page in enumerate(doc, 1):
        page_text = page.get_text()
        if "List of exams by subject" in page_text:
            index_started = True
        headings = []
        if index_started:
            for name, level in LEVELS.items():
                if re.search(r"(?m)^" + re.escape(name) + r" / ", page_text):
                    index_level = level
        else:
            for b in page.get_text("blocks"):
                match = re.fullmatch(r"(\w+ \d{1,2} (?:April|May|June)) (Morning|Afternoon)", clean(b[4]))
                if match:
                    headings.append((b[1], day(match[1]), "AM" if match[2] == "Morning" else "PM"))
        if not headings and not index_started:
            continue
        for table in page.find_tables().tables:
            data = [[clean(c) for c in row] for row in table.extract()]
            if index_started:
                if data[0] != ["Subject", "Date"] or not index_level:
                    raise ValueError(f"Unexpected index table on page {number}")
                for subject, date in data[1:]:
                    alias = ALIASES.get(subject, subject)
                    if alias in routes[index_level]:
                        key = (index_level, alias)
                        index.setdefault(key, set()).add(day(date))
                continue
            if data[0] != ["Course", "Level", "Paper", "Time"]:
                raise ValueError(f"Unexpected timetable columns on page {number}")
            preceding = [h for h in headings if h[0] <= table.bbox[1]]
            if not preceding:
                raise ValueError(f"No date heading for table on page {number}")
            _, date, session = max(preceding)
            for subject, level, paper, time in data[1:]:
                if level in GAELIC_LEVELS or subject in ALTERNATIVES:
                    continue
                if level not in LEVELS:
                    raise ValueError("Unexpected exam level: " + level)
                level = LEVELS[level]
                subject = ALIASES.get(subject, subject)
                if subject not in routes[level]:
                    raise ValueError(f"Unmapped exact course: {level} {subject}")
                slot = re.fullmatch(r"([0-2]\d:[0-5]\d)\s*-\s*([0-2]\d:[0-5]\d)\*?\s*(\(approx\))?", time)
                if not slot or slot[1] >= slot[2] or any(int(t[:2]) > 23 for t in [slot[1], slot[2]]):
                    raise ValueError("Unexpected time: " + time)
                path = f"/{level}/{routes[level][subject]}/sqa"
                id = "board-2027-sqa-" + level + "-" + routes[level][subject] + "-" + slug(paper or "exam")
                row = dict(id=id, title=subject + (" · " + paper if paper else ""), date=date,
                           session=session, subjectPath=path, codes=[], source=SOURCE,
                           publishedStart=slot[1], publishedEnd=slot[2],
                           sourcePage=number)
                if slot[3]:
                    row["publishedEndApprox"] = True
                rows.append(row)
                subject_dates.setdefault((level, subject), set()).add(date)
    if not rows or subject_dates != index:
        raise ValueError(f"Daily timetable and subject index disagree: {[(k,v,index.get(k)) for k,v in subject_dates.items() if index.get(k)!=v]}; missing index rows {set(index)-set(subject_dates)}")
    if len({r["id"] for r in rows}) != len(rows):
        raise ValueError("Duplicate exact paper ID: review source")
    return revision, sorted(rows, key=lambda r: (r["date"],r["publishedStart"],r["subjectPath"],r["title"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdf", type=Path, help="Downloaded official PDF (review its provenance)")
    parser.add_argument("--write", action="store_true", help="Apply reviewed rows to the repository JSON")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as directory:
        pdf = args.pdf or Path(directory) / "timetable.pdf"
        if not args.pdf:
            subprocess.run(["curl", "--fail", "--silent", "--show-error", "--location",
                            "--proto", "=https", "--proto-redir", "=https", "--max-time", "70",
                            "--max-filesize", "5000000", URL, "-o", str(pdf)], check=True)
        revision, rows = parse(pdf, get_routes())
        sha = hashlib.sha256(pdf.read_bytes()).hexdigest()
    data = json.loads(DATA.read_text())
    old = {r["id"]: r for r in data["exams"] if r["source"] == SOURCE}
    new = {r["id"]: r for r in rows}
    removed = set(old) - set(new)
    if removed:
        raise ValueError(f"Source removed {len(removed)} existing exam IDs; review manually: {sorted(removed)}")
    changed = [r["id"] for r in rows if r["id"] in old and r != old[r["id"]]]
    print(f"{revision}; {len(rows)} official exam components; {len({r['subjectPath'] for r in rows})} exact courses; {len(set(new)-set(old))} additions; {len(changed)} revisions")
    for key in changed:
        print(f"{key}: {old[key]['date']} {old[key].get('publishedStart')} → {new[key]['date']} {new[key].get('publishedStart')}")
    print("Publisher PDF SHA-256:", sha)
    if args.write:
        data["sources"][SOURCE] = URL
        data.setdefault("sourceMeta", {})[SOURCE] = dict(verifiedOn=dt.date.today().isoformat(), revision=revision, sha256=sha)
        data["exams"] = [r for r in data["exams"] if r["source"] != SOURCE] + rows
        DATA.write_text(json.dumps(data, ensure_ascii=False, separators=(",",":")).replace('},{"id":','},\n{"id":')+"\n")
        print("Updated only Scottish rows and source metadata.")


if __name__ == "__main__":
    main()
