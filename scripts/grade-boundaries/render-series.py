"""Render verified boundary datasets in the ElevateU navy summary design."""
import json
import re
import sys
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

root = Path(sys.argv[1])
input_paths = [Path(value) for value in sys.argv[2:]]
assets = Path(__file__).resolve().parent / 'assets'
emblem = ImageReader(str(assets / 'summary-logo.png'))
fonts = assets

pdfmetrics.registerFont(TTFont('C', str(fonts / 'Carlito_400Regular.ttf')))
pdfmetrics.registerFont(TTFont('CB', str(fonts / 'Carlito_700Bold.ttf')))
bg, head, stripe1, stripe2 = map(HexColor, ['#000030', '#1E1E64', '#0A0A3C', '#141450'])
white, pale, muted, link, black = map(HexColor, ['#FFFFFF', '#DDDDEE', '#AAAACC', '#BAC5FF', '#000000'])
w, h = 596, 842


def write(c, value, x, y, size=11, color=white, bold=False, center=False):
    c.setFont('CB' if bold else 'C', size)
    c.setFillColor(color)
    (c.drawCentredString if center else c.drawString)(x, h - y, value)


def fitted_size(value, max_width, initial, bold=False):
    width = pdfmetrics.stringWidth(value, 'CB' if bold else 'C', initial)
    return min(initial, initial * max_width / width) if width else initial


def draw_series(s):
    assert re.fullmatch(r'/grade-boundaries/[a-z0-9/-]+\.pdf', s['summaryPdf']), s['summaryPdf']
    path = root / ('public' + s['summaryPdf'])
    path.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(path), pagesize=(w, h), invariant=1, pageCompression=1)
    c.setTitle(s['title'] + ' | Grade Boundaries')
    c.setAuthor('ElevateU')
    c.setSubject(s['code'] + ' — qualification grade boundaries')
    groups = {}
    for row in s['sittings']:
        key = (row.get('scale', s.get('scale', 'raw')), row.get('tier'), row.get('option'), tuple(row.get('grades', s['grades'])))
        groups.setdefault(key, []).append(row)
    years = [int(y) for row in s['sittings'] for y in re.findall(r'\b20\d{2}\b', row['sitting'])]
    period = (' ' + str(min(years)) + ('–' + str(max(years)) if min(years) != max(years) else '')) if years else ''
    x, y, width, rowh = 54, 219.5, 470, 21.75

    def group_order(key):
        scale, tier, option, _grades = key
        return (option or '', {None: -1, 'Foundation': 0, 'Intermediate': 1, 'Higher': 2}[tier], scale)

    for group_number, (scale, tier, option, grades) in enumerate(sorted(groups, key=group_order), 1):
        rows = groups[(scale, tier, option, grades)]
        for start in range(0, len(rows), 14):
            chunk = rows[start:start + 14]
            if start == 0 and len(groups) > 1:
                anchor = f'group-{group_number}'
                c.bookmarkPage(anchor)
                title = ' · '.join(v for v in [option, tier and tier + ' tier', 'UMS' if scale == 'ums' else None] if v)
                c.addOutlineEntry(title or f'Table {group_number}', anchor, 0, False)
            c.setFillColor(bg)
            c.rect(0, 0, w, h, stroke=0, fill=1)
            c.drawImage(emblem, 256.4, h - 127.5, width=82.5, height=72, mask='auto')
            write(c, s['title'], w / 2, 157, fitted_size(s['title'], 486, 20, True), bold=True, center=True)
            write(c, 'Grade Boundaries' + period, w / 2, 178.7, 14, center=True)
            measure = {'ums': 'Qualification UMS (uniform marks)', 'scaled': 'Scaled qualification marks', 'points': 'Qualification grade points'}.get(scale, 'Qualification overall marks')
            context = '  ·  '.join(v for v in [s['code'], measure, option, tier and tier + ' tier'] if v)
            write(c, context, w / 2, 193.9, fitted_size(context, 482, 10), muted, center=True)
            c.setStrokeColor(white)
            c.setLineWidth(2)
            c.line(54, h - 203, 541, h - 203)
            label_width, max_width = 105, 33
            grade_width = (width - label_width - max_width) / len(grades)
            positions = [x, x + label_width] + [x + label_width + max_width + n * grade_width for n in range(len(grades) + 1)]

            def table_row(i, cells):
                top = y + i * rowh
                for j, (left, right) in enumerate(zip(positions, positions[1:])):
                    c.setFillColor(head if i == 0 else (stripe1 if i % 2 else stripe2))
                    c.setStrokeColor(black)
                    c.setLineWidth(.7)
                    c.rect(left, h - top - rowh, right - left, rowh, fill=1, stroke=1)
                    bold = i == 0 or j == 0
                    size = fitted_size(cells[j], right - left - 3, 10.4, bold)
                    write(c, cells[j], (left + right) / 2, top + 15, size, bold=bold, center=True)

            table_row(0, ['Sitting or reference' if scale in ('ums','points') else 'Sitting', 'Max', *grades])
            for i, row in enumerate(chunk, 1):
                if 'marks' not in row:
                    table_row(i, [row['sitting'], '—', *['—'] * len(grades)])
                    continue
                sitting_label = row['sitting'] + (f" ({row['entryCode']})" if row.get('entryCode') else '')
                table_row(i, [sitting_label, '—' if row.get('maxMarkUnavailable') else str(row.get('maxMark', s['maxMark'])),
                              *['—' if value is None else str(value) for value in row['marks']]])
                top = y + i * rowh
                c.linkURL(row['source'], (x, h - top - rowh, x + label_width, h - top), relative=0)
            yy = y + (len(chunk) + 1) * rowh + 26
            write(c, 'Notes', 54, yy, 12, bold=True)
            yy += 17
            notes = [*s.get('notes', []), *[row['sitting'] + ': ' + row['unavailable'] for row in chunk if 'unavailable' in row]]
            for text in [*notes, 'Select a sitting or a source below to open the original exam-board publication.']:
                for line in simpleSplit(text, 'C', 10.2, 482):
                    write(c, line, 54, yy, 10.2, pale)
                    yy += 12.5
                yy += 2
            yy += 8
            write(c, 'Sources', 54, yy, 12, bold=True)
            yy += 17
            xx = 54
            for row in chunk:
                if 'source' not in row:
                    continue
                name = s.get('boardName', 'Official') + ' ' + row['sitting']
                link_width = pdfmetrics.stringWidth(name, 'C', 9.3)
                if xx + link_width > 540:
                    xx, yy = 54, yy + 15
                write(c, name, xx, yy, 9.3, link)
                c.setStrokeColor(link)
                c.setLineWidth(.4)
                c.line(xx, h - yy - 2, xx + link_width, h - yy - 2)
                c.linkURL(row['source'], (xx, h - yy - 4, xx + link_width, h - yy + 9), relative=0)
                xx += link_width + 13
            write(c, 'ElevateU', w / 2, yy + 31, 9, bold=True, center=True)
            assert yy < 795, (s['code'], yy)
            c.showPage()
    c.save()


manifest = Path(__file__).resolve().parent / 'generated-pdfs.txt'
only = set(manifest.read_text().splitlines()) if manifest.exists() else None
seen = set()
for data_path in input_paths:
    entries = json.loads(data_path.read_text())
    count = 0
    for item in entries:
        path = item['series']['summaryPdf']
        if only is not None and path not in only:
            continue
        assert path not in seen, path
        draw_series(item['series'])
        seen.add(path)
        count += 1
    print(f'{count} navy summaries written for {data_path.name}.')
if only is not None and {p.name for p in input_paths} == {p.name for p in (root / 'src/lib/gradeBoundaries').glob('*.json')}:
    assert only == seen, sorted(only - seen)
