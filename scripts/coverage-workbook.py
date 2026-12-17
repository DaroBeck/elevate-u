#!/usr/bin/env python3
"""Turn the course coverage JSON snapshot into a small, filterable workbook."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
from urllib.parse import urlsplit

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

NAVY = "1C2344"
ACCENT = "75428A"
TEXT = "242942"
MUTED = "535A70"
BAND = "F5F4FA"
SHEETS = [
    ("Past papers", "pastPapers", "Current and legacy paper coverage, specimens and supporting files."),
    ("Specifications", "specifications", "Document links, specification dates and gaps to check."),
    ("Other resources", "otherResources", "Course overviews, grade boundaries, practice and other published material."),
]

def cell_value(value):
    if value is None:
        return ""
    if isinstance(value, list):
        return " · ".join(str(x) for x in value)
    if isinstance(value, dict):
        return " · ".join(f"{k}: {v}" for k,v in value.items())
    return value

def column_width(heading, values):
    key = heading.lower()
    if "url" in key or key.endswith("link") or key.endswith("links"):
        return 23
    if any(x in key for x in ("notes", "gaps", "evidence", "specification years", "known missing", "details")):
        return 54
    if key in {"level", "qualification", "board", "exam board"}:
        return 22
    if key=="subject":
        return 30
    lengths=sorted(len(str(cell_value(x))) for x in values if x is not None)
    p=lengths[(len(lengths)-1)*85//100] if lengths else 0
    return min(40,max(13,len(heading)+3,p+2))

def safe_web_url(value):
    if not isinstance(value,str) or not value.startswith("https://") or any(c.isspace() for c in value):
        return False
    try:
        u=urlsplit(value)
        return bool(u.hostname and not u.username and not u.password)
    except ValueError:
        return False

COLUMNS = {
    "Past papers": ["Level", "Subject", "Board", "Status", "Current years", "Current papers",
                    "Legacy years", "Legacy papers", "Specimens", "Samples", "Legacy completeness",
                    "Known missing", "Links to verify", "Archive URL", "Known issues", "Known issues evidence"],
    "Specifications": ["Level", "Subject", "Board", "Status", "Specification codes", "Specification year stated",
                       "Linked document edition stated", "Syllabus exam years stated", "First teaching stated", "First assessment stated",
                       "Direct specification PDFs", "Primary source", "Known issues"],
    "Other resources": ["Level", "Subject", "Board", "Status", "Course Overview", "Grade Boundaries", "Question Bank",
                        "Topic Frequency", "Topic Practice", "Full Course", "Revision Notes", "Learning Checklist",
                        "Flashcards", "Mind Maps", "Blurt Mode", "Subject Mastery", "Mock Papers", "Solved Papers"],
}

def table(wb, title, rows):
    ws=wb.create_sheet(title)
    if title=="Past papers":
        rows=[{**row,"Specimens":format_material(row,"Specimen"),"Samples":format_material(row,"Sample")} for row in rows]
    existing=list(dict.fromkeys(k for row in rows for k in row))
    core=[k for k in COLUMNS.get(title,[]) if k in existing]
    columns=core+[k for k in existing if k not in core]
    if not columns:
        columns=["Status"]
    ws.append(columns)
    ws.row_dimensions[1].height=30
    ws.sheet_view.showGridLines=False
    for i,key in enumerate(columns,1):
        c=ws.cell(1,i); c.fill=PatternFill("solid",fgColor=NAVY)
        c.font=Font(bold=True,color="FFFFFF",size=10)
        c.alignment=Alignment(vertical="center",wrap_text=True)
        ws.column_dimensions[get_column_letter(i)].width=column_width(key,[row.get(key) for row in rows])
    ws.freeze_panes="D2" if len(columns)>4 else "A2"
    ws.print_title_rows="1:1"
    for i,row in enumerate(rows,2):
        has_details=False
        for j,key in enumerate(columns,1):
            value=cell_value(row.get(key))
            c=ws.cell(i,j)
            c.value=value
            # Catalogue text is data, never an Excel formula or an external formula link.
            if isinstance(value,str):
                c.data_type="s"
            c.font=Font(size=10,color=TEXT)
            c.alignment=Alignment(vertical="top",wrap_text=True)
            if i%2==0:
                c.fill=PatternFill("solid",fgColor=BAND)
            if safe_web_url(value):
                c.hyperlink=value
                c.value="Open link"
                c.font=Font(size=10,color="3A5298",underline="single")
            elif isinstance(value,str) and len(value)>85:
                has_details=True
            if key.lower() in {"status","attention","missing status","review status"} and isinstance(value,str):
                v=value.lower()
                if v.startswith(("missing","no ", "check","needs")):
                    c.fill=PatternFill("solid",fgColor="FCE9DE" if v.startswith(("missing","no ")) else "FFF3CE")
                    c.font=Font(size=10,bold=True,color="784514")
        ws.row_dimensions[i].height=48 if has_details else 29
    ws.auto_filter.ref=ws.dimensions
    if core and len(columns)>len(core):
        ws.sheet_properties.outlinePr.summaryRight=False
        ws.column_dimensions.group(get_column_letter(len(core)+1),get_column_letter(len(columns)),hidden=True)
        ws.column_dimensions[get_column_letter(len(core))].collapsed=True
    return ws

def format_material(row, prefix):
    papers=row.get(prefix+" papers") or 0
    bundles=row.get(prefix+" bundles") or 0
    if not papers and not bundles:
        return "None listed"
    if not bundles:
        return f"{papers} paper"+("s" if papers!=1 else "")
    if not papers:
        return f"{bundles} bundle"+("s" if bundles!=1 else "")
    return f"{papers} papers / {bundles} bundles"

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("inventory")
    parser.add_argument("output")
    parser.add_argument("--checks")
    args=parser.parse_args()
    data=json.loads(Path(args.inventory).read_text())
    checked=json.loads(Path(args.checks).read_text()) if args.checks else None
    assert isinstance(data.get("courseCount"),int) and data["courseCount"]>0
    wb=Workbook(); intro=wb.active; intro.title="Start here"
    intro.sheet_view.showGridLines=False
    intro.merge_cells("A1:B1"); intro["A1"]="ElevateU resource coverage"
    intro["A1"].fill=PatternFill("solid",fgColor=NAVY); intro["A1"].font=Font(size=20,bold=True,color="FFFFFF")
    intro["A1"].alignment=Alignment(vertical="center"); intro.row_dimensions[1].height=42
    intro.column_dimensions["A"].width=27; intro.column_dimensions["B"].width=97
    rows=[
        ("Snapshot",str(data.get("date") or datetime.now(timezone.utc).date())),
        ("Courses",data["courseCount"]),
        *((name,summary) for name,_,summary in SHEETS),
        ("How to filter","On any tab, use the dropdowns in the header. Choose a level or status. Use the + above the column headers to expand extra details."),
        ("What the dates mean","Paper ranges describe what is listed, not every sitting between the endpoints. Specification dates are shown only where the catalogue identifies one."),
        ("What counts as missing","Missing on ElevateU is different from unreleased, unavailable, or not independently verified. An unconfirmed legacy archive is not marked complete."),
        ("Scope","This is a catalogue snapshot, not a live verification of every board link. Planned access tiers do not count as published content."),
    ]
    if checked: rows.append(("Links checked","A small cross-board spot check. Reachability is not proof of the correct document; blocked or moved links are review items, not confirmed dead."))
    for i,(key,value) in enumerate(rows,3):
        intro.cell(i,1,key).font=Font(bold=True,color=ACCENT)
        cell=intro.cell(i,2,value); cell.font=Font(size=11,color=TEXT);cell.alignment=Alignment(vertical="top",wrap_text=True)
        intro.row_dimensions[i].height=32 if key in {"Snapshot","Courses"} else 36
        if i%2==0:
            for col in (1,2):
                intro.cell(i,col).fill=PatternFill("solid",fgColor=BAND)
    expected={}
    for title,key,_ in SHEETS:
        records=data[key]
        assert len(records)>=data["courseCount"],f"{key}: incomplete course coverage"
        table(wb,title,records)
        expected[title]=len(records)
    if checked:
        table(wb,"Links checked",checked["rows"]);expected["Links checked"]=len(checked["rows"])
    wb.save(args.output)
    verified=load_workbook(args.output,read_only=False)
    for tab,count in expected.items():
        ws=verified[tab]
        assert ws.max_row==count+1 and ws.auto_filter.ref and ws.freeze_panes
        assert not any(c.data_type=="f" for row in ws.iter_rows() for c in row)
    print(f"Verified {Path(args.output).name}: {data['courseCount']:,} courses, "+", ".join(f"{t} ({n:,})" for t,n in expected.items()))

if __name__=="__main__":
    main()
