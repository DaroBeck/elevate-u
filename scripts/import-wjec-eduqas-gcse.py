"""Import public exam-board catalogue records for WJEC and Eduqas GCSE routes."""
import concurrent.futures as cf
import html, json, re, sys, time
from collections import defaultdict
from pathlib import Path
from urllib.parse import urljoin,urlsplit,urlunsplit,quote,unquote
from urllib.request import Request,urlopen

def read(u):
    for i in range(3):
        try:
            with urlopen(Request(u,headers={'X-Requested-With':'XMLHttpRequest','User-Agent':'Mozilla/5.0','Accept':'text/html'}),timeout=12+i*4) as r:
                return html.unescape(r.read().decode(errors='replace')),r.geturl()
        except OSError as e:
            if getattr(e,'code',0)==404 or i==2:raise
            time.sleep(i)

def arr(s,key):
    out=[]
    for m in re.finditer(r'\{"'+key+r'":',s):
        try: out.append(json.JSONDecoder().raw_decode(s[m.start():])[0])
        except ValueError: pass
    return out

def safe(u):
    p=urlsplit(u or '')
    if p.hostname not in {'pastpapers.download.wjec.co.uk','www.wjec.co.uk','www.eduqas.co.uk','www.cbac.co.uk'} or p.scheme not in ('http','https') or not re.search(r'\.(?:pdf|mp3|zip|wav)$',p.path,re.I): return ''
    return urlunsplit(('https',p.netloc,quote(p.path,safe='/%(),-._~'),p.query,''))

SERIES={'Summer':'June','Autumn':'November','Winter':'January'}
TIER=r'\b(Foundation|Intermediate|Higher)\b'
COM=r'\b(Unit|Component|Paper)\s*([1-9]\d*|[A-Z])\b'
CODE=r'(?:^|[-+_ ])((?:[A-Z]\d{3}|\d{4})[UN][0-9A-Z]{2})(?=[-._+ ]|$)'
EX=r'\b(resource|insert|data sheet|formula|source|transcript|recording|answer booklet|pre-release|audio)\b'
def slugcode(s):return ' '.join(re.findall(r'[a-z0-9]+',s.lower()))

def hub(board,subject,q,legacy):
    root='https://www.'+board+'.co.uk'
    s,h=read(root+('/en' if board=='wjec' else '')+'/qualifications/'+q+'/')
    found=re.search(r'<input id="QualificationId"[^>]*value="(\d+)"',s)
    if not found: raise ValueError('not a standard qualification hub')
    qid=found[1]; p=urlsplit(h)
    def tab(name,key):
        try:return arr(read(f'{p.scheme}://{p.netloc}/umbraco/surface/TabSurface/Get{name}Tab?qualificationId={qid}&cultureId=en-GB')[0],key)
        except OSError as e:
            print(board,subject,q,name,str(e),file=sys.stderr,flush=True)
            return []
    raw=tab('pastpapers','DisplayName'); kd=tab('keydocuments','Id'); rows=[]; reports=defaultdict(set)
    for k in kd:
        n=k.get('Name') or ''; t=k.get('DocumentType') or ''
        yy=re.search(r'\b20\d{2}\b',n); m=re.search(r'\b(Summer|June|Autumn|November|Winter|January)\b',n,re.I)
        u=safe(urljoin(h,k.get('Link') or ''))
        if yy and m and u and re.search('examiner|moderator',t,re.I) and 'report' in n.lower():
            reports[(int(yy[0]),SERIES.get(m[0].title(),m[0].title()))].add(u)
    for r in raw:
        t=r.get('ProductReference') or ''; y=str(r.get('Year') or '')
        series=r.get('Series') or ''; fn=r.get('FileName') or ''; u=safe(r.get('Url'))
        if not (u and y.isdigit() and int(y)<=2026 and series and fn.startswith(t+' - ')):continue
        d=fn.split(' - ',2)[-1]; tags=re.findall(r'\[([^]]+)\]',d); b=re.sub(r'\[[^]]+\]','',d).strip()
        if re.search(r'braille|paper size:|short course',d,re.I) or re.search(r'(?:^|[-_])(?:m*lp|brl)(?:[-_.]|$)',urlsplit(u).path,re.I):continue
        if not subject.startswith('welsh-') and (re.search(r'\b(Welsh medium|Welsh version)\b',d,re.I) or re.search(r'\d{4}N[0-9A-Z]{2}|[-_](?:w|cy)\.pdf',urlsplit(u).path,re.I)):continue
        ty='ms' if t=='Mark Scheme' else 'extra' if (t=='Past Paper' and any(re.search(EX,g,re.I) for g in tags)) or re.search(EX,t,re.I) else 'qp' if t=='Past Paper' else ''
        if not ty or (ty=='qp' and not urlsplit(u).path.lower().endswith('.pdf')):continue
        c=re.search(COM,b,re.I); co=f'{c[1].title()} {c[2].upper()}' if c else ''
        tiers={a.title() for a in re.findall(TIER,b,re.I)}; tr=re.search(TIER,b,re.I); tier=tr[1].title() if tr else ''
        codes={a.upper() for a in re.findall(CODE,unquote(urlsplit(u).path),re.I)}; mm=SERIES.get(series,series)
        cont=bool(re.search(r'contingency|\b[fh]-cont\b',b,re.I)); title=b.rsplit(':',1)[-1].strip()
        rows.append((ty,int(y),mm,u,co,tier,tiers,codes,slugcode(b),title,tags,cont,b))
    idx=defaultdict(list)
    for row in rows:idx[row[1:3]].append(row)
    seen=set(); out=[]
    for ty,y,mm,u,co,tier,tiers,codes,nm,title,tags,cont,b in rows:
        if ty!='qp' or u in seen:continue
        seen.add(u); name=title[:145]
        if co and not name.lower().startswith(co.lower()):name=co+': '+name
        if board=='wjec' and subject=='mathematics':
            if any(x.startswith('3310') for x in codes) or b.startswith('Maths-Num'):name='Numeracy: '+name
            elif any(x.startswith('3300') for x in codes):name='Mathematics: '+name
        if tier and tier.lower() not in name.lower():name+=' ('+tier+')'
        if cont:name+=' (contingency)'
        p=dict(year=y,session=f'{mm} {y}',group=co or 'Question paper',title=name,questionPaper=u)
        if tier:p['variant']=tier
        if len(codes)==1:p['code']=next(iter(codes))
        if legacy:p['legacy']=True
        existing=idx[y,mm]
        ms={x[3] for x in existing if x[0]=='ms' and x[7]&codes}
        if not ms:ms={x[3] for x in existing if x[0]=='ms' and x[8]==nm}
        if not ms and co and tier:
            ms={x[3] for x in existing if x[0]=='ms' and x[4]==co and x[11]==cont and len(x[6])>1 and tier in x[6] and slugcode(x[9]).split()[:4]==slugcode(title).split()[:4]}
        if len(ms)==1:p['markScheme']=next(iter(ms))
        ex={x[3]:{'label':next((tag for tag in x[10] if re.search(EX,tag,re.I)),'Resource'),'url':x[3]} for x in existing if x[0]=='extra' and (x[7]&codes or x[8]==nm)}
        if ex:p['extras']=list(ex.values())
        rr=reports[y,mm]
        if len(rr)==1:p['examinerReport']=next(iter(rr))
        out.append(p)
    spec=re.search(r'teaching-from-(202[56])$',q)
    if spec:
        y=int(spec[1]); ss=set()
        for x in kd:
            n=x.get('Name')or'';t=x.get('DocumentType')or'';u=safe(urljoin(h,x.get('Link')or''))
            if u and u not in ss and u.lower().endswith('.pdf') and re.search(r'sample assessment materials|\bSAMs?\b|specimen',t,re.I) and not re.search(r'^mark scheme|mark scheme only|guidance|Welsh medium|Welsh version',n,re.I):
                ss.add(u);c=re.search(COM,n,re.I)
                p=dict(year=y,session=f'Specimen ({y} specification)',group=f'{c[1].title()} {c[2].upper()}' if c else 'Specimen',title=n,questionPaper=u)
                ti=re.search(TIER,n,re.I)
                if ti:p['variant']=ti[1].title()
                out.append(p)
    print(board,subject,q,qid,len(out),sum('markScheme'in x for x in out),flush=True,file=sys.stderr)
    publisher='Eduqas' if 'eduqas.co.uk' in h else 'WJEC'
    return {'label':publisher+(' legacy assessment resources' if legacy else ' assessment resources'),'url':h},out

WJEC={
'art-and-design':('gcse-art-and-design-teaching-from-2025','art-and-design-gcse-legacy'),
'business':('gcse-business-teaching-from-2025','business-gcse-legacy'),
'computer-science':('gcse-computer-science-teaching-from-2025','computer-science-gcse-legacy'),
'built-environment':('gcse-built-environment',None),
'dance':('gcse-dance-teaching-from-2026',None),
'design-and-technology':('gcse-design-and-technology-teaching-from-2026','design-and-technology-gcse-legacy'),
'digital-technology':('gcse-digital-technology-teaching-from-2026','digital-technology-gcse-legacy'),
'drama':('gcse-drama-teaching-from-2025','drama-gcse-legacy'),
'health-and-social-care-and-children-s-care-play-learning-and-development':('gcse-health-and-social-care-and-childcare-teaching-from-2026',None),
'english-language':(None,'english-language-gcse-legacy'),
'english-literature':(None,'english-literature-gcse-legacy'),
'food-preparation-and-nutrition':('gcse-food-and-nutrition-teaching-from-2025','food-and-nutrition-gcse-legacy'),
'french':('gcse-french-teaching-from-2025','french-gcse-legacy'),
'geography':('gcse-geography-teaching-from-2025','geography-gcse-legacy'),
'german':('gcse-german-teaching-from-2025','german-gcse-legacy'),
'history':('gcse-history-teaching-from-2026','history-gcse-legacy'),
'mathematics':('gcse-mathematics-and-numeracy-double-award-teaching-from-2025','mathematics-gcse-legacy'),
'music':('gcse-music-teaching-from-2025','music-gcse-legacy'),
'physical-education':('gcse-physical-education-and-health-teaching-from-2026','physical-education-gcse-legacy'),
'religious-studies':('gcse-religious-studies-teaching-from-2025','religious-studies-gcse-legacy'),
'spanish':('gcse-spanish-teaching-from-2025','spanish-gcse-legacy'),
'welsh-language':('gcse-cymraeg-language-and-literature-teaching-from-2025','welsh-language-gcse-legacy'),
'welsh-second-language':('gcse-core-cymraeg-teaching-from-2025','welsh-second-language-gcse-legacy'),
}
EDUQAS={'food-preparation-and-nutrition':'food-preparation-and-nutrition-gcse'}
CROSSLIST={'electronics','film-studies','geology','latin','sociology'}

def process(route):
    _, subject, site_board=route.split('/')
    board=site_board.split('-')[0]
    if board=='eduqas':
        cur=EDUQAS.get(subject,subject+'-gcse')
        if site_board.endswith(('-a','-b')):cur+='-'+site_board[-1]
        legacy=None
    elif subject in CROSSLIST:
        board='eduqas'
        cur,legacy=subject+'-gcse',None
    else:
        cur,legacy=WJEC.get(subject,(subject+'-gcse',None))
    result={'papers':[]}
    seen=set()
    for is_legacy, slug in ((False,cur),(True,legacy)):
        if not slug:continue
        try:s,papers=hub(board,subject,slug,is_legacy)
        except (OSError, ValueError) as e:
            print(route,slug,str(e),file=sys.stderr,flush=True);continue
        result['legacySource' if is_legacy else 'source']=s
        for paper in papers:
            if paper['questionPaper'] not in seen:
                seen.add(paper['questionPaper']);result['papers'].append(paper)
    if not result['papers']:return route,None
    if 'source' not in result:result['source']=result['legacySource']
    return route,result

if __name__=='__main__':
    site_routes, folder=map(Path,sys.argv[1:3])
    target=[r for r in json.loads(site_routes.read_text()) if r.split('/')[2] in {'wjec','eduqas','eduqas-a','eduqas-b'}]
    with cf.ThreadPoolExecutor(max_workers=8) as pool: result={k:v for k,v in pool.map(process,target) if v}
    for board in ['wjec','eduqas']:
        batch={k:v for k,v in result.items() if k.split('/')[2].split('-')[0]==board}
        (folder/f'gcse-{board}-candidates.json').write_text(json.dumps(batch,ensure_ascii=False))
        print(board,len(batch),sum(len(v['papers']) for v in batch.values()),file=sys.stderr,flush=True)
