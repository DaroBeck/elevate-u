from pathlib import Path
from collections import defaultdict
exec(Path(__file__).with_name('import-ocr-gcse.py').read_text().split('index=get(')[0])
P='/qualifications/as-and-a-level/'
VAR={'biology-a':'biology/ocr-a','biology-b-advancing-biology':'biology/ocr-b','chemistry-a':'chemistry/ocr-a','chemistry-b-salters':'chemistry/ocr-b','physics-a':'physics/ocr-a','physics-b-advancing-physics':'physics/ocr-b','mathematics-a':'mathematics/ocr-a','mathematics-b-mei':'mathematics/ocr-b','further-mathematics-a':'further-mathematics/ocr-a','further-mathematics-b-mei':'further-mathematics/ocr-b','history-a':'history/ocr','english-language-and-literature-emc':'english-language-and-literature/ocr'}
FUTURE={'h436','h569','h583'}
C=r'\b([A-Z]\d{3}|\d{4})\s*[/\-]\s*(\d{1,2}[A-Z]?(?:\s*/\s*\d{1,2}[A-Z]?)*)\b'
X=r'\b(insert|formulae?|data sheet|data booklet|source booklet|source pack|resource booklet|resource pack|reading booklet|answer booklet|response booklet|audio|transcript|pre.release|advance information|advance notice|reference sheet|preliminary material|context sheet|context booklet|erratum|errata|correction|amendment)\b'
def codes(s):
 return {a+'/'+re.sub(r'^([0-9])(?=[A-Z]?$)',r'0\1',x) for a,b in re.findall(C,s.upper()) for x in re.split(r'\s*/\s*',b)}
def norm(s):return ' '.join(re.findall(r'[a-z0-9]+',s.lower()))
def parse(src):
 slug=src.strip('/').split('/')[-1]; key=re.split(r'-h\d{3}',slug)[0]; stem=VAR.get(key,key+'/ocr'); page=BASE+src+'assessment/'
 out={}; spec={}
 try:
  for a in get(BASE+src).xpath('//a[@href]'):
   label=txt(a);m=re.match(r'Download (AS|A)(?: Level)? specification',label,re.I); u=urljoin(BASE+src,a.get('href'))
   if m and urlsplit(u).netloc in ('www.ocr.org.uk','ocr.org.uk') and re.match(r'/images/.*\.pdf$',urlsplit(u).path,re.I):spec.setdefault('as-level' if m[1].lower()=='as' else 'a-level',[]).append({'label':label,'url':u})
 except OSError as e:print('SPEC',src,e,file=sys.stderr)
 for lev,ds in spec.items():out[lev+'/'+stem]={'source':{'label':'OCR official assessment resources','url':page+'#'+lev+'-question-papers-mark-schemes-and-reports'},'specifications':ds,'papers':[]}
 if set(re.findall(r'h\d{3}',slug)) & FUTURE:return out
 for h in get(page).xpath("//h4[contains(concat(' ',normalize-space(@class),' '),' level-2 ')]"):
  sid=h.get('id',''); sm=re.fullmatch(r'(20\d\d)\s*[-–]\s*(\w+)\s+series',txt(h),re.I); le=re.match(r'^(a-level|as-level)-',sid); legacy='withdrawn-qualification' in sid
  if not sm or not le or int(sm[1])>2025:continue
  mod='modified' in sid
  if not (legacy or mod or 'question-papers-mark-schemes-and-reports' in sid):continue
  body=h.getnext()
  if body is None or body.tag!='div':continue
  lev=le[1]; year=int(sm[1]); month=sm[2].title(); session=f'{month} {year}'
  if key=='chemistry-b-salters' and lev=='a-level' and year==2024 and month=='January':continue
  route=lev+'/'+stem
  papers=out.setdefault(route,{'source':{'label':'OCR official assessment resources','url':page+'#'+lev+'-question-papers-mark-schemes-and-reports'},'papers':[]})['papers']
  files=[]
  for a in body.xpath('.//li/a[@href]'):
   lab=txt(a); low=lab.lower(); u=urljoin(page,a.get('href')); p=urlsplit(u)
   if p.netloc not in ('www.ocr.org.uk','ocr.org.uk') or not re.fullmatch(r'/images/\d+.*\.(pdf|zip|mp3|wav)',p.path,re.I):continue
   accessible=mod or bool(re.search(r'modified|braille|large print|enlarged|screen reader',low))
   if accessible and p.path.lower().endswith('.zip') and re.search(r'modified|braille|enlarged',low):
    if not any(r.get('questionPaper')==u for r in papers):papers.append(dict(year=year,session=session,group='Accessibility bundle',title=lab,questionPaper=u,questionPaperLabel='Download modified papers (ZIP)',modified=True,legacy=legacy,modificationLabel='Modified papers bundle'))
    continue
   if accessible:continue
   if re.match(r'^mark scheme\b',low):kind='markScheme'
   elif re.match(r"^examiners?['’]?\s+reports?\b",low):kind='examinerReport'
   elif re.search(X,low,re.I):kind='extra'
   elif re.match(r'^question paper\b',low) and p.path.lower().endswith('.pdf'):kind='questionPaper'
   else:continue
   parent=a.getparent(); cs=codes(' '.join(map(txt,parent.xpath('.//span[contains(@class,"unit-code")]'))) or lab)
   t=re.sub(r"^(?:question paper|mark scheme|examiners?['’]?\s+reports?)\s*[-–:]\s*",'',lab,flags=re.I)
   if cs:t=re.sub(C,'',t,flags=re.I).strip(' -–:,')
   group=''
   for anc in parent.iterancestors('div'):
    if 'level-3' in anc.get('class',''):
     q=anc.getprevious();group=txt(q) if q is not None and re.fullmatch(r'Unit group \d+',txt(q),re.I) else '';break
   files.append((kind,t,u,cs,group))
  if key=='chemistry-b-salters' and lev=='a-level' and year==2024 and month=='June':files.append(('questionPaper','Scientific literacy in chemistry',BASE+'/Images/726869-question-paper-scientific-literacy-in-chemistry.pdf',{'H433/02'},''))
  seen={r['questionPaper'] for r in papers if 'questionPaper' in r}; ids={(r['session'],r.get('code'),r['title'],bool(r.get('legacy'))) for r in papers}
  for k,t,u,cs,g in files:
   if k!='questionPaper' or u in seen or (len(cs)>1 and key!='art-and-design') or re.search(r'/\b(?:752542|734706)-',u):continue
   c=next(iter(cs),'') if len(cs)<2 else ''
   if not t or t.lower()=='question paper':
    if not c:continue
    t='Component '+c.split('/')[-1].lstrip('0')
   if c and (session,c,t,legacy) in ids:continue
   gp=re.search(r'\b(Paper|Component|Unit)\s*(\d+[A-Z]?)\b',t,re.I)
   g=f'{gp[1].title()} {gp[2]}' if gp else g.title() if g else (t if not c or c.startswith('Y') else 'Component '+c.split('/')[-1].lstrip('0'))
   r={'year':year,'session':session,'group':g,'title':t,'questionPaper':u}
   if c:r['code']=c
   if legacy:r['legacy']=True
   matches=defaultdict(list)
   for fk,ft,fu,fc,_ in files:
    if fk=='questionPaper' or fu==u:continue
    if cs&fc or (not fc and ((fk=='extra' and re.search(r'\b(formulae?|data booklet|data sheet)\b',ft,re.I)) or (fk!='extra' and norm(t)==norm(ft)))):matches[fk].append((len(fc) or 99,ft,fu))
   for fk in ('markScheme','examinerReport'):
    if matches[fk]:r[fk]=min(matches[fk])[2]
   ex={fu:ft for _,ft,fu in sorted(matches['extra'])}
   if ex:r['extras']=[{'label':ft,'url':fu} for fu,ft in ex.items()]
   papers.append(r);seen.add(u);ids.add((session,c,t,legacy))
 if key=='art-and-design' and 'a-level/art-and-design/ocr' in out:
  r=out['a-level/art-and-design/ocr']['papers']
  for y,f in [(2025,'729371'),(2026,'751415')]:r.append(dict(year=y,session=f'June {y}',group='Externally set task',title='Externally set task',code='H600/02–H606/02',questionPaper=f'{BASE}/Images/{f}-externally-set-task-june-{y}.pdf',assessmentType='coursework'))
 return out
index=get(BASE+P); pages=sorted({x for x in index.xpath('//a/@href') if re.fullmatch(P+r'[-a-z0-9]+/',x) and (not sys.argv[1:] or any(a in x for a in sys.argv[1:]))})
out={}
with ThreadPoolExecutor(max_workers=5) as ex:
 jobs={ex.submit(parse,p):p for p in pages}
 for f,p in jobs.items():
  try:
   for k,v in f.result().items():
    if k in out:
     if v['papers'] and not out[k]['papers']:out[k]['source']=v['source']
     out[k]['papers'].extend(v['papers']);out[k].setdefault('specifications',[]).extend(v.get('specifications',[]))
    else:out[k]=v
    print(k,len(v['papers']),file=sys.stderr)
  except Exception as e:print('FAILED',p,repr(e),file=sys.stderr)
print(json.dumps(out,ensure_ascii=False,sort_keys=True))
