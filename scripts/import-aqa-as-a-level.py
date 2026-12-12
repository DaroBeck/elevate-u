"""Use AQA's own published qualification resource catalogue for AS and A Level."""
import sys,re,json
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote,unquote
from xml.etree import ElementTree as ET
from pathlib import Path
exec(Path('scripts/import-aqa-papers.py').read_text().split('if __name__')[0])
ROUTES={
'7127':'accounting','7201':'art-and-design','7202':'art-and-design','7203':'art-and-design','7204':'art-and-design','7205':'art-and-design','7206':'art-and-design','7637':'bengali','7402':'biology','7401':'biology','7131':'business','7132':'business','7137':'business','7138':'business','7404':'chemistry','7405':'chemistry','7516':'computer-science','7517':'computer-science','7552':'design-and-technology','7562':'design-and-technology-fashion-and-textiles','7262':'drama-and-theatre','7135':'economics','7136':'economics','7701':'english-language','7702':'english-language','7707':'english-language-and-literature','7711':'english-literature','7712':'english-literature','7716':'english-literature','7717':'english-literature','7447':'environmental-science','7651':'french','7652':'french','7366':'further-mathematics','7367':'further-mathematics','7036':'geography','7037':'geography','7661':'german','7662':'german','7677':'hebrew-biblical','7041':'history','7042':'history','7162':'law','7356':'mathematics','7357':'mathematics','7572':'media-studies','7272':'music','7172':'philosophy','7582':'physical-education','7407':'physics','7408':'physics','7152':'politics','7181':'psychology','7182':'psychology','7061':'religious-studies','7062':'religious-studies','7191':'sociology','7192':'sociology','7691':'spanish','7692':'spanish'}
OPTIONS={'7711':'Literature A','7712':'Literature A','7716':'Literature B','7717':'Literature B','7131':'7131','7132':'7132','7137':'7137 (new specification)','7138':'7138 (new specification)','7201':'Art, craft and design','7202':'Fine art','7203':'Graphic communication','7204':'Textile design','7205':'Three-dimensional design','7206':'Photography'}
FORMATS={f'MQP{n}{size}':f'Modified {size} {n}pt' for n in ('18','24','36') for size in ('A3','A4')}
FMTRE=r'(?:M(?:QP|MS|INS)?(?:18|24|36)A[34]|BRL|BRAILLE)'
DATE_LABEL='|'.join(MONTHS.values())
SIT=re.compile(r'(?:^|[-_])('+'|'.join(MONTHS)+r')(\d{2})(?=[-_.]|$)')
TITLE_DROP=r'^(?:Question paper|Externally set assignment|Mark scheme)\s*(?:\([^)]*\)\s*)*[:–-]?\s*'
NAMES={'INS':'Insert','INSERT':'Insert','SINS':'Insert','SB':'Source booklet','SF':'Listening audio','SSF':'Listening audio','ST':'Transcript','TR':'Transcript','DB':'Data booklet','CM':'Candidate material','FS':'Formulae sheet'}
def match_rows(url,code):
 q=resource_page(url)
 if str(q.get('specificationNumber'))!=code:raise ValueError('unexpected qualification '+str(q.get('specificationNumber')))
 records=defaultdict(list); seen=set()
 for r in q['resources']:
  if not isinstance(r,dict):continue
  asset=(r.get('file') or {}).get('asset') or {}
  title=(r.get('title') or '').strip()
  if re.search(r'\b(?:shadow|secure|restricted|example student|candidate exemplar|mock exam|practice questions)\b',title,re.I):continue
  gid=r.get('_id',''); orig=asset.get('originalFilename','')
  if not isinstance(gid,str) or not re.fullmatch('[a-zA-Z0-9_.-]+',gid):continue
  if not isinstance(orig,str) or re.search('shadow|secure|restricted',orig,re.I):continue
  fn=unquote(orig).upper().replace(' ','')
  fn=re.sub(r'-W-MS(?=-|\.)','-MS',fn)
  ident=re.match(r'^AQA[-_](\d{4})(.*)$',fn)
  if not ident or ident[1]!=code:continue
  stem=fn.rsplit('.',1)[0]
  tokens=re.split(r'[-_]',stem[ident.start(2):].lstrip('-_'))
  ki=next((i for i,t in enumerate(tokens) if re.fullmatch(r'QP|MS|WRE|ER|INS[0-9]*|INSERT|DB|CM|SQP\d*|SMS\d*|SINS\d*|SSF\d*|SB|SF|ST|TR|FS|'+FMTRE,t)),None)
  if ki is None:continue
  component=''.join(tokens[:ki]); kind=tokens[ki]
  fmts={t for t in tokens[ki:] if re.fullmatch(FMTRE,t)}
  if len(fmts)>1:continue
  fmt=next(iter(fmts),'')
  if re.fullmatch(FMTRE,kind):
   if not re.match(r'Question paper',title,re.I):continue
   kind='QP'
  if fmt:
   fmt=re.sub(r'^M(?:MS|INS)?(?=\d)','MQP',fmt)
   label=re.search(r'\(\s*(?:Modified|Braille)\s*[^)]*\)',title,re.I)
   mod=FORMATS.get(fmt,label[0].strip('() ').strip() if label else 'Braille' if fmt in {'BRL','BRAILLE'} else '')
   if not mod:continue
  else:
   mod=''
   if re.search(r'modified|braille|large print|enlarged',title,re.I):continue
  sample=re.search(r'\b(?:Sample|Specimen)\s+set\s*(\d+)(?:\s*\(first exam (20\d\d)\))?',title,re.I)
  fit=SIT.search(stem)
  if fit:
   year=2000+int(fit[2]); month=MONTHS[fit[1]]
   if not 2013<=year<=2025 or (year==2025 and month in ('November','December')):continue
   note=re.search(r'\b('+DATE_LABEL+r')\s+(20\d\d)\b',title,re.I)
   if note and (note[1].lower()!=month.lower() or int(note[2])!=year):continue
   session=f'{month} {year}'; kindlabel='past'
  elif re.fullmatch(r'SQP\d*|SMS\d*|SSF\d*|SINS\d*|SB',kind):
   if not (sample or re.search(r'\b(?:sample|specimen)\b',title,re.I)):continue
   sample_id=sample[1] if sample else ''
   edition=sample[2] if sample else ''
   number=re.fullmatch(r'(?:SQP|SMS|SSF|SINS)(\d+)',kind)
   if number and sample_id and number[1]!=sample_id:continue
   session='Specimen'+(f' set {sample_id or number[1]}' if sample_id or number else '')+(f' (first exam {edition})' if edition else '')
   year=0; kindlabel='specimen'
   if kind.startswith(('SQP','SMS','SSF')):kind={'SQP':'QP','SMS':'MS','SSF':'SF'}[kind[:3]]
   elif kind.startswith('SINS'):kind='SINS'
  else:continue
  if not component and kind not in ('WRE','ER','INS','DB','CM','FS'):continue
  if kind=='QP' and not re.match(r'Question paper|Externally set assignment',title,re.I):continue
  if kind=='MS' and not re.match(r'Mark scheme',title,re.I):continue
  ext=str(asset.get('extension') or '').lower(); hs=str(asset.get('sha1hash') or ''); mime=asset.get('mimeType','')
  if not re.fullmatch(r'[a-f0-9]{40}',hs) or not ((ext=='pdf' and mime=='application/pdf') or (kind=='SF' and ((ext=='mp3' and mime.startswith('audio/')) or (ext=='zip' and 'zip' in mime)))):continue
  link=f'{AQA}/files/{quote(gid,safe="._-")}/{hs}.{ext}'
  rec=(year,session,kindlabel,component,mod,kind,title,link,hs,stem)
  if (kind,session,component,mod,hs) in seen:continue
  seen.add((kind,session,component,mod,hs));records[(session,component,mod)].append(rec)
 out=[]
 for (session,component,mod),docs in records.items():
  papers=[d for d in docs if d[5]=='QP']
  if not papers:continue
  year,_,kindlabel,_,_,_,title,link,_,stem=sorted(papers,key=lambda d:('-CR' not in d[9]))[0]
  pretty=re.sub(TITLE_DROP,'',title,flags=re.I)
  pretty=re.sub(r'\s*[-–:]\s*(?:'+DATE_LABEL+r'\s*20\d\d|(?:Sample|Specimen)\s+set\s*\d+|Specimen materials).*$', '',pretty,flags=re.I).strip(' :-–')
  if not pretty:pretty=f'Component {component}'
  pm=re.search(r'\b(Paper|Component|Unit)\s*(\d+)',pretty,re.I)
  group=f'{pm[1].capitalize()} {pm[2]}' if pm else pretty
  if code in OPTIONS:pretty+=f' · {OPTIONS[code]}'
  row=dict(year=year,session=session,kind=kindlabel,group=group,title=pretty,code=f'{code}/{component}',questionPaper=link)
  if re.match(r'Externally set assignment',title,re.I):row['assessmentType']='coursework'
  if mod:row.update(modified=True,modificationLabel=mod)
  if code in OPTIONS:row['variant']=OPTIONS[code]
  ms=[d for d in docs if d[5]=='MS']
  if len(ms)==1:row['markScheme']=ms[0][7]
  reps=[d for d in docs+records.get((session,'',mod),[]) if d[5] in ('WRE','ER')]
  if reps:row['examinerReport']=reps[0][7]
  extras=[]
  for d in docs:
   if d[5] in ('QP','MS','WRE','ER'):continue
   name=NAMES.get(d[5],('Insert '+re.sub(r'^(?:S)?INS','',d[5])).strip())
   if re.search('diagram booklet',d[6],re.I):name='Diagram booklet'
   if re.search('data and formulae',d[6],re.I):name='Data and formulae booklet'
   if d[5]=='SF' and d[7].endswith('.zip'):name+=' (ZIP)'
   if not any(e['url']==d[7] for e in extras):extras.append(dict(label=name,url=d[7]))
  if extras:row['extras']=extras
  out.append(row)
 return sorted(out,key=lambda x:(-x['year'],x['session'],x['code'],x.get('modificationLabel','')))
def main2():
 tree=ET.fromstring(download(f'{AQA}/sitemap.xml',16_000_000))
 urls=[]
 for n in tree.findall('.//{*}loc'):
  val=n.text or ''
  m=re.fullmatch(r'https://www\.aqa\.org\.uk/subjects/[^/]+/(as-level|a-level)/[^/]+-(\d{4})',val)
  if m and m[2] in ROUTES and (len(sys.argv)==1 or m[2] in sys.argv[1:]):urls.append((m[1],m[2],val))
 def run(x):
  lev,code,u=x
  try:return x,match_rows(u+'/assessment-resources',code)
  except (OSError,ValueError,KeyError) as e:print('FAILED',x,repr(e),file=sys.stderr);return x,[]
 data={}
 with ThreadPoolExecutor(max_workers=2) as pool:
  for (lev,code,u),papers in pool.map(run,urls):
   print(lev,code,len(papers),sum('markScheme' in p for p in papers),sum(p.get('modified',False) for p in papers),sum(p['kind']=='specimen' for p in papers),file=sys.stderr)
   key=f'{lev}/{ROUTES[code]}/aqa'
   d=data.setdefault(key,{'source':{'label':'AQA official assessment resources','url':u+'/assessment-resources'},'papers':[],'specifications':[]})
   if d['specifications']:d['source']={'label':'AQA public past-paper finder','url':f'{AQA}/past-papers-and-mark-schemes-finder'}
   d['specifications'].append({'code':code,'label':f'{OPTIONS.get(code,code)} specification','url':u+'/specification'})
   d['papers'].extend(papers)
 print(json.dumps(data,ensure_ascii=False))
main2()
