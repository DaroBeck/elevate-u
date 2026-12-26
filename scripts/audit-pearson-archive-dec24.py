#!/usr/bin/env python3
"""Audit original-resource URL additions against the pre-expansion source snapshot."""
import argparse,re,json,pathlib,urllib.parse as p,collections
parser=argparse.ArgumentParser(description='Count distinct nightly Pearson public resource URLs relative to a clean source baseline, not reused placements.')
parser.add_argument('--baseline-src',required=True,type=pathlib.Path)
parser.add_argument('--json-output',type=pathlib.Path)
args=parser.parse_args()
base=args.baseline_src
def sig(u):
 u=p.unquote(u).split('#')[0].split('?')[0].lower()
 return re.sub(r'^http://qualifications\.pearson\.com/','https://qualifications.pearson.com/',u)
def alias(u):
 u=sig(u)
 if not u.startswith('https://qualifications.pearson.com/content/dam/pdf/'):return u
 parts=u.split('/');return '/'.join(re.sub(r'[^a-z0-9]+','',x) for x in parts[:-1])+'/'+parts[-1]
seen=set();aliases=set()
for f in base.rglob('*'):
 if f.suffix in ('.ts','.tsx','.json') and f.stat().st_size<40_000_000:
  for u in re.findall(r'https?://[^\s\"\'<>\\]+',f.read_text(errors='ignore')):seen.add(sig(u));aliases.add(alias(u))
compact=json.load(open(base/'lib/paperArchives/addons/pearson-legacy-subjects.json'))
for row in compact['rows']:
 for v in row:
  if isinstance(v,str) and re.match(r'^\d+\|',v):
   i,n=v.split('|',1);u='https://qualifications.pearson.com/content/dam/pdf/'+compact['prefixes'][int(i)]+n;seen.add(sig(u));aliases.add(alias(u))
ROOT=pathlib.Path(__file__).resolve().parents[1]/'src/lib/paperArchives/addons'
def docs(x):
 if isinstance(x,dict):
  if 'href' in x and 'label' in x:yield x
  else:
   for k,v in x.items():
    if k!='sources':yield from docs(v)
 elif isinstance(x,list):
  for v in x:yield from docs(v)
rows=[]
for f in ROOT.glob('pearson-*.json'):
 if 'dec24' not in f.name:continue
 for x in docs(json.load(open(f))):rows.append((f.name,x))
for group in json.load(open(ROOT/'t-levels-legacy-archive-20261220.json')):
 for record in group['records']:
  if '(Pearson, Gen 1)' in record['title']:
   for x in record['resources']:rows.append(('Pearson Gen1 T Level',x))
new=set();reused=[];new_kinds=collections.Counter();duplicates=[];same_alias=[];new_files=collections.Counter()
for f,x in rows:
 s=sig(x['href']);a=alias(s)
 if s in seen:
  reused.append((f,x));continue
 if s in new:duplicates.append((f,x));continue
 if a in aliases:
  same_alias.append((f,x));continue
 new.add(s);aliases.add(a)
 kind=x['label'].split(' · ')[1] if ' · ' in x['label'] else x['label']
 new_kinds[kind]+=1;new_files[f]+=1
print('placements',len(rows),'new',len(new),'reused baseline',len(reused),'dup new',len(duplicates),'alias-only baseline/dup',len(same_alias))
print('kinds',new_kinds)
print('alias-only',[(f,x['href']) for f,x in same_alias][:10])
print('reused families',collections.Counter(f for f,x in reused))
if args.json_output:
 args.json_output.write_text(json.dumps({'netNew':len(new),'reusedPlacements':len(reused),'duplicates':duplicates,'aliasOnly':same_alias,'kinds':dict(new_kinds),'newFiles':dict(new_files)},ensure_ascii=False,indent=2)+'\n')
