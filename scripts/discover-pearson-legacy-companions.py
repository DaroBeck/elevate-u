#!/usr/bin/env python3
"""Read-only official Pearson historical assessment companion discovery. No rehosting."""
from importlib.machinery import SourceFileLoader
from pathlib import Path
import argparse,concurrent.futures as futures,urllib.request as request
import json,glob,re,urllib.parse as p,collections
ROOT=Path(__file__).resolve().parents[1]
m=SourceFileLoader('discover',str(ROOT/'scripts/discover-pearson-legacy-archive.py')).load_module()
def discover(index_rows,support_rows):
 seen=m.existing_urls(); aliases={m.directory_alias(u) for u in seen}; routes=m.historical_routes()
 explicit={
  ('legacy-pearson-gce-2008','Mathematics (modular)'):{'9371'},
  ('legacy-pearson-gce-2008','Design and Technology Product Design'):{'9PD01','9RM01','9GR01'},
  ('legacy-pearson-gce-2008','Global Development'):{'9GL01','8GL01'},
  ('legacy-pearson-gce-2008','Business Studies and Economics'):{'9BS01','9EB01'},
  ('legacy-pearson-gcse-specifications','Mathematics A'):{'GCSE10-MATHSA'},
  ('legacy-pearson-ial-2013','Mathematics (modular)'):{'IAL-MATHS'},
  ('legacy-pearson-ial-2013','Accounting'):{'IAL-ACCOUNTING'},
  ('legacy-pearson-ial-2013','Law'):{'IAL-LAW'},
  ('legacy-pearson-igcse-specifications','Human Biology'):{'IGCSE-HUM-BIO'},
  ('legacy-pearson-igcse-specifications','Mathematics A'):{'IGCSE-MATHSA'},
  ('legacy-pearson-igcse-specifications','Accounting'):{'IGCSE-ACCOUNTING'},
 }
 kind_map={
 'listening-examinations-mp3':'Listening audio companion','sample-assessment-material':'Sample assessment materials','specimen-paper-and-mark-scheme':'Specimen paper and mark scheme',
 'practice-paper':'Practice paper','practice-mark-scheme':'Practice mark scheme','exam-data-file':'Exam data file companion','resource-booklet':'Paper insert or companion',
 'modified-question-paper':'Modified question paper','moderator-report':'Moderator report','examiner-feedback':'Examiner feedback',
 'raw-marks-to-ums-conversion':'Raw marks to UMS conversion','grade-boundaries':'Grade boundaries',
 'exemplar-material':'Marked exemplar','exemplar-coursework-material':'Coursework exemplar','exemplar-exam-material':'Exam exemplar','student-work-and-commentaries':'Student work and commentary'}
 # Recover publisher's non-numeric IGCSE/IAL subject facets directly from the
 # already verified specification URL metadata, not inferred from subject name.
 known_index=collections.defaultdict(set)
 for hit in index_rows+support_rows:
   known_index[p.unquote(hit.get('url','')).lower()].update(v.split('/')[-1].upper() for v in hit['category'] if 'Specification-Code/' in v)
 for key,(group,record) in routes.items():
  if group not in ('legacy-pearson-ial-2013','legacy-pearson-igcse-specifications'):continue
  codes=set()
  for resource in record.get('resources',[]):codes.update(known_index.get(p.urlparse(p.unquote(resource['href'])).path.lower(),set()))
  if codes:explicit.setdefault((group,record['title']),set()).update(codes)
 found=[];counts=collections.Counter()
 for h in support_rows:
   u=p.unquote(h.get('url','')); match=re.search(r'^/content/dam/pdf/([^/]+)/([^/]+)/(\d{4})/',u,re.I)
   if not match or h.get('gating') is not False or not u.lower().endswith(('.pdf','.zip','.mp3')):continue
   route=routes.get(tuple(m.norm(v) for v in match.groups()))
   if not route:continue
   group,record=route;title=h.get('title','');desc=h.get('description','');cats=h.get('category',[])
   if re.search(r'\b(welsh|translation|shadow|secure|confidential|draft|erratum|unreleased|for teachers only)\b',title+' '+desc+' '+u,re.I):continue
   kind=next((kind_map[t.lower()] for t in m.facets(h,'Document-Type') if t.lower() in kind_map),None)
   if not kind:continue
   dates=m.facets(h,'Exam-Series')
   secure=[v.lower() for v in cats if 'secure-content' in v.lower()]
   if any(v!='pearson-uk:secure-content/silver' for v in secure) or secure and len(dates)!=1:continue
   if dates and (len(dates)!=1 or not re.fullmatch(r'[A-Za-z]+-20(?:0\d|1\d|20)',dates[0])):continue
   if kind in ['Listening audio companion','Paper insert or companion','Modified question paper','Moderator report','Examiner feedback','Exam data file companion','Grade boundaries','Raw marks to UMS conversion'] and not dates:continue
   permitted=explicit.get((group,record['title']))
   if group=='legacy-pearson-igcse-2003':permitted=set(record['code'].split(' / '))
   if permitted is None:
    permitted=set(re.findall(r'\b[0-9XY][A-Z]{1,3}\d{1,2}\b',record.get('code','').upper()))
   tags={v.upper() for v in m.facets(h,'Specification-Code')}
   if permitted and tags and not permitted.intersection(tags):continue
   if (group,record['title']) in explicit and not permitted.intersection(tags):continue
   if kind=='Listening audio companion':
    # Only language listening resources. No Music/Drama recordings or body fetch.
    if not u.lower().endswith('.mp3') or not re.search(r'Arabic|Chinese|French|German|Greek|Italian|Japanese|Russian|Spanish|Urdu|English|Hindi|Bengali|Gujarati|Turkish',record['title'],re.I):continue
   elif u.lower().endswith('.mp3'):continue
   if u.lower().endswith('.zip') and re.search(r'Music|Drama|Performing Arts',record['title'],re.I):continue
   if u.lower().endswith('.zip') and kind not in ['Modified question paper','Exam data file companion','Sample assessment materials','Practice paper','Marked exemplar','Coursework exemplar','Exam exemplar']:continue
   href='https://qualifications.pearson.com'+p.quote(u,safe='/%._()-')
   if m.signature(href) in seen or m.directory_alias(href) in aliases:continue
   # Preserve exact type; never count a language audio/transcript as a written QP.
   label='Pearson Edexcel · '+kind
   if dates:label+=' · '+dates[0].replace('-',' ')
   if kind in ['Listening audio companion','Exam data file companion','Paper insert or companion','Examiner feedback','Marked exemplar','Coursework exemplar','Exam exemplar','Student work and commentary','Raw marks to UMS conversion','Grade boundaries']:
    # Use actual component where possible, without false question-paper wording.
    label+=' · '+record['title']
    if tags:label+=' · '+' / '.join(sorted(permitted.intersection(tags) or tags))
    label+=' · '+p.unquote(u).split('/')[-1]
   elif title:label+=' · '+title
   if kind in ['Sample assessment materials','Specimen paper and mark scheme','Practice paper','Practice mark scheme'] and desc and len(desc)<100:label+=' · '+desc
   if href.endswith('.zip'):label+=' (ZIP)'
   found.append({'route':[group,record['title']],'label':label[:250],'href':href,'headOnly':kind=='Listening audio companion' or bool(re.search(r'Music',record['title'],re.I))})
   seen.add(m.signature(href));counts[(group,record['title'])]+=1
 return found

def verify(item):
 try:
  method="HEAD" if item.get("headOnly") else "GET"
  headers={"User-Agent":"Mozilla/5.0"}
  if method=="GET":headers["Range"]="bytes=0-15"
  with request.urlopen(request.Request(item["href"],method=method,headers=headers),timeout=25) as response:
   actual=p.urlparse(response.geturl())
   if actual.hostname!="qualifications.pearson.com" or not p.unquote(actual.path).lower().startswith("/content/dam/pdf/"):
    raise ValueError("Not original public publisher path")
   if method=="HEAD":
    if response.status != 200 or response.geturl() != item["href"]:
     raise ValueError("No exact public original response")
    # Language recordings and Music-related PDFs: do not retrieve the media/file body.
    content_type=response.headers.get("Content-Type","").lower()
    if item["href"].lower().endswith(".mp3") and not content_type.startswith(("audio/mpeg","audio/mp3","application/octet-stream")):
     raise ValueError("Not a language listening audio content type")
    if item["href"].lower().endswith(".pdf") and not content_type.startswith("application/pdf"):
     raise ValueError("Not a PDF content type")
    if int(response.headers.get("Content-Length","0"))<=0:
     raise ValueError("No file size confirmed")
   else:
    data=response.read(16)
    expected=b"%PDF-" if item["href"].lower().endswith(".pdf") else b"PK\x03\x04"
    if not data.startswith(expected):raise ValueError("Unexpected document format")
   return {**item,"verified":True}
 except Exception as e:
  return {**item,"verified":False,"error":str(e)}

def main():
 parser=argparse.ArgumentParser(description="Find verified official historical Pearson assessment companions, samples, and published exemplars.")
 parser.add_argument("--cache-dir",required=True,type=Path)
 parser.add_argument("--workers",default=12,type=int)
 parser.add_argument("--limit",default=0,type=int)
 args=parser.parse_args()
 cache=args.cache_dir;cache.mkdir(parents=True,exist_ok=True)
 groups=[
  ("Listening-Examinations-MP3",),
  ("Sample-assessment-material","Specimen-paper-and-mark-scheme","Practice-paper","Practice-mark-scheme"),
  ("Exam-data-file","Resource-booklet","Modified-question-paper","Moderator-report","Examiner-feedback","RAW-marks-to-UMS-conversion","Grade-boundaries"),
  ("Exemplar-material","Exemplar-coursework-material","Exemplar-exam-material","Student-work-and-commentaries")]
 index=m.public_index(cache);support=m.public_index(cache,groups=groups,cache_name="companion-index.json")
 items=discover(index,support);print(len(items),"new candidates",flush=True)
 checked=cache/"companions-checked.jsonl";done={}
 if checked.exists():
  for line in checked.read_text().splitlines():
   try:
    row=json.loads(line);done[row["href"]]=row
   except ValueError:pass
 remaining=[x for x in items if x["href"] not in done]
 if args.limit:remaining=remaining[:args.limit]
 with futures.ThreadPoolExecutor(max_workers=max(1,min(args.workers,18))) as pool:
  for future in futures.as_completed([pool.submit(verify,x) for x in remaining]):
   row=future.result();done[row["href"]]=row
   with checked.open("a") as out:out.write(json.dumps(row,ensure_ascii=False)+"\n")
 grouped=collections.defaultdict(list);present={x["href"] for x in items};unique=set()
 for row in sorted(done.values(),key=lambda x:x["href"]):
  if not row["verified"] or row["href"] not in present:continue
  group,title=row["route"];route=group+"/"+m.slug(title)
  identity=(route,p.unquote(row["href"]).rsplit("/",1)[-1].lower())
  if identity in unique:continue
  unique.add(identity);grouped[route].append({k:row[k] for k in ["label","href"]})
 output=cache/"companions-verified-review.json"
 output.write_text(json.dumps(grouped,ensure_ascii=False,indent=2)+"\n")
 print(sum(map(len,grouped.values())),"verified companion links in",output)

if __name__=="__main__":main()
