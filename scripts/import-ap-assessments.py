"""Collect openly listed AP Central releases and accurately label assessment sections."""
import concurrent.futures as cf, json, os, pathlib, re, subprocess, sys
from urllib.parse import urljoin,urlparse
from lxml import html
B='https://apcentral.collegeboard.org'; I=B+'/courses/past-exam-questions'
P=pathlib.Path(os.environ.get('AP_CACHE','/tmp/elevate-ap-cache')); P.mkdir(exist_ok=True)
V=os.getenv('VERIFY_AP')=='1'
H={'apcentral.collegeboard.org','secure-media.collegeboard.org','apstudents.collegeboard.org','media.collegeboard.org','www.collegeboard.org'}
PORT={'ap-research','ap-drawing','ap-2-d-art-and-design','ap-3-d-art-and-design'}
ROUTE={'ap-world-history':'ap-world-history-modern','ap-physics-1':'ap-physics-1-algebra-based','ap-physics-2':'ap-physics-2-algebra-based','ap-business-personal-finance':'ap-business-with-personal-finance'}
NEW={'ap-business-personal-finance':('exam',2027,'ap-business-personal-finance-course-and-exam-description.pdf'),'ap-cybersecurity':('exam',2027,'ap-cybersecurity-course-and-exam-description.pdf'),'ap-networking':('exam-overview',2028,None)}
def curl(u, sig=False):
  cmd=['curl','-fsSL','--retry','2','--retry-delay','1','--connect-timeout','5','--max-time','13']; cmd+=['-r','0-511'] if sig else []
  return subprocess.run(cmd+[u],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL).stdout
def cache(u,ext):
  from hashlib import sha256
  return P/(sha256(u.encode()).hexdigest()+ext)
def page(u):
  p=cache(u,'.html')
  if not p.exists():
    a=curl(u)
    if a and b'<html' in a.lower():p.write_bytes(a)
  return html.fromstring(p.read_bytes() if p.exists() else b'<html></html>')
def norm(s):return ' '.join(s.split())
def docs(h,u):
  result={}
  for a in h.xpath('.//a[@href]'):
    t=norm(a.text_content()); v=urljoin(u,a.get('href')); x=urlparse(v)
    if not t or x.hostname not in H or x.scheme!='https':continue
    if re.search(r'\.(pdf|zip|mp3|wav|m4a|m4v|mp4)$',x.path,re.I) or re.search(r'/(speaking|listening|audio)-[^/]+-20\d\d$',x.path) or ('audio' in t.lower() and re.search(r'/courses/ap-.+/exam/',x.path)):
      result[v]=t
  return [(t,v) for v,t in result.items()]
def fetch(item):
  s,u=item; blocks={}; d=page(u)
  for h in d.xpath('//h4'):
    m=re.search(r'\b(20\d\d)\b',h.text_content())
    if m:
      n=int(m[1]); a=docs(h.getparent(),u)
      if a:blocks[n]=list(dict.fromkeys(blocks.get(n,[])+a))
  if not blocks:cache(u,'.html').unlink(missing_ok=True)
  return s,u,blocks
def sig(u):
  p=cache(u,'.verified')
  if p.exists():return u,True
  b=curl(u,True); path=urlparse(u).path.lower(); ext=path.rsplit('.',1)[-1]
  checks={'pdf':lambda: b.startswith(b'%PDF-'),'zip':lambda:b.startswith(b'PK'),'mp3':lambda:b.startswith(b'ID3') or (len(b)>1 and b[0]==255 and b[1]&224==224),'wav':lambda:b.startswith(b'RIFF'),'mp4':lambda:b'ftyp' in b[:32],'m4a':lambda:b'ftyp' in b[:32],'m4v':lambda:b'ftyp' in b[:32]}
  good=checks.get(ext,lambda:b'<html' in b.lower())()
  if good:p.touch()
  return u,good
def mk(s):return 'ap/'+ROUTE.get(s,s)+'/collegeboard'
def aset(t,v):
  m=re.search(r'\bset[\s_-]*(\d+)',t+' '+v,re.I)
  return m[1] if m else ''
def gs(t,v):return re.search(r'scoring (?:guideline|rubric|criteria)',t,re.I) is not None
idx={m[1]:u for a in page(I).xpath('//a[@href]') if (u:=urljoin(I,a.get('href'))) and (m:=re.search(r'^https://apcentral\.collegeboard\.org/courses/(ap-[^/]+)/(?:exam|portfolio)/past-exam-questions/?$',u))}
assert len(idx)==40,len(idx)
raw={}; todo=idx.copy()
for _ in range(4):
  with cf.ThreadPoolExecutor(8) as pool:
    for s,u,b in pool.map(fetch,todo.items()):
      if b:raw[s]=(u,b)
  todo={s:u for s,u in idx.items() if s not in raw}
  if not todo:break
assert not todo, f'Official archive fetch failed: {todo}'
newdocs={B+'/media/pdf/'+x[2] for x in NEW.values() if x[2]}
if V:
  links={v for _,b in raw.values() for d in b.values() for _,v in d}|newdocs
  with cf.ThreadPoolExecutor(16) as pool:check=dict(pool.map(sig,sorted(links)))
  (P/'verification.json').write_text(json.dumps(check));print('Direct links passed',sum(check.values()),'of',len(check),file=sys.stderr)
  good=lambda u:check[u]
else:good=lambda u:True
out={}
for s,(u,blocks) in raw.items():
  note=('Released portfolio or through-course assessment resources, not an end-of-course written paper.' if s in PORT else 'College Board releases free-response sections publicly. These are not complete AP exams and generally do not include multiple-choice questions.')
  rows=[]
  for y,assets0 in sorted(blocks.items(),reverse=True):
    assets=[(t,v) for t,v in assets0 if good(v)]
    q=[(t,v) for t,v in assets if re.match(r'(?i)^free[-– ]response questions\b',t) or (s=='ap-music-theory' and t in {'Theory Questions','Sight Singing Questions'})]
    task=[(t,v) for t,v in assets if s=='ap-seminar' and 'directions and stimulus materials' in t.lower()]
    q+=task
    archive=not q
    if archive and (s in PORT or s=='ap-computer-science-principles'):
      lead=next(((t,v) for t,v in assets if gs(t,v)),None)
      if lead:q=[lead]
    for t,v in q:
      nt=aset(t,v); music=s=='ap-music-theory'; sight=music and 'sight' in t.lower(); course=(t,v) in task or archive
      if archive:
        title='Portfolio Scoring and Examples' if s in PORT-{'ap-research'} else ('Through-Course Assessment: Scoring and Examples' if s=='ap-research' else 'Create Performance Task: Scoring and Examples')
        match=lambda k,w:True
      elif course:
        title='Performance Task 2: Directions and Stimulus Materials'
        match=lambda k,w: bool(re.search(r'(?i)(task[ -]*2|task[ -]*1|pt[12]|score distributions)',k+' '+w))
      elif music:
        title='Free-Response: '+t
        match=lambda k,w: (('sight' in (k+' '+w).lower())==sight) or bool(re.search(r'chief reader|distributions',k,re.I))
      else:
        title='Free-Response Questions'+(' – Set '+nt if nt else '')
        match=lambda k,w: (not aset(k,w) or aset(k,w)==nt) and not(s=='ap-seminar' and re.search(r'performance task|task [12] -|directions and stimulus',k,re.I))
      allq={w for k,w in q}
      l=[(k,w) for k,w in assets if w!=v and w not in allq and match(k,w)]
      mark=next(((k,w) for k,w in l if gs(k,w) and (not course or archive or re.search(r'task[ -]*2|pt2',k+' '+w,re.I))),None)
      er=next(((k,w) for k,w in l if 'chief reader report' in k.lower()),None)
      row=dict(title=title,group='Coursework / Portfolio' if course else 'Free-Response',year=y,session='AP Exam Administration',questionPaper=v,kind='past',legacy=(s=='ap-computer-science-principles' and y==2023),assessmentType='coursework' if course else 'free-response',questionPaperLabel='Scoring criteria and examples' if archive else 'Directions and stimulus materials' if course else 'Free-response questions')
      if mark and not archive:row.update(markScheme=mark[1],markSchemeLabel='Scoring guidelines')
      if er:row['examinerReport']=er[1]
      row['extras']=[dict(label=k,url=w) for k,w in l if (archive or (k,w)!=mark) and (k,w)!=er]
      if not row['extras']:del row['extras']
      rows.append(row)
  out[mk(s)]=dict(source=dict(label='College Board public assessment archive',url=u),archiveNote=note,papers=rows)
for s,(path,year,pdf) in NEW.items():
  u=B+'/courses/'+s+'/'+path; n=f'The first nationwide exam is in May {year}. No public past papers are listed.'
  rows=[]
  if pdf and good(pdfu:=B+'/media/pdf/'+pdf):
    rows=[dict(title='Sample Questions in the Course and Exam Description',group='Sample Questions',year=2026,session='Effective Fall 2026 · sample questions, not a full exam',questionPaper=pdfu,questionPaperLabel='Course guide and sample questions',kind='sample',assessmentType='coursework')]
    n+=' The public course guide includes sample questions.'
  out[mk(s)]=dict(source=dict(label='College Board exam information',url=u),archiveNote=n,papers=rows)
assert len(out)==43,len(out)
print('Routes',len(out),'rows',sum(len(i['papers']) for i in out.values()),'empty',[k for k,i in out.items() if not i['papers']],file=sys.stderr)
pathlib.Path(os.environ.get('AP_OUT','/tmp/elevate-ap-ready.json')).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
