"""Convert independently checked qualification rows to the site registry format."""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
from urllib.parse import urlparse

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('audit', type=Path, help='Exact route-audit.json from audit-course-overviews.ts')
parser.add_argument('output', type=Path)
parser.add_argument('inputs', type=Path, nargs='+')
parser.add_argument('--level', default='gcse')
parser.add_argument('--board', required=True)
parser.add_argument('--board-name', required=True)
parser.add_argument('--allowed-host', required=True, action='append')
args = parser.parse_args()

catalogue = {r['route']: r for r in json.loads(args.audit.read_text())}
entries = defaultdict(list)
for file in args.inputs:
    for row in json.loads(file.read_text()):
        route = row['route']
        assert route in catalogue and route.startswith(args.level + '/'), route
        assert (route.split('/')[-1] == args.board or route.split('/')[-1].startswith(args.board + '-')), route
        if 'grades' in row:
            assert len(row['grades']) == len(row['marks']), row
            row['gradeOrder'] = row['grades']
            row['marks'] = dict(zip(row['grades'], row['marks']))
        if row.get('page') and not urlparse(row['source']).fragment:
            row['source'] += f"#page={row['page']}"
        entries[route].append(row)

months = {label: i for i, label in enumerate('January February March April May June July August September October November December'.split(), 1)}
months.update({'Winter': 1, 'Spring': 4, 'Summer': 6, 'Autumn': 11})


def sitting_order(value):
    m = re.search(r'\b(20\d{2})\b', value)
    month = months.get(value.split()[0], 0)
    return (-(int(m[0]) if m else 0), -month, value)


result = []
for route, values in sorted(entries.items()):
    code_list = sorted({row['code'] for row in values if row.get('code')})
    grade_order = values[0]['gradeOrder']
    assert len(grade_order) == len(set(grade_order)) and grade_order, (route, grade_order)
    rows, keys = [], set()
    for r in sorted(values, key=lambda r: (sitting_order(r['sitting']), r.get('code', ''), r.get('tier', ''), r.get('option', ''))):
        row_grades = r['gradeOrder']
        assert row_grades and len(row_grades) == len(set(row_grades)) and set(r['marks']) <= set(row_grades), (route, r)
        source = urlparse(r['source'])
        assert source.scheme == 'https' and source.hostname in args.allowed_host and not source.username, r
        assert r['scale'] in {'raw', 'ums', 'scaled', 'points'}, r
        tier = r.get('tier')
        assert tier in {None, 'Foundation', 'Intermediate', 'Higher'}, r
        option = r.get('option')
        code = r.get('code')
        if len(code_list) > 1 and code:
            option = f"{option} ({code})" if option and code not in option else option or code
        key = (r['sitting'], r['scale'], tier, option, tuple(row_grades))
        assert key not in keys, (route, key)
        keys.add(key)

        max_mark = r['maxMark']
        marks = [r['marks'].get(grade) for grade in row_grades]
        defined = [mark for mark in marks if mark is not None]
        assert type(max_mark) is int and max_mark > 0, r
        assert defined and all((type(v) is int or (r['scale'] == 'scaled' and type(v) is float)) and 0 <= v <= max_mark for v in defined), r
        assert defined == sorted(defined, reverse=True), r
        rows.append({
            'sitting': r['sitting'], 'marks': marks, 'maxMark': max_mark, 'scale': r['scale'],
            'source': r['source'], **({'grades': row_grades} if row_grades != grade_order else {}), **({'tier': tier} if tier else {}), **({'option': option} if option else {}),
        })
    code_string = ' / '.join(code_list) if len(code_list) <= 3 else ''
    level_label = {"gcse": "GCSE", "igcse": "International GCSE", "o-level": "O Level", "as-level": "AS Level", "a-level": "A Level", "level-2": "Level 2", "level-3": "Level 3"}[args.level]
    title = f"{args.board_name} {level_label} {catalogue[route]['subject']}"
    if route.split('/')[-1] != args.board:
        title = f"{catalogue[route]['board']} {level_label} {catalogue[route]['subject']}"
    notes = [
        'These are qualification boundaries, not notional thresholds for individual papers or units.',
        'A dash means no value is shown for that grade in the source. Use only the sitting and entry that match your course.',
    ]
    if any(row['scale'] == 'scaled' for row in rows):
        notes.append('Where marked scaled, use the official weighted qualification total, not a sum of unscaled paper marks.')
    if any(row['scale'] == 'ums' for row in rows):
        notes.append('UMS is a converted mark scale. Do not compare an unconverted raw mark with a UMS threshold.')
    result.append({
        'route': route,
        'series': {
            'title': title, 'boardName': args.board_name, 'code': code_string, 'maxMark': rows[0]['maxMark'],
            'scope': 'qualification', 'grades': grade_order, 'sittings': rows, 'notes': notes,
            'summaryPdf': f"/grade-boundaries/{args.board}-{args.level}/{route.split('/')[1]}-{route.split('/')[-1]}.pdf",
        },
    })

args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n')
print(f'{len(result)} routes; {sum(len(e["series"]["sittings"]) for e in result)} source-checked qualification rows')
