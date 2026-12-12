"""Append known official College Board sample sections at verified PDF pages."""
import json, sys
from pathlib import Path

sections = """ap-business-with-personal-finance|2026|251|ap-business-personal-finance
ap-cybersecurity|2026|156
ap-art-history|2020|334
ap-music-theory|2026|225
ap-english-language-and-composition|2024|121
ap-english-literature-and-composition|2024|146
ap-african-american-studies|2024|418
ap-comparative-government-and-politics|2026|163
ap-european-history|2026|249
ap-human-geography|2020|167
ap-macroeconomics|2026|141
ap-microeconomics|2026|133
ap-psychology|2025|158
ap-united-states-government-and-politics|2026|179|ap-us-government-and-politics
ap-united-states-history|2026|510|ap-us-history
ap-world-history-modern|2026|208
ap-computer-science-a|2025|156
ap-computer-science-principles|2023|182
ap-calculus-ab|2020|208|ap-calculus-ab-and-bc
ap-calculus-bc|2020|208|ap-calculus-ab-and-bc
ap-precalculus|2026|140
ap-statistics|2026|165
ap-biology|2025|211
ap-chemistry|2024|216
ap-environmental-science|2026|235
ap-physics-1-algebra-based|2024|183|ap-physics-1
ap-physics-2-algebra-based|2024|195|ap-physics-2
ap-physics-c-electricity-and-magnetism|2024|151
ap-physics-c-mechanics|2024|177
ap-chinese-language-and-culture|2026|114
ap-french-language-and-culture|2026|102
ap-german-language-and-culture|2026|102
ap-italian-language-and-culture|2026|102
ap-japanese-language-and-culture|2026|114
ap-latin|2025|182
ap-spanish-language-and-culture|2026|102
ap-spanish-literature-and-culture|2023|189
ap-seminar|2024|134"""
data=json.loads(Path(sys.argv[1]).read_text())
for line in sections.splitlines():
 slug,year,page,*name=line.split('|')
 filename=name[0] if name else slug
 row=data[f'ap/{slug}/collegeboard']
 first_rev=(
    2025 if slug.startswith('ap-physics-') or slug=='ap-chemistry'
    else 2026 if slug in {'ap-biology','ap-latin','ap-computer-science-a'}
    else None
 )
 if first_rev:
    for item in row['papers']:
        if item.get('kind')=='past' and item['year']<first_rev:item['legacy']=True
 row['papers']=[a for a in row['papers'] if not (a.get('kind')=='sample' and a.get('group')=='Sample Questions')]
 row['papers'].append(dict(
     kind='sample', group='Sample Questions', year=int(year), session=f'Course guide samples ({year} edition)',
     title='Sample Exam Questions (Course and Exam Description)',
     questionPaper=f'https://apcentral.collegeboard.org/media/pdf/{filename}-course-and-exam-description.pdf#page={page}',
     questionPaperLabel='Open sample questions in course guide', assessmentType='coursework',
 ))
Path(sys.argv[2]).write_text(json.dumps(data,ensure_ascii=False))
