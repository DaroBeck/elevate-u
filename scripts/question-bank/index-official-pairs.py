"""Extract bibliographic locators from paired public official papers, never exam text."""
import re,json, pathlib,collections,urllib.request,urllib.parse,concurrent.futures as cf,threading,subprocess,os,sys
D=json.load(open(os.environ.get('QUESTION_BANK_INVENTORY','/tmp/elevateu-question-bank-inventory.json')))
root=pathlib.Path(os.environ.get('QUESTION_BANK_OUTPUT','/tmp/elevateu-question-bank-pairs'));root.mkdir(parents=True,exist_ok=True)
hosts={'aqa.org.uk','ocr.org.uk','pearson.com','cambridgeinternational.org','wjec.co.uk','eduqas.co.uk','ccea.org.uk','oxfordaqa.com','collegeboard.org','ibo.org','cbac.co.uk'}
def allowed(u):
 x=urllib.parse.urlsplit(u);h=x.hostname or ''
 return x.scheme=='https' and not x.username and not x.password and not x.query and not re.search(r'/secure/|/download-secure/',x.path,re.I) and any(h==d or h.endswith('.'+d) for d in hosts)
def strip(u):return urllib.parse.urldefrag(u).url
locks=collections.defaultdict(lambda:threading.BoundedSemaphore(5))
def src(u):
 if not allowed(u):return None
 try:
  with locks[urllib.parse.urlsplit(u).hostname]:
   with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (ElevateU public exam-paper index)'}),timeout=7) as r:
    if not allowed(r.geturl()):return
    b=r.read(12*1024*1024+1)
  if not b.startswith(b'%PDF-') or len(b)>12*1024*1024:return
  data=subprocess.run(['pdftotext','-layout','-','-'],input=b,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=16)
  if data.returncode or len(data.stdout)<500:return
  return data.stdout.decode(errors='replace').split('\f')
 except Exception:return
def norm(s):return re.sub('[^a-z0-9]','',s.lower())
def matches_year(pages,y):
 return str(y) in ' '.join(pages[:3]) or re.search(r'(?:Jun|Nov|Jan|May)\s*'+str(y%100)+r'\b',' '.join(pages[:4]),re.I)
def identify(q,m,p,urls):
 code=norm(p['c'])
 if len(code)<4:return False
 variants={code}
 if (component:=re.fullmatch(r'([A-Z0-9]+)/(0?)([1-9])([A-Z]*)',p['c'].upper())):
  spec,zero,num,suffix=component.groups()
  variants.update({norm(spec+'0'+num+suffix),norm(spec+num+suffix)})
 qhead=' '.join(q[:4]);mhead=' '.join(m[:4])
 code_q=any(c in norm(qhead) for c in variants)
 code_m=any(c in norm(mhead) for c in variants)
 if not (matches_year(q,p['y']) and matches_year(m,p['y'])):return False
 if not code_q and 'qualifications.pearson.com' in urls[0]:
  code_q=any(c in norm(urllib.parse.unquote(urls[0]).rsplit('/',1)[-1]) for c in variants)
 if not code_m and 'qualifications.pearson.com' in urls[1]:
  code_m=any(c in norm(urllib.parse.unquote(urls[1]).rsplit('/',1)[-1]) for c in variants)
 if not (code_q and code_m):return False
 if not re.search(r'mark\s*(?:ing\s+)?scheme|mark\s*scheme\s*\(results\)',mhead,re.I):return False
 return True

aqa_q=re.compile(r'(?m)^[ \t]*(0)\s*(\d)\s*\.\s*(\d{1,2})[ \t]+(?=\S)')
aqa_m=re.compile(r'(?m)^[ \t]*(\d{2}\.\d{1,2})[ \t]+(?=\S)')
marks=re.compile(r'\[(\d{1,2})\s*marks?\]',re.I)
any_codes=re.compile(r'\b[234]\.[1-9](?:\.\d+){1,3}\b')
def paged(pages,pattern):
 alltext='';hits=[]
 for pg,p in enumerate(pages,1):
  for m in pattern.finditer(p):hits.append((pg,len(alltext)+m.start(),m.groups()))
  alltext+=p+'\n'
 return alltext,hits

def parse_aqa(q,m):
 mq,ms=paged(m,aqa_m); byms={}
 for i,(pg,at,g) in enumerate(ms):
  chunk=mq[at:ms[i+1][1] if i+1<len(ms) else len(mq)]
  byms.setdefault(g[0],(pg,sorted(set(any_codes.findall(chunk)))))
 raw,hits=paged(q,aqa_q); context={}
 for pg,p in enumerate(q,1):
  for match in re.finditer(r'(?m)^ *0 *(\d) {3,}(?!\.)\S',p):
   context.setdefault('0'+match[1],pg)
 out=[]; used=set()
 for i,(pg,at,g) in enumerate(hits):
  prefix=''.join(g[:2]); ref=prefix+'.'+g[2]
  if ref in used or ref not in byms:continue
  segment=raw[at:hits[i+1][1] if i+1<len(hits) else len(raw)]
  n=marks.findall(segment)
  if len(n)!=1 or not 1<=int(n[0])<=40:continue
  ms_pg,codes=byms[ref]
  context.setdefault(prefix,pg)
  kind,skills=classify(segment)
  out.append(dict(ref=ref,questionPage=pg,schemePage=ms_pg,contextPage=min(context[prefix],pg),marks=int(n[0]),format=kind,skills=skills,codes=codes))
  used.add(ref)
 return out

pearson_total=re.compile(r'(?i)total\s+for\s+question\s+(\d{1,2})\s+is\s+(\d{1,2})\s+marks?')
head=re.compile(r'(?m)^[ \t]{0,15}(\d{1,2})([.)]?)[ \t]{1,}(?=[(A-Za-z0-9])')
def scheme_blocks(m):
 # Locate item rows only inside a mark table, or explicitly titled question sections.
 out={}
 for pg,page in enumerate(m,1):
  if pg==1:continue
  lines=page.splitlines()
  is_grid=bool(re.search(r'(?im)^\s*Question\s+(?:Number\s+)?(?:Scheme|Answer|Working|Guidance|[Mm]ark)|\bQuestion\s{2,}.*(?:Marks?|Answer)|\bAnswer\s{2,}Mark',page))
  if not is_grid and len(lines)<7:continue
  for l in lines:
   h=re.match(r'^\s*Question\s+(\d{1,2})(?:\s*\([a-z]\))?\s*$',l,re.I)
   h=h or (re.match(r'^\s{0,16}(\d{1,2})(?:\s*\([a-z]\))?[ \t]{2,}\S',l) if is_grid else None)
   if h:out.setdefault(int(h[1]),pg)
 return out

def classify(text):
 skills=[]
 if re.search(r'\b(?:calculate|work out|evaluate)\b',text,re.I):skills.append('calculation')
 if re.search(r'\b(?:experiment|investigation)\b',text,re.I) and re.search(r'\b(?:method|apparatus|variable|results|measure)\b',text,re.I):skills.append('practical')
 if re.search(r'\b(?:interpret|plot|draw|use|compare|read)\b[^.\n]{0,40}\b(?:graph|table|data)\b',text,re.I):skills.append('data-interpretation')
 if re.search(r'\b(?:study|using|from)\b[^.\n]{0,25}\bsource\s+[A-Z]',text,re.I):skills.append('source-analysis')
 kind='multiple-choice' if re.search(r'(tick|select|choose)[^.\n]{0,25}\b(?:one|two|three)\s+(?:box|answer|responses?)',text,re.I) else 'structured'
 return kind,skills

def parse_totals(q,m):
 raw,hits=paged(q,head); blocks=scheme_blocks(m);out=[];prev=0
 # Some papers use individually printed question totals; do not infer a mark
 # from margin numbers, matrix entries, or question-paper pagination.
 for pg,p in enumerate(q,1):
  start=sum(len(t)+1 for t in q[:pg-1]); 
  for mark in pearson_total.finditer(p):
   at=start+mark.start(); n=int(mark[1]); weight=int(mark[2])
   anchors=[(s,i) for s,i,g in hits if prev <= i < at and int(g[0])==n]
   if not anchors or n not in blocks or not 1<=weight<=50:
    prev=at;continue
   startpg,i=anchors[0]; kind,skills=classify(raw[i:at])
   out.append(dict(ref=f'{n:02}',questionPage=startpg,contextPage=startpg,schemePage=blocks[n],marks=weight,format=kind,skills=skills,codes=[]))
   prev=at
 return out

def parse_tables(q,m):
 raw,hits=paged(q,head)
 last=0; starts=[]
 for pg,at,g in hits:
  n=int(g[0])
  if pg<=1 or n!=last+1:continue
  # Whole-question anchors are normally followed by a lettered subpart;
  # plain numbered starters may instead end the number with punctuation.
  line=raw[at:raw.find('\n',at)]
  if not (g[1] or re.match(r'^\s*\d{1,2} +\([a-h]\)',line) or len(line.strip())>18):continue
  starts.append((n,pg,at));last=n
 blocks=scheme_blocks(m);out=[]
 for i,(n,pg,at) in enumerate(starts):
  if n not in blocks:continue
  end=starts[i+1][2] if i+1<len(starts) else len(raw)
  text=raw[at:end]
  # The final question is accepted too, but attachments/blank pages do not
  # contribute marks: only trailing brackets on actual item lines do.
  if len(text)>15500:continue
  ns=re.findall(r'(?m)\[(\d{1,2})\s*(?:marks?)?\][ \t]*$',text,re.I)
  if not ns or any(int(v)>25 for v in ns):continue
  weight=sum(map(int,ns))
  if not 1<=weight<=45:continue
  kind,skills=classify(text)
  out.append(dict(ref=f'{n:02}',questionPage=pg,contextPage=pg,schemePage=blocks[n],marks=weight,format=kind,skills=skills,codes=[]))
 # Without a printed total, only accept this parser when consecutive printed
 # question anchors agree with the mark-scheme table for at least three rows.
 return out if len(out)>=3 and [int(x['ref']) for x in out[:3]]==[1,2,3] else []

choice_row=re.compile(r"(?m)^ *([1-9]\d?) +([A-D]) +1(?: +|$)")
def parse_cambridge_choices(q,m):
 if not re.search(r'multiple[ -]choice',' '.join(q[:2]),re.I):return []
 # The objective mark scheme must enumerate the same complete list as the QP.
 # Skip cases with split bilingual tables or ambiguous number placement.
 qstart={};mstart={}
 for page,text in enumerate(q,1):
  if page==1:continue
  for match in re.finditer(r"(?m)^ {0,8}(\d{1,2}) {2,}(?=[A-Z(])",text):
   qstart.setdefault(int(match[1]),page)
 for page,text in enumerate(m,1):
  if page==1:continue
  for match in choice_row.finditer(text):
   n=int(match[1]); key=ord(match[2])-64
   if n in mstart and mstart[n][1]!=key:return []
   mstart.setdefault(n,(page,key))
 if sorted(mstart) not in [list(range(1,31)),list(range(1,41))] or not set(mstart).issubset(qstart):return []
 return [dict(ref=f'{n:02}',questionPage=qstart[n],contextPage=qstart[n],schemePage=v[0],marks=1,format='multiple-choice',skills=[],codes=[],objective={'optionCount':4,'answers':[v[1]]}) for n,v in sorted(mstart.items())]

def parse_numbered_verified(q,m):
 # General exam-board fallback: only when official QP marks sum to the same
 # explicit total printed next to the numbered question in the mark scheme.
 totals={}
 for page,text in enumerate(m,1):
  for h in re.finditer(r'(?im)\btotal(?: mark)? for question\s+(\d{1,2})\s*:?([^\n]*)',text):
   n=int(h[1]); nums=tuple(map(int,re.findall(r'\b\d{1,2}\b',h[2])))
   if not nums:continue
   if len(nums)>=4 and sum(nums[:3])==nums[3]: total=nums[3]
   elif len(nums)==1:total=nums[0]
   else:continue
   totals.setdefault(n,[]).append((page,total))
 out=[]
 for row in parse_tables(q,m):
  actual=[pg for pg,n in totals.get(int(row['ref']),[]) if n==row['marks']]
  if len(actual)!=1:continue
  # Table locator must agree with the same question block (including a
  # heading on the previous page if the table carries on).
  if not (0<=actual[0]-row['schemePage']<=3):continue
  out.append(row)
 return out if len(out)>=3 else []

def candidates(route):
 d=D[route]; out=[]
 for p in d['papers']:
  if not (p.get('q') and p.get('m') and p.get('c') and p.get('g') and 2017<=p['y']<=2025 and not p.get('x') and not p.get('z')):continue
  if p.get('k') not in ('past',None) or re.search(r'specimen|sample|practice|shadow|planned',p['s'],re.I):continue
  if p.get('l') and p['l']!=route.split('/')[0]:continue
  a,b=strip(p['q']),strip(p['m'])
  if not (allowed(a) and allowed(b)):continue
  h=urllib.parse.urlsplit(a).hostname
  # Derive the established official AQA public URL only where the naming
  # convention applies; don't access session-locked files or candidate sites.
  if h=='www.aqa.org.uk' and p['s']==f"June {p['y']}" and p['y']<=2023:
   c=p['c'].replace('/','').replace('-','');y=p['y']
   stem=f'https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/{y}/june/AQA-{c}'
   a,b=(stem+f'-{ty}-JUN{y%100}.PDF' for ty in ('QP','MS'))
  # 2023 for AQA's archive, 2025/2024 otherwise; Paper 1 when available.
  weight=(0 if 'filestore.aqa' in a else 1,0 if p['g']=='Paper 1' else 1,-p['y'])
  out.append((weight,p,a,b))
 return sorted(out,key=lambda e:e[0])

def parse_route(route):
 outpath=root/(route.replace('/','--')+'.json')
 if outpath.exists():return 'cached'
 candidates_for=candidates(route)
 tried=0
 for _,p,a,b in candidates_for:
  if tried>=2:break
  if route=='gcse/biology/aqa' and p['y'] in (2022,2023) and p['g']=='Paper 1':continue
  tried+=1
  q=src(a)
  if not q:continue
  m=src(b)
  if not m or not identify(q,m,p,(a,b)):continue
  h=urllib.parse.urlsplit(a).hostname or ''
  data=parse_aqa(q,m) if h.endswith(('aqa.org.uk','oxfordaqa.com')) else parse_totals(q,m)
  if not data and h.endswith('cambridgeinternational.org'):data=parse_cambridge_choices(q,m)
  if not data and h.endswith(('ocr.org.uk','wjec.co.uk','eduqas.co.uk','ccea.org.uk')):data=parse_numbered_verified(q,m)
  # Only the literal QP totals are used for a general-purpose first rollout.
  # Layouts without matching totals are queued for a board-specific check.
  if not data:continue
  tier=next((x.lower() for x in ['Foundation','Intermediate','Higher','Core','Extended'] if re.search(r'\b'+x+r'\b',p['t']+' '+(p.get('v') or ''),re.I)),None)
  source=dict(paperCode=p['c'],year=p['y'],sitting=p['s'],paperLabel=p['g'],tier=tier,questionPdf=a,schemePdf=b,qualLevel=p.get('l'),rows=data)
  outpath.write_text(json.dumps(source,ensure_ascii=False,separators=(',',':')))
  return 'ok'
 return 'no-match' if tried else 'no-pair'

routes=[]
counts=collections.Counter()
for k in D:
 if len(candidates(k)):routes.append(k)
 else:counts['no-pair']+=1
priority={'aqa':0,'edexcel':1,'ocr':2,'ocr-a':2,'ocr-b':2,'cambridge':3}
if len(sys.argv)>1:routes=[k for k in routes if k.split('/')[2] in sys.argv[1:]]
routes.sort(key=lambda k:(k.split('/')[0] not in ('gcse','a-level'),priority.get(k.split('/')[2],4), k))
print('eligible',len(routes),'no-pair',counts['no-pair'],flush=True)
# Work in completion order. A crash never destroys verified results.
with cf.ThreadPoolExecutor(32) as ex:
 futures={ex.submit(parse_route,r):r for r in routes}
 for i,f in enumerate(cf.as_completed(futures),1):
  try:s=f.result()
  except Exception as e:s='error';print(futures[f],str(e),flush=True)
  counts[s]+=1
  if i%12==0:print(i,dict(counts),flush=True)
print(dict(counts),flush=True)
