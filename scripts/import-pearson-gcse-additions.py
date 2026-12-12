"""Public Edexcel GCSE accessibility, specimen and practice resources."""
import json,html,re,sys,subprocess
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import quote,unquote,urlencode,urlparse
from collections import defaultdict,Counter
from concurrent.futures import ThreadPoolExecutor
H='https://qualifications.pearson.com'
base=json.loads(Path('src/lib/paperArchives/gcse/edexcel.json').read_text())
def fetch(u,hs=None,n=None):
 for i in range(2):
  try:
   with urlopen(Request(u,headers=hs or {}),timeout=18) as q:
    if urlparse(q.geturl()).hostname!=urlparse(u).hostname: raise ValueError('redirect')
    return q.read() if n is None else q.read(n)
  except (OSError,ValueError):
   if i:raise
page=fetch(H+'/en/qualifications/edexcel-gcses/mathematics-2015.coursematerials.html').decode()
a,k,x=[html.unescape(re.search(r'value="([^"]+)" class="algolia'+v,page)[1]) for v in ('AppId','APIKey','IndexName')]
def query(t):
 f=f'type:"dam:Asset" AND category:"Pearson-UK:Qualification-Family/GCSE" AND category:"Pearson-UK:Document-Type/{t}"'
 out=[]
 for p in range(15):
  u=f'https://{a}-dsn.algolia.net/1/indexes/{x}?'+urlencode(dict(query='',filters=f,page=p,hitsPerPage=500,attributesToHighlight='',attributesToRetrieve='url,title,category,description,gating,datecreated,size'))
  d=json.loads(fetch(u,{'X-Algolia-Application-Id':a,'X-Algolia-API-Key':k,'Origin':H,'Referer':H+'/'}));out+=d['hits']
  if p+1>=d['nbPages']:break
 return out
norm=lambda s:re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def folder(u):return re.match(r'/content/dam/pdf/gcse/([^/]+)/(\d{4})/',unquote(urlparse(u).path),re.I)
def facet(h,k):return [s.split('/')[-1] for s in h.get('category',[]) if s.startswith('Pearson-UK:'+k+'/')]
refs=defaultdict(set);fy=defaultdict(set);codes=defaultdict(set);current=defaultdict(set);seen=set()
for route,d in base.items():
 for row in d['papers']:
  u=row.get('questionPaper',''); m=folder(u); seen.add(unquote(u))
  if m:refs[norm(m[1])].add(route);fy[(norm(m[1]),int(m[2]))].add(route)
  c=row.get('code','').split('/')[0].upper()
  if c:codes[c].add(route)
  if c and not row.get('legacy'):current[route].add(c)
alias={'mathematics-linked-pair-pilot':'mathematics','mathematics-a':'mathematics','mathematics-b':'mathematics','computing':'computer-science','geography-a':'geography/edexcel-a','geography-b':'geography/edexcel-b','religious-studies-a':'religious-studies/edexcel-a','religious-studies-b':'religious-studies/edexcel-b'}
match={}; candidates=[]
tags=['Modified-question-paper','Sample-assessment-material','Practice-paper']
with ThreadPoolExecutor(max_workers=3) as ex: batches=list(ex.map(query,tags))
for typ,docs in zip(tags,batches):
 for h in docs:
  raw=h.get('url',''); m=folder(raw); title=html.unescape(h.get('title','')).strip(); fn=unquote(raw).split('/')[-1]; suffix=fn.split('.')[-1].lower()
  if not m or h.get('gating') or '/secure/' in raw.lower() or not title or suffix not in ('zip','docx','pdf'):continue
  f,y=norm(m[1]),int(m[2]); uri=H+quote(unquote(raw),safe='/%-_.()')
  if not 2009<=y<=2025 or unquote(uri) in seen:continue
  spec=set(s.upper() for s in facet(h,'Specification-Code')); matches=spec|set(re.findall(r'(?<![A-Z0-9])([1-6][A-Z]{2}[0-9A-Z]{1,3})(?![A-Z0-9])',(fn+' '+title).upper()))
  cr={r for c in matches for r in codes.get(c,[])}; s=alias.get(f,f); direct='gcse/'+s+('' if '/' in s else '/edexcel'); rr=fy.get((f,y)) or refs.get(f) or set()
  if '2GB01' in spec:r,c='gcse/geography/edexcel-b','2GB01'
  elif '2GA01' in spec:r,c='gcse/geography/edexcel-a','2GA01'
  elif len(cr)==1:r=next(iter(cr));c=sorted(c for c in matches if r in codes.get(c,[]))[0]
  elif direct in base:r,c=direct,''
  elif len(rr)==1:r,c=next(iter(rr)),''
  else:
   words='-'+norm(title+' '+fn)+'-'; possible=[v for v in rr if '-'+v.split('/')[1]+'-' in words]
   if len(possible)!=1:continue
   r,c=possible[0],''
  if re.search(r'\b(exemplar|exemplification|guidance|workshop|mapping)\b',title,re.I):continue
  p=re.search(r'\b(?:paper|unit|component)[- ]+([0-9])([A-Z])?',title,re.I); tier=re.search(r'\b(Foundation|Higher)\b',title,re.I)
  row=dict(questionPaper=uri,group='Paper '+p[1] if p else 'Paper bundle')
  if c:row['code']=c+('/'+p[1]+(p[2] or '').upper() if p else '')
  if tier:row['variant']=tier[0].capitalize()
  if y<2014 or c and c not in current[r] or y==2016 and r.split('/')[1] in ('french','spanish','german'):row['legacy']=True
  if typ=='Modified-question-paper':
   dates={z.replace('-',' ') for z in facet(h,'Exam-Series') if re.fullmatch(r'(?:January|March|May|June|October|November|December)-20\d\d',z,re.I)}
   if len(dates)!=1:continue
   date=next(iter(dates)); year=int(date[-4:]);
   if year>=2026:continue
   if suffix=='zip':
    title='Modified papers (ZIP)'+(' · '+c if c else '');row['group']='Paper bundle';row.pop('variant',None)
    if c:row['code']=c
   else:title+=' · '+fn.rsplit('.',1)[0]
   row.update(year=year,session=date,title=title,modified=True,kind='past',modificationLabel='Official accessibility formats')
  else:
   stem=re.sub(r'(?:-mark-schemes?|-question-papers?|-answer-keys?|-ms|-qp)$','',norm(fn.rsplit('.',1)[0]));pair=(r,y,stem)
   if re.search(r'\bmark(?:ing)?[-_ ]+schemes?\b',title,re.I) and not re.search(r'\b(question papers?|assessment materials?)\b',title,re.I):match.setdefault(pair,uri);continue
   if re.search(r'\b(transcript|audio|extra time|video|answer booklet|resource booklet|overview)\b',title,re.I):continue
   if typ=='Sample-assessment-material' and (y<2014 and not c or not re.search(r'specimen|sample|sam[s]?\b',title+' '+fn,re.I)):continue
   kind='practice' if typ=='Practice-paper' or re.search(r'\bpractice\b',title,re.I) else 'specimen'
   row.update(kind=kind,year=y,session=('Practice papers' if kind=='practice' else 'Specimen')+f' ({y} specification)',title=title+(' (ZIP)' if suffix=='zip' and 'ZIP' not in title else ''),_pair=pair,_sam=bool(kind=='specimen' and suffix=='pdf' and re.search(r'sample.assessment.material|accredited SAM|\bSAMs\b',title,re.I)))
  seen.add(unquote(uri));candidates.append((r,row))
def ok(u):
 try:
  b=fetch(u,{'Range':'bytes=0-15'},16)
  return b.startswith(b'%PDF-') if u.lower().endswith('.pdf') else b.startswith(b'PK')
 except (OSError,ValueError):return False
def verify(item):
 r,row=item; u=row['questionPaper']; pair=row.pop('_pair',None); sam=row.pop('_sam',False)
 if not ok(u):return None
 ms=match.get(pair)
 if ms and ok(ms):row['markScheme']=ms
 elif sam:
  try:
   b=fetch(u,n=16000001)
   if len(b)<=16000000:
    t=subprocess.run(['pdftotext','-','-'],input=b,capture_output=True,timeout=12).stdout.decode(errors='ignore')
    if 'general marking guidance' in t.lower() and len(re.findall(r'\bmark\s+scheme\b',t,re.I))>=2:row['markScheme']=u
  except (OSError,subprocess.SubprocessError,ValueError):pass
 return r,row
out=defaultdict(list)
with ThreadPoolExecutor(max_workers=14) as ex:
 for d in ex.map(verify,candidates):
  if d:out[d[0]].append(d[1])
print('Verified',len(out),Counter('modified' if p.get('modified') else p['kind'] for rs in out.values() for p in rs),file=sys.stderr)
print(json.dumps({k:{'papers':sorted(rs,key=lambda p:(-p['year'],p['title']))} for k,rs in sorted(out.items())},ensure_ascii=False,separators=(',',':')))
