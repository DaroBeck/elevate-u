"""OCR official GCSE modified bundles and unambiguous public sample materials."""
import sys,re,json,subprocess
from urllib.parse import urlsplit
from urllib.request import Request,urlopen
from concurrent.futures import ThreadPoolExecutor
from lxml import html
BASE='https://www.ocr.org.uk'
def get(u):
 for i in range(3):
  try:
   with urlopen(Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=15) as r:return html.fromstring(r.read())
  except OSError:
   if i==2:raise
def txt(e):return ' '.join(e.text_content().split())
def tier(t):return next((x for x in ('Foundation','Higher') if re.search(r'\b'+x+r'\s+tier\b',t,re.I)),None)
def aid(a):return ' '.join(txt(e) for e in a.getparent().xpath('.//span[contains(@class,"unit-code")]'))
def doc(a):
 p=a.get('href','')
 return BASE+p if re.fullmatch(r'/images/\d+[^/#?]*\.(?:pdf|zip|mp3)',p,re.I) else None
def parse(src):
 slug=src.strip('/').split('/')[-1]
 key=re.split(r'-[a-z]\d{3}',slug)[0]
 board='ocr'
 if key.endswith(('-a','-b')):
  board='ocr-'+key[-1];key=re.sub(r'^(gateway-science-suite-|twenty-first-century-science-suite-)','',key[:-2])
 elif key.startswith(('geography-','history-')):
  key,board=key.split('-')[:2];board='ocr-'+board
 key=f'gcse/{key}/{board}'
 page=BASE+src+'assessment/'; d=get(page); out=[]
 for h in d.xpath('//h4[contains(@class,"level-2")]'):
  section=h.get('id','')
  legacy='withdrawn-qualification' in section
  if not (legacy or 'question-papers-mark-schemes-and-reports' in section):continue
  m=re.fullmatch(r'(\d{4})\s*[-–]\s*(January|March|May|June|October|November)\s+series',txt(h),re.I)
  if not m or int(m[1])>2025:continue
  b=h.getnext()
  if b is None or b.tag!='div':continue
  for a in b.xpath('.//a[@href]'):
   label=txt(a); link=doc(a)
   if not (link and link.lower().endswith('.zip') and re.search(r'\bmodified papers\b',label,re.I)):continue
   year=int(m[1]); row=dict(year=year,session=f'{m[2].capitalize()} {year}',kind='past',group='Modified bundles',title=label,modificationLabel='Modified papers (ZIP bundle)',modified=True,questionPaper=link)
   if aid(a):row['code']=aid(a)
   if tier(label):row['variant']=tier(label)
   if legacy:row['legacy']=True
   out.append(row)
 for h in d.xpath('//h3[contains(@id,"sample-assessment-material") or contains(@id,"specimen-assessment") or contains(@id,"practice-paper")]'):
  cat='Practice' if 'practice-paper' in h.get('id','') else 'Specimen'
  b=h.getnext()
  if b is None or b.tag!='div':continue
  entries=[]
  for a in b.xpath('.//a[@href]'):
   label=txt(a); link=doc(a); code=aid(a)
   if not link or not re.search(r'\b[A-Z]\d{3}/\d{2}\b',code):continue
   if re.search(r'annotated|taster|rationale|guidance|candidate exemplar|grade boundar|teacher guide|answers commentary',label,re.I):continue
   typ='questionPaper'
   if re.search(r'\bmark\s*schemes?\b',label,re.I):typ='markScheme'
   elif re.search(r'\b(?:resource booklet|source booklet|source insert|insert|audio|transcript|data sheet|formulae? sheet|equation sheet)\b',label,re.I) or link.lower().endswith('.mp3'):typ='extra'
   if typ!='extra' and not link.lower().endswith('.pdf'):continue
   if typ=='questionPaper' and re.search(r'\b(?:composition brief|iterative design challenge|devising drama|food investigation|food preparation task|nea|non.examination assessment)\b',label,re.I):continue
   edition=re.search(r'\bfor (?:first|final)\b.+$',label,re.I)
   entries.append((typ,label,link,code,edition[0].lower() if edition else ''))
  for typ,label,link,code,edition in entries:
   if typ!='questionPaper':continue
   group=re.search(r'\b(Paper|Component|Unit)\s*(\d+[A-Z]?)',label,re.I)
   row=dict(year=0,session=cat,kind=cat.lower(),group=f'{group[1].title()} {group[2]}' if group else 'Specimen materials' if cat=='Specimen' else 'Practice materials',title=label,code=code,questionPaper=link)
   if tier(label):row['variant']=tier(label)
   if 'withdrawn' in h.get('id',''):row['legacy']=True
   auxiliary=[(k,l,u) for k,l,u,c,e in entries if k!='questionPaper' and code==c and edition==e]
   mark=[u for k,l,u in auxiliary if k=='markScheme']
   matching_questions=[1 for k,l,u,c,e in entries if k=='questionPaper' and code==c and edition==e]
   if len(mark)==1 and len(matching_questions)==1:row['markScheme']=mark[0]
   if len(matching_questions)==1:
    for k,l,u in auxiliary:
     if k=='extra':row.setdefault('extras',[]).append(dict(label=l,url=u))
   out.append(row)
 return key,dict(source=dict(label='OCR official assessment resources',url=page),papers=out)

def safe(s):
 try:return parse(s)
 except (OSError,ValueError,IndexError) as e:print('FAILED',s,repr(e),file=sys.stderr);return '',None
def check(u):
 for i in range(2):
  run=subprocess.run(['curl','-sSLI','--max-time','14','-o','/dev/null','-w','%{http_code} %{content_type} %{url_effective}',u],capture_output=True,text=True)
  t=run.stdout.split()
  if len(t)==3 and t[0]=='200' and urlsplit(t[2]).netloc in ('www.ocr.org.uk','ocr.org.uk') and (t[1]=='application/pdf' or 'zip' in t[1] or t[1].startswith('audio/') or t[1]=='application/octet-stream'):return u,True
  if t and t[0] in ('401','403','404'):break
 return u,False
index=get(BASE+'/qualifications/gcse/')
pages=sorted({x for x in index.xpath('//a/@href') if re.fullmatch(r'/qualifications/gcse/[-a-z0-9]+/',x)})
with ThreadPoolExecutor(max_workers=8) as ex:
 data={k:v for k,v in ex.map(safe,pages) if v and v['papers']}
def all_urls(p):
 return [p['questionPaper']]+([p['markScheme']] if 'markScheme' in p else [])+[x['url'] for x in p.get('extras',[])]
if '--catalogue-only' not in sys.argv:
 urls={u for v in data.values() for p in v['papers'] for u in all_urls(p)}
 with ThreadPoolExecutor(max_workers=12) as ex: ok={u for u,v in ex.map(check,sorted(urls)) if v}
 print('HEAD approved',len(ok),'of',len(urls),'links',file=sys.stderr)
 for k,v in list(data.items()):
  kept=[]
  for p in v['papers']:
   if p['questionPaper'] not in ok:continue
   if 'markScheme' in p and p['markScheme'] not in ok:del p['markScheme']
   if 'extras' in p:p['extras']=[x for x in p['extras'] if x['url'] in ok]
   kept.append(p)
  if kept:v['papers']=kept
  else:del data[k]
for k,v in data.items():
 p=v['papers']; print(k,len(p),sum(x.get('modified',False) for x in p),sum(x.get('legacy',False) for x in p),file=sys.stderr)
print(json.dumps(data,ensure_ascii=False))
