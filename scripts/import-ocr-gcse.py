"""Read GCSE assessment listings provided by Cambridge OCR."""
import sys, re, json
from urllib.parse import urljoin,urlsplit
from urllib.request import Request,urlopen
from concurrent.futures import ThreadPoolExecutor
from lxml import html
BASE='https://www.ocr.org.uk'

def get(url):
 for i in range(3):
  try:
   with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=15) as r:return html.fromstring(r.read())
  except OSError:
   if i==2:raise
def txt(e):return ' '.join(e.text_content().split())
def codes(s):
 s=re.sub(r'\s*/\s*','/',s.upper()); out=set()
 for prefix, tail in re.findall(r'([A-Z]\d{3})/(\d{1,2}[A-Z]?(?:/\d{1,2}[A-Z]?)*)',s):
  out.update(prefix+'/'+c.zfill(2) for c in tail.split('/'))
 return out
def parse(src):
 slug=src.strip('/').split('/')[-1]
 qual=re.findall(r'-[a-z]\d{3}',slug)[0][1:].upper()
 key=re.split(r'-[a-z]\d{3}',slug)[0]
 board='ocr'
 if key.endswith(('-a','-b')):
  board='ocr-'+key[-1]; key=re.sub(r'^(gateway-science-suite-|twenty-first-century-science-suite-)','',key[:-2])
 elif key.startswith(('geography-','history-')): key,board=key.split('-')[:2];board='ocr-'+board
 route=f'gcse/{key}/{board}'
 if len(sys.argv)>1 and route not in sys.argv[1:]:return route,None
 page=BASE+src+'assessment/'
 tree=get(page)
 out=[]; seen=set()
 for h in tree.xpath("//h4[contains(concat(' ',normalize-space(@class),' '),' level-2 ')]"):
  m=re.fullmatch(r'(\d{4})\s*[-–]\s*(\w+)\s+series',txt(h),re.I)
  if not m:continue
  series=h.get('id','')
  legacy='withdrawn-qualification' in series
  if not (legacy or 'question-papers-mark-schemes-and-reports' in series):continue
  year=int(m[1]); month=m[2].capitalize()
  if year>2025:continue
  body=h.getnext()
  if body is None or body.tag!='div':continue
  files=[]
  for a in body.xpath('.//li/a[@href]'):
   p=urlsplit(a.get('href')); link=urljoin(page,a.get('href'))
   if urlsplit(link).netloc not in ('www.ocr.org.uk','ocr.org.uk') or not re.search(r'^/images/\d+.*\.(?:pdf|zip|mp3)$',p.path,re.I):continue
   label=txt(a); low=label.lower()
   if re.search(r'modified|braille|enlarged|large print|screen reader',low):continue
   li=a.getparent()
   cs=codes(' '.join(map(txt,li.xpath('.//span[contains(@class,"unit-code")]'))) or label)
   tier=''
   for anc in li.iterancestors('div'):
    if 'level-3' in anc.get('class',''):
     prev=anc.getprevious()
     if prev is not None:
      tier=next((t for t in ('Foundation','Higher') if t.lower() in txt(prev).lower()),'')
     break
   if not tier:
    tier=next((t for t in ('Foundation','Higher') if t.lower()+' tier' in low),'')
   kind='extra'
   extra_re=r'insert|formula|resource booklet|data sheet|source booklet|source pack|audio|transcript|pre.release|advance information|reference sheet|reading booklet'
   if re.match(r'question paper\b',low) and not re.search(extra_re,low):kind='questionPaper'
   elif re.match(r'mark scheme\b',low):kind='markScheme'
   elif re.match(r"examiners?['’]?\s+reports?\b",low):kind='examinerReport'
   elif not re.search(extra_re,low):continue
   title=re.sub(r"^(?:question paper|mark scheme|examiners?['’]?\s+reports?)\s*[-–:]\s*",'',label,flags=re.I)
   files.append((kind,title,link,cs,tier))

  for kind,title,url,cs,tier in files:
   if kind!='questionPaper' or url in seen:continue
   if len(cs)!=1:continue
   code=next(iter(cs)); seen.add(url)
   if title.lower()=='question paper':title='Component '+code.split('/')[1]
   pm=re.search(r'\b(Paper|Component|Unit)\s+([0-9]+[A-Za-z]?)\b',title,re.I)
   group=f'{pm[1].title()} {pm[2]}' if pm else title
   row=dict(year=year,session=f'{month} {year}',group=group,title=title,code=code,questionPaper=url)
   if tier:row['variant']=tier
   if legacy:row['legacy']=True
   reports=[]
   for k,t,u,c,v in files:
    if k=='questionPaper' or (v and tier and v!=tier):continue
    if code not in c:continue
    if k=='extra':
     row.setdefault('extras',[])
     if not any(x['url']==u for x in row['extras']):row['extras'].append(dict(label=t,url=u))
    elif k=='examinerReport':reports.append((len(c),u,t))
    else:row[k]=u
   if reports:
    reports.sort()
    row['examinerReport']=reports[0][1]
    for _,u,t in reports[1:]:
     if u!=row['examinerReport']:row.setdefault('extras',[]).append(dict(label='Examiner report: '+t,url=u))
   if not legacy and code.startswith(qual+'/'):
    timing={'J247':(105,90),'J248':(105,90),'J249':(105,90),'J257':(105,90),'J258':(105,90),'J259':(105,90),'J250':(70,60),'J260':(105,75 if code.endswith(('/04','/08')) else 95),'J560':(90,100),'J277':(90,80)}.get(qual)
    if timing:row.update(durationMinutes=timing[0],maxMarks=timing[1])
   out.append(row)
 return route,dict(source={'label':'OCR official assessment resources','url':page},papers=out)
index=get(BASE+'/qualifications/gcse/')
pages=sorted({x for x in index.xpath('//a/@href') if re.fullmatch(r'/qualifications/gcse/[-a-z0-9]+/',x)})
out={}; errors=[]
def safe(src):
 try:return src,parse(src),None
 except (OSError, ValueError, IndexError) as e:return src,None,repr(e)
with ThreadPoolExecutor(max_workers=8) as ex:
 for src,result,error in ex.map(safe,pages):
  if error:errors.append((src,error));continue
  route,data=result
  if data is None:continue
  if data['papers']:out[route]=data
  rows=data['papers']
  print(route,len(rows),sum('markScheme' in p for p in rows),sum('examinerReport' in p for p in rows),sum(bool(p.get('extras')) for p in rows),sum(bool(p.get('legacy')) for p in rows),file=sys.stderr)
if errors:print('FAILED',errors,file=sys.stderr)
print(json.dumps(out,ensure_ascii=False))
