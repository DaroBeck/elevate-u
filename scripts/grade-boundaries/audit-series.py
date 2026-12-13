"""Validate exact course routes, marks and generated summary PDFs."""
import argparse
from collections import Counter
import json
from pathlib import Path
from urllib.parse import urlparse

import fitz

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('route_audit', type=Path)
parser.add_argument('datasets', type=Path, nargs='+')
args = parser.parse_args()
catalogue = {r['route'] for r in json.loads(args.route_audit.read_text())}
used = set()
route_counts, row_counts = Counter(), Counter()

for path in args.datasets:
    for entry in json.loads(path.read_text()):
        route, series = entry['route'], entry['series']
        assert route in catalogue and route not in used, route
        used.add(route)
        level = route.split('/')[0]
        route_counts[level] += 1
        rows, keys, sources = series['sittings'], set(), set()
        assert rows and series['grades'], route
        for row in rows:
            if 'unavailable' in row:
                continue
            grade_order = row.get('grades', series['grades'])
            marks = row['marks']
            max_mark = row.get('maxMark', series['maxMark'])
            scale = row.get('scale', series.get('scale', 'raw'))
            assert scale in {'raw', 'scaled', 'ums', 'points'}, (route, row)
            assert row.get('tier') in {None, 'Foundation', 'Intermediate', 'Higher'}, (route, row)
            assert (row.get('maxMarkUnavailable') and 'maxMark' not in row) or (type(max_mark) is int and max_mark > 0), (route, row)
            assert len(grade_order) == len(set(grade_order)) == len(marks), (route, row)
            values = [v for v in marks if v is not None]
            assert values and all((type(v) is int or (scale == 'scaled' and type(v) is float)) and 0 <= v and (row.get('maxMarkUnavailable') or v <= max_mark) for v in values), (route, row)
            assert values == sorted(values, reverse=True), (route, row)
            key = row['sitting'], row.get('option'), row.get('entryCode'), row.get('tier'), scale, tuple(grade_order)
            assert key not in keys, (route, key)
            keys.add(key)
            uri = row['source']
            u = urlparse(uri)
            assert u.scheme == 'https' and u.hostname and not u.username, (route, uri)
            sources.add(uri)
            row_counts[level] += 1
        assert series['summaryPdf'].startswith('/grade-boundaries/'), route
        pdf = Path('public' + series['summaryPdf'])
        with fitz.open(pdf) as doc:
            assert len(doc) and doc[0].get_text(), route
            actual = {link.get('uri') for page in doc for link in page.get_links()}
            assert sources <= actual, (route, sorted(sources - actual))

for level in sorted(route_counts):
    print(f'{level}: {route_counts[level]} routes, {row_counts[level]} rows')
print(f'Total: {sum(route_counts.values())} exact routes and {sum(row_counts.values())} sourced rows.')
