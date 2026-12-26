"""Review the standard College Board 2027 AP exam schedule (not late exams).
Requires lxml, Node/tsx, curl. Runs a dry check by default; --write applies
the reviewed rows. Portfolio deadlines and pilot-only subjects are not exams.
"""
import argparse
import datetime as dt
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

import lxml.html

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "src/lib/examRunway2027.json"
SOURCE = "ap-2027"
URL = "https://apstudents.collegeboard.org/exam-dates"
PILOT_ONLY = {"Networking (2026-27 pilot schools only)"}


def clean(text):
    return " ".join(text.split())


def parse(page):
    routes = json.loads(subprocess.check_output(["node", "--import", "tsx", "-e", """
const {allSubjectsForLevel,slugify,examBoardsFor}=require('./src/lib/subjects');
console.log(JSON.stringify(Object.fromEntries(allSubjectsForLevel('ap').filter(n=>examBoardsFor('ap',n).some(b=>b.code==='collegeboard')).map(n=>[n.slice(3),slugify(n)]))))
"""], cwd=ROOT))
    rows = []
    dates = set()
    for table in lxml.html.parse(str(page)).xpath("//table"):
        data = table.xpath(".//tr")
        if [clean(c.text_content()) for c in data[0].xpath("./th|./td")] != ["Date", "Session 1 AP Exams", "Session 2 AP Exams"]:
            continue
        for row in data[1:]:
            cells = row.xpath("./th|./td")
            if len(cells) != 3:
                raise ValueError("Unexpected AP table layout")
            date_text = clean(cells[0].text_content())
            date = dt.datetime.strptime(date_text, "%A, %B %d, %Y").date()
            if (date.year,date.month)!=(2027,5) or date.day not in [3,4,5,6,7,10,11,12,13,14] or date_text.split(",")[0]!=date.strftime("%A"):
                raise ValueError("Unexpected AP exam date: " + date_text)
            dates.add(date.day)
            for i, cell in enumerate(cells[1:]):
                for item in cell.xpath(".//li"):
                    name = clean(item.text_content())
                    if name in PILOT_ONLY:
                        continue
                    if name not in routes:
                        raise ValueError("Unknown AP route: " + name)
                    slug = routes[name]
                    rows.append(dict(id="board-2027-"+slug, title="AP "+name, date=date.isoformat(),
                                     session=("AM","PM")[i], sessionLabel=f"Session {i+1}", subjectPath=f"/ap/{slug}/collegeboard",
                                     codes=[],source=SOURCE))
    if dates != {3,4,5,6,7,10,11,12,13,14} or len(rows) < 35 or len({r["id"] for r in rows})!=len(rows):
        raise ValueError("Incomplete AP exam schedule or duplicate subjects; review")
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path)
    parser.add_argument("--write", action="store_true")
    args=parser.parse_args()
    with tempfile.TemporaryDirectory() as directory:
        page=args.html or Path(directory)/"schedule.html"
        if not args.html:
            subprocess.run(["curl","--fail","--silent","--show-error","--location","--proto","=https","--proto-redir","=https","--max-time","70","--max-filesize","5000000",URL,"-o",str(page)],check=True)
        rows=parse(page)
        sha=hashlib.sha256(page.read_bytes()).hexdigest()
    data = json.loads(DATA.read_text())
    old = {r["id"]:r for r in data["exams"] if r["source"]==SOURCE}
    new = {r["id"]:r for r in rows}
    if set(old)-set(new):
        raise ValueError("Published schedule lost existing exams; review before deletion")
    changed = [r for r in rows if r["id"] in old and r != old[r["id"]]]
    print(f"{len(rows)} standard AP exam dates; {len(set(new)-set(old))} additions, {len(changed)} revisions. No late or portfolio dates imported.")
    for r in changed:
        print(r["id"],old[r["id"]]["date"],old[r["id"]]["sessionLabel"],"→",r["date"],r["sessionLabel"])
    if args.write:
        data["sources"][SOURCE] = URL
        data.setdefault("sourceMeta",{})[SOURCE] = dict(verifiedOn=dt.date.today().isoformat(),revision="Standard 2027 exam schedule",sha256=sha)
        data["exams"]=[r for r in data["exams"] if r["source"]!=SOURCE]+rows
        DATA.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")).replace('},{"id":','},\n{"id":')+"\n")


if __name__ == "__main__":
    main()
