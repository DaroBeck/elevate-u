"""Read Cambridge International's public IGCSE and O Level assessment hubs."""
import sys,re,json,concurrent.futures as cf
from pathlib import Path
from collections import defaultdict
from urllib.parse import urljoin,urlsplit
from urllib.request import Request,urlopen
from lxml import html
B='https://www.cambridgeinternational.org'; R='/programmes-and-qualifications/'
def read(url):
 for i in range(2):
  try:
   with urlopen(Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=14) as r:return html.fromstring(r.read())
  except OSError as e:
   if getattr(e,'code',0)==404 or i:raise
def t(e):return re.sub(r'\s*\((?:PDF|MP3|ZIP|MP4|WAV|DOCX?),[^()]*\)\s*$','',' '.join(e.text_content().split()),flags=re.I).strip()
def slug(s):return re.sub(r'[^a-z0-9]+','-',s.lower().replace('(','').replace(')','').replace('&','and')).strip('-')
ALIASES={'french-foreign-language':'french','german-foreign-language':'german','japanese-foreign-language':'japanese','mathematics-additional':'additional-mathematics','science-combined':'combined-double-science','sciences-co-ordinated-double':'co-ordinated-sciences','sciences-co-ordinated':'co-ordinated-sciences','english-literature':'english-literature-in-english','english-first-language-us':'english-first-language','history-american-us':'history','mathematics-us':'mathematics','arabic':'arabic-foreign-language','english-core-as-a-second-language-egypt':'english-as-2nd-language','english-core-as-a-second-language':'english-as-2nd-language','greek-first-language':'greek-as-a-first-language','spanish':'spanish-foreign-language','italian':'italian-foreign-language'}
def index(level):
 name='cambridge-'+level; out={}
 for a in read(B+R+'cambridge-upper-secondary/'+name+'/subjects/').xpath('//a[@href]'):
  u=a.get('href',''); label=t(a)
  if not re.fullmatch(R+name+r'-[a-z0-9-]+/',u):continue
  m=re.search(r'(?<!\d)(\d{4})(?!\d)',label)
  if not m:continue
  code=m[1]; title=re.sub(r'\s*[-–]?\s*\(?'+code+r'\)?.*$','',label).strip();k=slug(re.sub(r'\s*\(9\s*[-–]\s*1\)','',title))
  if k.startswith('english-as-a-second-language-'):k='english-as-2nd-language'
  if level=='igcse':k=ALIASES.get(k,k)
  else:k={'mathematics-additional':'additional-mathematics','science-combined':'combined-science'}.get(k,k)
  out.setdefault(code,(k,B+u+'past-papers/',label))
 if level=='igcse':
  out['0475']=('english-literature-in-english',B+R+'english-literature-0475/past-papers/','Literature in English')
  extra={'0476':('english-literature-in-english','english-literature-in-english-0476'),'0486':('english-literature-in-english','english-literature-0486'),'0503':('dutch-first-language','dutch-first-language-0503'),'0515':('dutch-foreign-language','dutch-foreign-language-0515'),'0540':('portuguese-foreign-language','portuguese-foreign-language-0540'),'0447':('india-studies','india-studies-0447')}
 else:extra={'5038':('agriculture','agriculture-5038'),'2055':('hinduism','hinduism-2055'),'7096':('travel-and-tourism','travel-and-tourism-7096')}
 for code,(k,end) in extra.items():out.setdefault(code,(k,B+R+name+'-'+end+'/past-papers/',k))
 return out
EXTRAS=r'transcript|insert|audio|recording|source booklet|source material|formula|data booklet|resource|teacher.?[s]? notes|instructions for (?:teachers|examiners)|pre-release|pre release|answer booklet'
def part(s):
 m=re.search(r'\b(?:paper|component|unit)\s*(\d{1,2}[a-z]?)\b',s,re.I) or re.search(r'\b(\d{1,2}[a-z]?)\s+(?:question paper|mark scheme)\b',s,re.I)
 return m[1].lstrip('0').upper() if m else ''
def date(label,url):
 fn=urlsplit(url).path.rsplit('/',1)[-1];fn=re.sub(r'^\d+-','',fn).replace('-',' ').replace('_',' ');probe=label+' '+fn
 years=re.findall(r'\b(?:19\d{2}|20[0-3]\d)\b',label) or re.findall(r'\b(?:19\d{2}|20[0-3]\d)\b',fn)
 y=int(years[0]) if years else 0
 for kind in ('Specimen','Practice','Sample'):
  if re.search(r'\b'+kind+r'\b',probe,re.I):return y,kind
 month=re.search(r'\b(January|February|March|April|May|June|July|August|September|October|November|December)\b',label,re.I) or re.search(r'\b(January|February|March|April|May|June|July|August|September|October|November|December)\b',fn,re.I)
 return (y,month[0].title()) if month and y and y<=2026 else None
def docs(src):
 out={}
 for a in read(src).xpath('//a[@href]'):
  label=t(a);u=urljoin(src,a.get('href')); p=urlsplit(u)
  if p.hostname!='www.cambridgeinternational.org' or not re.match(r'^/images/\d+.*\.(?:pdf|mp3|zip|wav)$',p.path,re.I):continue
  if re.search(r'confidential|updates? notice|protected|grade thresholds?|example candidate response',label,re.I):continue
  when=date(label,u)
  if when is None:continue
  low=label.lower(); cp=part(label) or part(p.path.replace('-',' ').replace('_',' '));s=re.search(r'\bset\s+([a-z0-9]+)\b',low);s=s[1].upper() if s else ''
  if re.search(r'\bmark\s?scheme\b|\bmarking instructions\b',low):kind='ms'
  elif re.search(r'examiner.?s?\s+report',low):kind='er'
  elif re.search(EXTRAS,low,re.I):kind='extra'
  elif re.search(r'question paper|(?:specimen|sample|practice).*(?:paper|component)|role[ -]play|candidate cards|externally set',low):kind='qp'
  else:continue
  if not cp and kind in ('ms','qp'):continue
  modified=bool(re.search(r'\b(?:modified|braille|large print|enlarged)\b',low))
  out.setdefault(u,(when,cp,s,modified,kind,label,u))
 return list(out.values())

MOD=[
 ('igcse','chemistry','0620/41',75,'665452-0620-chemistry-question-paper-04-visually-impaired.pdf',''),
 ('igcse','computer-science','0478/21',105,'665446-0478-computer-science-question-paper-2-visually-impaired.pdf',''),
 ('igcse','design-and-technology','0445/42',None,'665442-0445-design-and-technology-question-paper-04-visually-impaired.pdf','665443-0445-design-and-technology-insert-paper-04-visually-impaired.pdf'),
 ('igcse','mathematics','0580/31',120,'665448-0580-mathematics-question-paper-03-visually-impaired.pdf','665449-0580-mathematics-insert-paper-03-visually-impaired.pdf'),
 ('igcse','economics','0455/22',135,'665444-0455-economics-question-paper-02-modified-language.pdf',''),
 ('igcse','geography','0976/42',90,'665455-0976-geography-question-paper-04-modified-language.pdf',''),
 ('igcse','mathematics','0626/05',120,'665453-0626-mathematics-question-paper-05-modified-language.pdf',''),
 ('igcse','sociology','0495/12',120,'665447-0495-sociology-question-paper-1-modified-language.pdf',''),
 ('o-level','additional-mathematics','4037/12',120,'665466-4037-additional-mathematics-question-paper-01-visually-impaired.pdf',''),
 ('o-level','biology','5090/22',105,'665468-5090-biology-question-paper-02-visually-impaired.pdf',''),
 ('o-level','english-language','1123/22',105,'665457-1123-english-language-question-paper-02-visually-impaired.pdf','665458-1123-english-language-insert-paper-02-visually-impaired.pdf'),
 ('o-level','physics','5054/22',105,'665467-5054-physics-question-paper-02-visually-impaired.pdf',''),
 ('o-level','mathematics-syllabus-d','4024/12',120,'665465-4024-mathematics-question-paper-01-visually-impaired.pdf','665514-mathematics-syllabus-d-insert-4024.pdf'),
 ('o-level','computer-science','2210/12',105,'665461-2210-computer-science-question-paper-01-modified-language.pdf',''),
 ('o-level','computer-science','2210/22',105,'665462-2210-computer-science-question-paper-02-modified-language.pdf',''),
 ('o-level','geography','2217/22',135,'665464-2217-geography-question-paper-02-modified-language.pdf','665463-2217-geography-insert-paper-02-modified-language.pdf')]

def parse(x):
 level,code,key,src,label=x; v='9–1' if re.search(r'\b9\s*[-–]\s*1\b',label) else 'US' if re.search(r'\bUS\b',label) else ''
 if code in ('0510','0993'):v=('9–1 · ' if v else '')+'Speaking endorsement'
 if code in ('0511','0991'):v=('9–1 · ' if v else '')+'Count-in speaking'
 if code=='0465':v='Core · Egypt'
 table=docs(src);out=[]
 for when,cp,s,m,k,label,u in table:
  if k!='qp':continue
  y,series=when; sample=series in ('Specimen','Sample','Practice'); session=f'{series} {y}' if not sample else series+(f' ({y})' if y else '')+(f' · Set {s}' if s else '')
  row=dict(year=y,kind=series.lower() if sample else 'past',session=session,group='Paper '+cp[0],title=label,code=f'{code}/{cp.zfill(2) if cp.isdigit() else cp}',questionPaper=u)
  if v:row['variant']=v
  if m:row['modified']=True
  if code in ('0447','0503','0515','0540','0486','0476','5038','2055','7096'):row['legacy']=True
  if level=='igcse':
   codes={'0610','0970','0620','0971','0625','0972','0653','0654','0973','0580','0980','0444'}
   levels={'1':'Core','2':'Extended','3':'Core','4':'Extended'}
   if code in codes and cp[0] in levels:
    core=levels[cp[0]]
    row['variant']=f'{v} · {core}' if v else core
  rel=[f for f in table if f[0]==when and (f[1]==cp or (f[4]=='er' and not f[1])) and f[2]==s]
  ms=next((f[6] for f in rel if f[4]=='ms' and f[3]==m),None); er=next((f[6] for f in rel if f[4]=='er'),None)
  if ms:row['markScheme']=ms
  if er:row['examinerReport']=er
  extras=[{'label':f[5],'url':f[6]} for f in rel if f[4]=='extra' and f[3]==m]
  if extras:row['extras']=extras
  out.append(row)
 return out

def run():
 target=json.loads(Path(sys.argv[1]).read_text());dest=Path(sys.argv[2]);
 for level in ('igcse','o-level'):
  routes={k for k in target if k.startswith(level+'/') and k.endswith('/cambridge') and '/other-subjects/' not in k}
  todo=[(level,code,key,src,label) for code,(key,src,label) in sorted(index(level).items()) if f'{level}/{key}/cambridge' in routes]
  def one(x):
   try:return x,parse(x),None
   except (OSError,ValueError) as e:return x,[],str(e)
  rows=defaultdict(list);sources={};errs=[]
  with cf.ThreadPoolExecutor(max_workers=10) as pool:
   for x,papers,err in pool.map(one,todo):
    _,code,key,src,label=x;route=f'{level}/{key}/cambridge'
    if err:errs.append((code,route,err));continue
    if papers:rows[route]+=papers;sources.setdefault(route,{'label':'Cambridge public assessment resources','url':src})
  for le,key,code,mins,doc,insert in MOD:
   route=f'{le}/{key}/cambridge'
   if le!=level or route not in routes:continue
   x,cp=code.split('/');gr='Paper '+(cp[0] if cp[0]!='0' else cp[1]);name='Enlarged print' if 'visually-impaired' in doc else 'Modified carrier language'
   p=dict(year=2018,session='June 2018',group=gr,title=gr,code=code,questionPaper=B+'/Images/'+doc,legacy=True,modified=True,modificationLabel=name)
   if mins:p['durationMinutes']=mins
   if insert:p['extras']=[{'label':'Modified insert','url':B+'/Images/'+insert}]
   if x in ('0626','0976'):p['variant']='9–1'
   if x=='0580':p['variant']='Core'
   if x=='0626':p['variant']='9–1 · Core'
   if x=='0620':p['variant']='Extended'
   rows[route].append(p)
  result={}
  for route,papers in sorted(rows.items()):
   unique={r['questionPaper']:r for r in papers}; papers=list(unique.values())
   if level=='igcse' and any('9–1' in p.get('variant','') for p in papers):
    for p in papers:
     v=p.get('variant','')
     if not v or v in ('Core','Extended'):p['variant']='A*–G'+(' · '+v if v else '')
   data={'papers':papers};data['source']=sources.get(route,{'label':'Cambridge qualifications catalogue','url':B+R+'cambridge-upper-secondary/cambridge-'+level+'/subjects/'})
   result[route]=data
  print('TOTAL',level,len(result),len(routes),sum(len(x['papers']) for x in result.values()),file=sys.stderr,flush=True)
  print('MISSING',sorted(routes-set(result)),'ERRORS',errs,file=sys.stderr,flush=True)
  (dest/f'elevate-cambridge-{level}.json').write_text(json.dumps(result,ensure_ascii=False))
if __name__=='__main__':run()
