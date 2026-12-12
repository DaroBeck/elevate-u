import sys,json,re,runpy
from pathlib import Path
from collections import defaultdict
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
X=runpy.run_path(str(Path(__file__).with_name('import-cambridge-international-papers.py')))
B,R,read,t,docs=(X[k] for k in ('B','R','read','t','docs'))
CAT=B+R+'cambridge-advanced/cambridge-international-as-and-a-levels/subjects/'
M=dict(x.split(':',1) for x in '''9706:accounting 9680:arabic 9865:arabic 8680:arabic 9479:art-and-design 9484:biblical-studies 9700:biology 9609:business 9701:chemistry 9868:chinese 9274:classical-studies 9618:computer-science 9705:design-and-technology 9481:digital-media-and-design 9708:economics 8021:english-general-paper 9093:english-language 8695:english-language-and-literature 9695:english-literature 8291:environmental-management 9981:european-history 9898:french 8028:french 9231:further-mathematics 9696:geography 9897:german 8027:german 9239:global-perspectives-and-research 9487:hinduism 9489:history 9626:information-technology 9488:islamic-studies 9084:law 9693:marine-science 9709:mathematics 9607:media-studies 9483:music 9702:physics 9718:portuguese 9990:psychology 9699:sociology 9694:thinking-skills 9395:travel-and-tourism 9686:urdu 9866:urdu'''.split())
AS_ONLY=set('8021 8695 8291 8680 8028 8027'.split()); A_ONLY=set('9680 9868 9898 9897 9718 9686 9866'.split())
AS_COMP={'9700':'123','9701':'123','9702':'123','9709':'1245','9231':'134','9239':'123','9865':'12','9479':'12','9481':'12','9483':'12'}
CW={'9479':'123','9481':'123','9705':'24','9239':'234','9607':'13','9483':'2345'}
entries={}
for a in read(CAT).xpath('//a[@href]'):
 u=a.get('href',''); m=re.fullmatch(R+r'cambridge-international-[a-z0-9-]+-(\d{4})/',u)
 if m and m[1] in M:entries.setdefault(m[1],B+u)
archive={}; specs=defaultdict(list)
def fetch(rec):
 code,url=rec
 try:
  root=read(url); ss=[]
  for a in root.xpath('//a[@href]'):
   n=t(a); u=urljoin(url,a.get('href')); m=re.fullmatch(r'(20\d\d(?:\s*[-–]\s*20\d\d)?)\s+Syllabus',n,re.I)
   if m and u.lower().startswith((B+'/images/').lower()) and u.lower().endswith('.pdf'):ss.append(dict(label=code+' · '+m[1]+' syllabus',url=u))
  return code,url,ss or [dict(label=code+' · official syllabus',url=url)],docs(url+'past-papers/')
 except (OSError,ValueError) as e:
  print(code,str(e),file=sys.stderr);return code,url,[dict(label=code+' · official syllabus',url=url)],[]
def route(stage,code):return f'{stage}-level/{M[code]}/cambridge'
def dest(stage,code,url):
 k=route(stage,code)
 return archive.setdefault(k,dict(source=dict(label='Cambridge public assessment resources',url=url+'past-papers/'),papers=[]))
with ThreadPoolExecutor(max_workers=7) as pool:
 for code,url,ss,table in pool.map(fetch,entries.items()):
  for stage in ('as','a'):
   if stage=='as' and code in A_ONLY or stage=='a' and code in AS_ONLY:continue
   specs[route(stage,code)]+=ss;dest(stage,code,url)
  for when,cp,s,modified,typ,label,u in table:
   if not cp or not cp[0].isdigit():continue
   comp=cp[0];cw=comp in CW.get(code,''); match=[v for v in table if v[0]==when and v[2]==s and (v[1]==cp or (v[4]=='er' and not v[1]))]
   if typ!='qp' and not(typ=='ms' and cw and not any(v[4]=='qp' and v[3]==modified and v[1]==cp for v in match)):continue
   stage='as' if code in AS_ONLY or (code not in A_ONLY and comp in AS_COMP.get(code,'12')) else 'a'
   y,series=when; sample=series in ('Specimen','Sample','Practice'); sess=series+(f' ({y})' if y else '') if sample else f'{series} {y}'
   if s:sess+=' · Set '+s
   p=dict(year=y,kind=series.lower() if sample else 'past',session=sess,group=('Component ' if cw else 'Paper ')+comp,title=label,code=code+'/'+(cp.zfill(2) if cp.isdigit() else cp))
   p['questionPaper' if typ=='qp' else 'markScheme']=u
   if cw:p['assessmentType']='coursework'
   if modified:p['modified']=True
   for kind,n in [('ms','markScheme'),('er','examinerReport')]:
    hit=next((v[6] for v in match if v[4]==kind and (kind=='er' or v[3]==modified)),None)
    if hit:p[n]=hit
   ext=[dict(label=v[5],url=v[6]) for v in match if v[4]=='extra' and v[3]==modified]
   if code=='9483' and comp=='1':
    if when==(2024,'June'):ext.append(dict(label='Listening instructions',url=B+'/Images/605940-june-2024-instructions-paper-11.pdf'))
    if when==(2019,'Specimen'):ext.append(dict(label='Listening audio',url=B+'/Images/751206-2019-specimen-paper-audio-file.zip'))
   if ext:p['extras']=list({v['url']:v for v in ext}.values())
   dest(stage,code,url)['papers'].append(p)
for code,cp,mins,file in [('9084','22',90,'665469-9084-law-data-response-paper-02-visually-impaired.pdf'),('9693','04',75,'665472-9693-marine-science-a2-data-handling-and-free-response-paper-04-visually-impaired.pdf'),('9607','42',120,'665471-9607-media-studies-critical-perspectives-paper-04-visually-impaired.pdf'),('9702','31',120,'665476-9702-physics-advanced-practical-skills-1-paper-03-visually-impaired.pdf'),('9700','52',75,'665474-9700-biology-questions-paper-05-modified-language.pdf'),('9702','42',120,'665477-9702-physics-question-paper-04-modified-language.pdf')]:
 if code not in entries:continue
 comp=cp.lstrip('0')[0]; stage='as' if comp in AS_COMP.get(code,'12') else 'a'; g='Paper '+comp
 dest(stage,code,entries[code])['papers'].append(dict(year=2018,kind='past',session='June 2018',group=g,title=g,code=code+'/'+cp,legacy=True,modified=True,durationMinutes=mins,modificationLabel='Enlarged print' if 'visually-impaired' in file else 'Modified carrier language',questionPaper=B+'/Images/'+file))
for k,a in archive.items():
 a['papers']=list({(p.get('questionPaper') or p.get('markScheme')):p for p in a['papers']}.values())
 if not a['papers']:a['archiveNote']='Cambridge does not publish a standalone exam paper on this public assessment page. Some components are externally set assignments or coursework.'
 if k in ('a-level/french/cambridge','a-level/german/cambridge','a-level/chinese/cambridge'):a['archiveNote']='AS papers are included as additional practice. The separate AS qualification does not count toward this A Level.'
for filename,payload in zip(sys.argv[1:3],[archive,specs]):Path(filename).write_text(json.dumps(payload,ensure_ascii=False))
print(len(archive),'routes',sum(len(r['papers']) for r in archive.values()),'entries')
