from pathlib import Path
import re,json,sys

repo=Path(__file__).resolve().parents[2]
inputs=Path(sys.argv[1])
script=Path(__file__).resolve().parent
notes=[
 "These are the minimum overall marks for the GCSE qualification. OCR’s notional component boundaries are not used to award the final grade.",
 "A dash means OCR did not publish a boundary for that grade at this tier. Boundaries from different sittings are not interchangeable.",
 "No June 2020 or June 2021 exams were sat. Published November sittings are listed separately where available.",
]
sources=[x.split('|') for x in (script/'manifest.tsv').read_text().splitlines()]
series=[]
for code,route,title in (line.split('|') for line in (script/'map.tsv').read_text().splitlines()):
 double=code in ('J250','J260')
 grades=([f'{i}-{i}' if j==i else f'{i}-{j}' for i in range(9,0,-1) for j in (i,i-1) if j>=1] if double else [str(i) for i in range(9,0,-1)])+['U']
 rows={}
 for sitting,doc in sources:
  text=(inputs/(doc+'.txt')).read_text()
  for row in text.splitlines():
   m=re.match(r'^\s*'+code+r'\s+(.*?)\bOverall\s+(\d+)\s+(.*)$',row)
   if not m: continue
   arguments=m[3].split()
   if re.search(r"no entry|no boundaries|no candidates",m[3],re.I): continue
   if len(arguments)!=len(grades) or not all(re.fullmatch(r'\d+|n/a|–|-',x,re.I) for x in arguments): raise ValueError((doc,code,row,grades))
   mx=int(m[2]);marks=[int(x) if x.isdigit() else None for x in arguments]
   values=[x for x in marks if x is not None]
   assert mx>=max(values) and values[-1]==0 and values==sorted(values,reverse=True),(doc,code,values)
   o={'sitting':sitting,'source':f'https://www.ocr.org.uk/Images/{doc}.pdf','maxMark':mx,'marks':marks}
   h=m[1].strip()
   if h.startswith('F ') or re.search(r'\bFoundation Tier\b',h,re.I): o['tier']='Foundation'
   elif h.startswith('H ') or re.search(r'\bHigher Tier\b',h,re.I): o['tier']='Higher'
   elif re.match(r'Option [A-Z]+:',h): raise ValueError((doc,code,h))
   elif h and not h.lower().startswith('all options'): raise ValueError((doc,code,h))
   key=(sitting,o.get('tier'))
   if key in rows: raise ValueError((key,rows[key],o))
   rows[key]=o
 assert ('June 2026',None) in rows or set(tier for sitting,tier in rows if sitting=='June 2026')=={'Foundation','Higher'},(code,rows.keys())
 assert not ({None} & set(k[1] for k in rows)) or len(set(k[1] for k in rows))==1,(code,rows.keys())
 latest=next(iter(rows.values()))
 slug=route.split('/')
 series.append(dict(route=route,series=dict(title=title,code=code,maxMark=latest['maxMark'],grades=grades,sittings=list(rows.values()),notes=notes,summaryPdf=f'/grade-boundaries/ocr-gcse/{slug[1]}-{slug[-1]}.pdf')))
 print(code,len(rows),sorted(set(x['maxMark'] for x in rows.values())))
(repo/'src/lib/gradeBoundaries/ocr-gcse.json').write_text(json.dumps(series,ensure_ascii=False,separators=(',',':'))+'\n')
