"""Collect publicly released Pearson AS, A and International A Level papers."""
import concurrent.futures as cf,html,json,os,re,subprocess,sys
from urllib.request import Request,urlopen
from urllib.parse import quote,unquote,urlencode,urlparse
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
P='https://qualifications.pearson.com';OUT=Path(os.environ.get('PEARSON_OUT','/tmp'));VER=os.getenv('VERIFY','1')!='0';MODE=sys.argv[1] if len(sys.argv)>1 else 'both'
UK='art-and-design:2015 biology-a:2015 biology-b:2015 business:2015 chemistry:2015 chinese:2017 design-technology-product-design:2017 drama-and-theatre:2016 economics-a:2015 economics-b:2015 english-language:2015 english-language-and-literature:2015 english-literature:2015 french:2016 geography:2016 german:2016 history:2015 history-of-art:2017 italian:2017 japanese:2018 mathematics:2017 music:2016 music-technology:2017 physical-education:2016 physics:2015 politics:2017 portuguese:2018 psychology:2015 russian:2017 spanish:2016 statistics:2017 turkish:2018'
IAL='accounting:2015 arabic:2016 biology:2018 business:2018 chemistry:2018 economics:2018 english-language:2015 english-literature:2015 french:2016 geography:2016 german:2016 greek:2016 history:2015 information-technology:2018 law:2015 mathematics:2018 physics:2018 psychology:2015 spanish:2016'
R=json.loads(subprocess.check_output(['node','--disable-warning=MODULE_TYPELESS_PACKAGE_JSON','--input-type=module','-e',"import * as s from './src/lib/subjects.ts'; let l=['as-level','a-level']; console.log(JSON.stringify(Object.fromEntries(l.map(k=>[k,s.allSubjectsForLevel(k).flatMap(n=>s.examBoardsFor(k,n).map(b=>s.slugify(n)+'/'+b.code).filter(v=>v.includes('/edexcel')))]))));"],text=True))
def req(u,hd=None,n=None):
 for i in range(2):
  try:
   with urlopen(Request(u,headers=hd or {}),timeout=17) as r:
    if urlparse(u).hostname!=urlparse(r.geturl()).hostname:raise ValueError('unexpected redirect')
    return r.read() if n is None else r.read(n)
  except (OSError,ValueError):
   if i==1:raise
seed=req(P+'/en/qualifications/edexcel-a-levels/mathematics-2017.coursematerials.html').decode(errors='ignore')
a,k,x=[html.unescape(re.search(r'value="([^"]+)" class="algolia'+f,seed)[1]) for f in ('AppId','APIKey','IndexName')]
HEAD={'X-Algolia-Application-Id':a,'X-Algolia-API-Key':k,'Origin':P,'Referer':P+'/'}
cat=lambda v:'category:'+json.dumps('Pearson-UK:'+v)
def facet(h,key):return [v.split('/')[-1] for v in h.get('category',[]) if v.startswith('Pearson-UK:'+key+'/')]
def search(f):
 out=[]
 for page in range(25):
  u=f'https://{a}-dsn.algolia.net/1/indexes/{x}?'+urlencode(dict(query='',filters=f,page=page,hitsPerPage=500,attributesToHighlight='',attributesToRetrieve='url,title,category,description,gating,datecreated'))
  j=json.loads(req(u,HEAD));out+=j['hits']
  if page+1 >= j['nbPages']:return j['nbHits'],out
 return len(out),out
T={'question-paper':'questionPaper','question-papers':'questionPaper','mark-scheme':'markScheme','examiner-report':'examinerReport','examiners-report':'examinerReport','insert':'Insert','booklet':'Booklet','resource-booklet':'Resource booklet','source-booklet':'Source booklet','listening-examinations-mp3':'Listening audio','transcript':'Transcript','formulae-sheet':'Formulae sheet','audio':'Listening audio','specification':'spec','sample-assessment-material':'sam'}
M={'WMA11':'P1','WMA12':'P2','WMA13':'P3','WMA14':'P4','WMA01':'C12','WMA02':'C34','WFM01':'FP1','WFM02':'FP2','WFM03':'FP3','WME01':'M1','WME02':'M2','WME03':'M3','WST01':'S1','WST02':'S2','WST03':'S3','WDM11':'D1','WDM01':'D1'}
MOD={'accounting':'WAC','arabic':'WAA','biology':'WBI','business':'WBS','chemistry':'WCH','economics':'WEC','english-language':'WEN','english-literature':'WET','french':'WFR','geography':'WGE','german':'WGN','greek':'WGK','history':'WHI','information-technology':'WIT','physics':'WPH','psychology':'WPS','spanish':'WSP'}
MONTHS='January February March May June July Summer October November December'.split()
def public(h,mode):
 u=unquote(h.get('url','')); lo=u.lower().replace('-',' '); prefix='/content/dam/pdf/'
 if h.get('gating') or not lo.startswith(tuple(prefix+v+'/' for v in (('a level','as level','as and a level') if mode=='uk' else ('international advanced level','international as level')))):return
 if '/secure/' not in lo and lo.endswith(('.pdf','.zip','.mp3','.wav')):return P+quote(u,safe='/%._()-')
def ident(mode,route,name):
 sub=route.split('/')[0]
 if mode=='uk':
  for c,n in re.findall(r'(?<![a-z0-9])([89][a-z]{2}[0-9])[-_ ]([0-9][a-z0-9]{0,4})(?=[-_ .])',name,re.I):
   c=c.upper();n=n.upper().lstrip('0');wanted={'biology/edexcel-a':'BN','biology/edexcel-b':'BI','economics/edexcel-a':'EC','economics/edexcel-b':'EB','mathematics/edexcel':'MA','further-mathematics/edexcel':'FM'}.get(route)
   if n and n[0] in '123456' and (not wanted or c[1:3]==wanted):return 'as-level' if c[0]=='8' else 'a-level',c+'/'+n,'Paper '+n[0],False
  return
 if sub=='law':
  q=re.search(r'\bYLA1[-_ ]0?([12])(?=[-_ .])',name,re.I)
  if q:return 'a-level','YLA1/0'+q[1],'Paper '+q[1],False
 for c in re.findall(r'(?<![a-z0-9])(W[a-z]{2}\d\d)(?=[-_ .])',name,re.I):
  c=c.upper()
  if sub in ('mathematics','further-mathematics'):
   a,b=({'P1','P2','C12','M1','S1','D1'},{'P3','P4','C34','M2','S2'}) if sub=='mathematics' else ({'FP1','M1','S1','D1'},{'FP2','FP3','M2','M3','S2','S3'})
   u=M.get(c)
   if u in a|b:return 'as-level' if u in a else 'a-level',c+'/01',u,c in ('WMA01','WMA02','WDM01')
  if c[:3]!=MOD.get(sub):continue
  n=int(c[-1]);limit=1 if sub in ('accounting','arabic','greek') else 3 if sub in ('biology','chemistry','physics') else 2
  if 1<=n<=6:return 'as-level' if n<=limit else 'a-level',c+'/01','Unit '+str(n),c[-2]=='0' and sub in ('biology','chemistry','physics','business','economics')
@lru_cache(maxsize=None)
def list_course(mode,slug):
 base=P+'/en/qualifications/edexcel-'+('a-levels' if mode=='uk' else 'international-advanced-levels')+'/'+slug
 page=base+'.coursematerials.html';t=req(page).decode(errors='ignore')
 tags={html.unescape(v)[11:] for v in re.findall(r'name="filterQuery" value="category:(Pearson-UK:Specification-Code/[^"]+)"',t) if not v.rsplit('/',1)[-1].isdigit()}
 assert tags,(slug,'no issuer course tags')
 q='type:"dam:Asset" AND ('+' OR '.join(cat(z) for z in sorted(tags))+')'
 types='Question-paper Question-papers Mark-scheme Examiner-report Sample-assessment-material Specification Insert Booklet Resource-booklet Source-booklet Listening-Examinations-MP3 Transcript Formulae-sheet Audio'.split()
 q+=' AND ('+' OR '.join(cat('Document-Type/'+z) for z in types)+')'
 hits,d=search(q)
 if hits>len(d):
  for y in range(2008,2026,2):
   _,extra=search(q+' AND ('+' OR '.join(cat('Exam-Series/'+m+'-'+str(j)) for m in MONTHS for j in [y,y+1])+')');d+=extra
 return page,base+'.html',d
def collect(mode,route,slug):
 page,land,docs=list_course(mode,slug); sub=route.split('/')[0]; graphs=defaultdict(dict); rawspec=[]
 for h in docs:
  u=public(h,mode); ts=h.get('title',''); kind=next((T[z.lower()] for z in facet(h,'Document-Type') if z.lower() in T),None)
  if not u or not kind:continue
  fn=unquote(u).split('/')[-1]
  if kind=='spec':
   if not re.search(r'draft|amendment|errata|guidance|mapping|guide|summary of changes',ts+' '+fn,re.I):rawspec.append((str(h.get('datecreated') or ''),ts,fn,u))
   continue
  if kind=='sam' or re.search(r'modified|braille|shadow|practice|exemplar|worked.solution|mock.paper|training|randomisation|advance information|coursework',ts+' '+fn,re.I):continue
  if kind in ('questionPaper','markScheme','examinerReport') and not fn.lower().endswith('.pdf'):continue
  sess=facet(h,'Exam-Series')
  if any(re.search(r'20(?:26|27|28|29|3[0-9])',m) for m in sess):continue
  dates=set()
  for dt in sess:
   m=re.fullmatch(r'([a-z]+)[- ](20\d\d)',dt,re.I)
   if m and m[1].title() in MONTHS and 2008<=int(m[2])<=2025:dates.add((int(m[2]),('June' if m[1].title()=='Summer' else m[1].title())+' '+m[2]))
  z=ident(mode,route,fn)
  if z and len(dates)==1 and route in R[z[0]]:graphs[(z,next(iter(dates)))].setdefault(kind,u)
 ans={};sp={}
 for level in R:
  if route not in R[level] or (sub=='law' and mode=='ial' and level=='as-level'):continue
  section=level+'/'+route; ans[section]={'source':{'label':'Pearson Edexcel assessment resources','url':page},'papers':[]}
  c=[]
  for rank,t,fn,u in rawspec:
   asdoc=bool(re.search(r'\bAS(?:[ -]?Level)?\b|\b8[a-z]{2}0\b',t+' '+fn,re.I)); alevel=bool(re.search(r'\bA[ -]?Level\b|\b9[a-z]{2}0\b',t+' '+fn,re.I))
   if mode=='uk' and sub in ('mathematics','further-mathematics') and (bool(re.search(r'further|[89]fm0',t+' '+fn,re.I))!=(sub=='further-mathematics')):continue
   if mode=='uk' and ((level=='as-level' and not asdoc) or (level=='a-level' and asdoc and not alevel)):continue
   c.append((rank,u))
  sp[section]=[{'label':'Pearson Edexcel specification','url':max(c)[1] if c else land}]
 for ((lev,code,g,old),(y,s)),d in graphs.items():
  if 'questionPaper' not in d:continue
  title=g+(' · '+code.split('/')[1] if mode=='uk' and code.split('/')[1]!=g[-1] else '')
  p=dict(year=y,session=s,code=code,group=g,title=title,kind='past',legacy=old)
  p.update({f:d[f] for f in ('questionPaper','markScheme','examinerReport') if f in d})
  e=[{'label':f,'url':v} for f,v in d.items() if f not in ('questionPaper','markScheme','examinerReport')]
  if e:p['extras']=e
  ans[lev+'/'+route]['papers'].append(p)
 return ans,sp
def ok(u):
 try:
  b=req(u,{'Range':'bytes=0-15'},16)
  return b.startswith(b'%PDF-') if u.lower().endswith('.pdf') else b.startswith((b'PK',b'ID3',bytes([255]),b'RIFF'))
 except (OSError,ValueError):return False
def verify(ans,sp,pool):
 urls={u for v in ans.values() for r in v['papers'] for u in [r.get(k) for k in ('questionPaper','markScheme','examinerReport')]+[x['url'] for x in r.get('extras',[])] if u}; urls|={x[0]['url'] for x in sp.values() if x[0]['url'].lower().endswith('.pdf')};ul=sorted(urls)
 good=dict(zip(ul,pool.map(ok,ul))) if VER else {u:True for u in ul}
 for k,v in ans.items():
  v['papers']=[p for p in v['papers'] if good[p['questionPaper']]]
  for p in v['papers']:
   for f in ('markScheme','examinerReport'):
    if p.get(f) and not good[p[f]]:p.pop(f)
   if 'extras' in p:p['extras']=[x for x in p['extras'] if good[x['url']]]
  v['papers'].sort(key=lambda p:(-p['year'],p['session'],p['group'],p['code']))
  if sp[k][0]['url'].endswith('.pdf') and not good[sp[k][0]['url']]:sp[k][0]['url']=v['source']['url'].replace('.coursematerials.html','.html')
 return ans,sp
def put(k,d):
 p=OUT/(k+'.json');tmp=p.with_suffix('.tmp');tmp.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n');tmp.rename(p)
def main(mode,setup):
 full={};specs={};pfx='elevate-alevel-edexcel'+('-ial' if mode=='ial' else '')
 keys=dict(s.split(':') for s in setup.split()); jobs=[]
 for n,y in keys.items():
  slug=n+'-'+y;sub={'design-technology-product-design':'design-and-technology'}.get(n,n)
  if mode=='uk' and n in ('biology-a','biology-b','economics-a','economics-b'):
   q,v=n.rsplit('-',1);route=q+'/edexcel-'+v
  else:route=sub+('/edexcel' if mode=='uk' else '/edexcel-ial')
  jobs.append((route,slug))
  if n=='mathematics':jobs.append(('further-mathematics/'+route.split('/')[1],slug))
 with cf.ThreadPoolExecutor(9) as teams,cf.ThreadPoolExecutor(17) as checks:
  futures={teams.submit(collect,mode,route,slug):route for route,slug in jobs}
  for done in cf.as_completed(futures):
   try:data,ss=verify(*done.result(),checks)
   except (ValueError,OSError,KeyError,AssertionError) as e:print('Failed',futures[done],str(e),flush=True);continue
   print(mode,[(k,len(v['papers'])) for k,v in data.items()],flush=True)
   full.update({k:v for k,v in data.items() if v['papers']});specs.update(ss);put(pfx,full);put(pfx+'-specs',specs)
if MODE in ('uk','both'):main('uk',UK)
if MODE in ('ial','both'):main('ial',IAL)
