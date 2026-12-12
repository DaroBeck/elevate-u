"""Merge exact public sixth-form catalogues without mixing AS and A Level routes."""
import json,re,sys
from pathlib import Path
from urllib.parse import unquote,urlsplit
from hashlib import sha256
from collections import defaultdict
from importlib.util import spec_from_file_location,module_from_spec
mod=spec_from_file_location('materialize',Path(__file__).with_name('materialize-paper-addon.py'))
normal=module_from_spec(mod);mod.loader.exec_module(normal)
D=Path(sys.argv[1]); routes=set(json.loads((D/'routes.json').read_text()))
A=Path('src/lib/paperArchives'); ad=A/'addons'
def read(p):
 p=Path(p);return json.loads(p.read_text()) if p.is_file() and p.stat().st_size else {}
def combine(a, b):
 for k,v in b.items():
  if k not in a:a[k]=v;continue
  orig=a[k]; orig['papers'].extend(v['papers'])
  if v.get('specifications'):orig.setdefault('specifications',[]).extend(v['specifications'])
  if not orig.get('source') and v.get('source'):orig['source']=v['source']
  if v.get('archiveNote'):orig['archiveNote']=v['archiveNote']
 return a
def grouped(entries):
 groups=[]; chunk={}; weight=0
 for k,v in sorted(entries.items()):
  n=len(json.dumps(v))
  if weight+n>540000 and chunk:groups.append(chunk);chunk={};weight=0
  chunk[k]=v; weight+=n
 if chunk:groups.append(chunk)
 return groups
def allow_ref(raw):
 u=urlsplit(raw)
 return u.scheme=='https' and u.hostname in ('www.ibo.org','ibo.org','www.cambridgeinternational.org','www.ocr.org.uk','qualifications.pearson.com','www.wjec.co.uk','www.eduqas.co.uk','www.aqa.org.uk','cdn.sanity.io')
def cleaned(p):
 for s in [p.get('title',''),p.get('group','')]+[unquote(p.get(k,'')) for k in ('questionPaper','markScheme','examinerReport')]:
  if re.search(r'\bshadow\b|drive\.google\.com|/secure/',s,re.I): return False
 return True
def add_ocr_legacy(d):
 table={
  (2012,'June'):[(131280,0),None,None,None],
  (2012,'January'):[None,None,(79469,66423),None],
  (2013,'January'):[(144753,142238),(144755,142239),(144756,142240),(144757,142241)],
  (2013,'June'):[(175432,176038),(175434,176039),(175436,176040),(175437,176041)],
  (2014,'June'):[(243448,235464),(243449,235465),(243450,235467),(243451,235469)],
  (2015,'June'):[(319504,319726),(319505,319727),(319506,319728),(319507,319729)],
  (2016,'June'):[(409025,409832),(409027,409833),(409028,409834),(409029,409835)],
 }
 codes=['F211','F212','F214','F215']
 names=['Cells, Exchange and Transport','Molecules, Biodiversity, Food and Health','Communication, Homeostasis and Energy','Control, Genomes and Environment']
 slugs=['cells-exchange-and-transport','molecules-biodiversity-food-and-health','communication-homeostasis-and-energy','control-genomes-and-environment']
 inserts={(2016,0):409026,(2013,1):175435,(2014,3):243452,(2015,3):319508}
 base='https://www.ocr.org.uk/Images/'
 for (y,m),items in table.items():
  for i,pair in enumerate(items):
   if pair is None:continue
   q,ms=pair; c=codes[i]; slug=slugs[i]; title=names[i]; lev='as-level' if i<2 else 'a-level'; k=lev+'/biology/ocr-a'
   mid='' if y==2012 else '-01'
   stem=f'question-paper-unit-{c.lower()}{mid}-{slug}'
   p=dict(year=y,kind='past',session=f'{m} {y}',group='Unit '+c,title=title,code=c,legacy=True,questionPaper=f'{base}{q}-{stem}.pdf')
   if ms:p['markScheme']=f'{base}{ms}-mark-scheme-unit-{c.lower()}-{slug}-{m.lower()}.pdf'
   if (y,i) in inserts and m=='June':p['extras']=[dict(label='Insert',url=f'{base}{inserts[y,i]}-{stem}-insert.pdf')]
   if k in d and not any(r.get('questionPaper')==p['questionPaper'] for r in d[k]['papers']):d[k]['papers'].append(p)
 for y,m,u in [(2012,'June',131285),(2013,'January',144758),(2013,'June',175438),(2014,'June',243453),(2015,'June',319509),(2016,'June',409030)]:
  for lev in ('as-level','a-level'):
   k=lev+'/biology/ocr-a'; url=f'{base}{u}-modified-papers.zip'
   if k in d and not any(r.get('questionPaper')==url for r in d[k]['papers']):d[k]['papers'].append(dict(year=y,kind='past',session=f'{m} {y}',group='Accessibility bundle',title='Modified legacy Biology papers',modified=True,legacy=True,modificationLabel='Modified papers bundle',questionPaper=url,questionPaperLabel='Download modified papers (ZIP)'))
def timing(p,k):
 c=p.get('code',''); q,sep,n=c.partition('/'); a=None
 if p.get('legacy') or p.get('assessmentType')=='coursework':return
 if k.endswith('/aqa'):
  if q in ('7401','7404','7407','7356','7357','7366','7367','7172'):
   a={'7401':(90,75),'7404':(90,80),'7407':(90,70),'7356':(90,80),'7357':(120,100),'7366':(90,80),'7367':(120,100),'7172':(180,100)}[q]
  if q=='7402' and n in ('1','2','3'):a=(120,78 if n=='3' else 91)
  if q=='7405' and n in ('1','2','3'):a=(120,90 if n=='3' else 105)
  if q=='7408' and n in ('1','2'):a=(120,85)
 elif '/ocr' in k:
  if q in ('H420','H432','H556') and n in ('01','02','03'):a=(90,70) if n=='03' else (135,100)
  if q in ('H422','H433','H557') and n in ('01','02','03'):a={'01':(135,110),'02':(135,100),'03':(90,60)}[n]
  if q in ('H020','H022','H032','H033','H156','H157','H630') and n in ('01','02'):a=(90,70)
  if q=='H240' and n in ('01','02','03'):a=(120,100)
  if q=='H230' and n in ('01','02'):a=(90,75)
  if q=='H640' and n in ('01','02','03'):a=(120,75 if n=='03' else 100)
  if re.fullmatch(r'Y54[0-5]',q):a=(90,75)
  if re.fullmatch(r'Y53[1-5]',q):a=(75,75 if q=='Y531' else 60)
  if re.fullmatch(r'Y41[0-4]|Y43[1-5]',q):a=(75,60)
  if q in ('Y420','Y421','Y422','Y436'):a={'Y420':(160,144),'Y421':(135,120),'Y422':(135,120),'Y436':(105,60)}[q]
 if a and (p.get('questionPaper') or '').lower().endswith('.pdf'):p.setdefault('durationMinutes',a[0]);p.setdefault('maxMarks',a[1])
raw={}
raw['aqa']=combine(read(D/'aqa.json'),read(D/'aqa-retry.json'))
raw['ocr']=read(D/'ocr.json');add_ocr_legacy(raw['ocr'])
raw['cambridge']=read(D/'cambridge.json')
for b in ('wjec','eduqas'):
 f=Path(f'/tmp/elevate-alevel-{b}.json');raw[b]=read(f if f.is_file() else f.with_name(f.stem+'-checkpoint.json'))
for b in ('edexcel','edexcel-ial'):
 f=D/f'elevate-alevel-{b}.json';raw[b]=read(f)
 if 'issuer' in sys.argv[2:]:
  issuer=read(D/'issuer'/f.name)
  for k,v in issuer.items():
   if k not in raw[b]:raw[b][k]=v
   else:
    checked={p['questionPaper']:p for p in raw[b][k]['papers']}
    raw[b][k]['papers']=[checked.get(p['questionPaper'],p) for p in v['papers']]
raw['edexcel-ial']['as-level/law/edexcel-ial']={
 'source':dict(label='Pearson International A Level Law',url='https://qualifications.pearson.com/en/qualifications/edexcel-international-advanced-levels/law-2015.html'),
 'archiveNote':'Pearson offers International A Level Law, but not a standalone International AS Law qualification.',
 'papers':[],
}
for k in routes:
 if k.startswith('as-level/') and k.endswith('/aqa') and k not in raw['aqa'] and '/other-subjects/' not in k:
  raw['aqa'][k]={'source':dict(label='AQA official past-paper finder',url='https://www.aqa.org.uk/past-papers-and-mark-schemes-finder'),'archiveNote':'No matching AS papers were found in AQA’s current public resource catalogue for this subject. The A Level paper archive is linked separately below.','papers':[]}
specs={}
for p in [D/'cambridge-specs.json']+[Path(f'/tmp/elevate-alevel-{b}-specs.json') for b in ('wjec','eduqas')]+[D/'issuer'/f'elevate-alevel-{b}-specs.json' for b in ('edexcel','edexcel-ial')]+[D/f'elevate-alevel-{b}-specs.json' for b in ('edexcel','edexcel-ial')]:
 specs.update(read(p))
for k,v in raw['ocr'].items():
 if v.get('specifications'):specs[k]=v['specifications']
for k,v in raw['aqa'].items():
 if '/business/' in k and v.get('specifications'):specs[k]=v['specifications']
specs['as-level/law/edexcel-ial']=[dict(label='Pearson qualification information (A Level only; no standalone IAS Law)',url='https://qualifications.pearson.com/en/qualifications/edexcel-international-advanced-levels/law-2015.html')]
(A/'asa-specifications.json').write_text(json.dumps({k:[{z:x[z] for z in ('label','url')} for x in v if allow_ref(x['url'])] for k,v in sorted(specs.items()) if k in routes},ensure_ascii=False,indent=2)+'\n')
files=[]; found=set()
for b,items in raw.items():
 output={}
 for k,v in items.items():
  if k not in routes:
   if v.get('papers'):print('UNMATCHED',k,len(v['papers']))
   continue
  v['papers']=[p for p in v['papers'] if cleaned(p)]
  for p in v['papers']:timing(p,k)
  if not v['papers']:v.setdefault('archiveNote','No individual papers for this qualification were verified in the public assessment listing. See the official source for availability.')
  output[k]=v
  if v['papers']:found.add(k)
 for i,g in enumerate(grouped(output),1):
  n=f'asa-{b}-{i}'; tmp=D/(n+'.json');tmp.write_text(json.dumps(g,ensure_ascii=False)); normal.build(tmp,ad/(n+'.json')); files.append(n)
 for f in ad.glob('asa-'+b+'-*.json'):
  if f.stem not in files and re.fullmatch(r'asa-'+b+r'-\d+',f.stem):f.unlink()
p=Path('src/lib/paperCatalog.ts'); s=p.read_text()
s=re.sub(r'^import asa\d+ from .*?/addons/asa-.*?;\n','',s,flags=re.M)
s=''.join(f'import asa{i} from "./paperArchives/addons/{f}.json";\n' for i,f in enumerate(files))+s
s=re.sub(r'const supplements: Catalog\[\] = \[(?:asa\d+ as Catalog, )*', 'const supplements: Catalog[] = ['+''.join(f'asa{i} as Catalog, ' for i in range(len(files))),s)
p.write_text(s)
print('SIXTH FORM',len(found),'of',len(routes),'routes with records')
print('MISSING',sorted(routes-found))
