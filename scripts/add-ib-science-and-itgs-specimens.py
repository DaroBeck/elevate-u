"""Add the official public science and legacy ITGS specimen packs by page."""
import json,sys
from pathlib import Path
p=Path(sys.argv[1])
archive=json.loads(p.read_text())
b='https://www.ibo.org/globalassets/new-structure/programmes/dp/pdfs/'
files={k:b+f'{k}-hl-sl-specimen-papers-1a-2b-2-en.pdf' for k in ('biology','chemistry','physics')}
files['itgs']=b+'itgs-specimen-papers-hl-sl-en.pdf'
packs={
 'biology':[(3,21,40),(23,35,35),(45,73,80),(93,107,30),(109,121,25),(131,147,50)],
 'chemistry':[(3,17,40),(19,31,35),(39,67,90),(85,97,30),(99,111,25),(117,133,50)],
 'physics':[(4,26,40),(30,40,20),(46,76,90),(94,110,25),(114,122,20),(126,146,50)],
}
def add(slug,lev,file,year,group,title,q,ms,marks,mins=None,legacy=False,extras=()):
 url=files[file]; key=f'ib/{slug}/{lev}'
 row=dict(kind='specimen',year=year,session=f'Specimen (first assessment {year})',group=group,title=title,questionPaper=f'{url}#page={q}',markScheme=f'{url}#page={ms}',maxMarks=marks)
 if mins:row['durationMinutes']=mins
 if legacy:row['legacy']=True
 if extras:row['extras']=[{'label':name,'url':f'{url}#page={num}'} for name,num in extras]
 ar=archive.setdefault(key,{'source':{'label':'Official IB specimen pack','url':url},'papers':[]})
 if legacy:ar['legacySource']={'label':'Official IB legacy ITGS specimen pack','url':url}
 note='These specimens are for the withdrawn ITGS course. IB replaced ITGS with Digital Society.' if legacy else 'Paper 1A and 1B share one official sitting: 90 minutes at SL, 120 minutes at HL.'
 if not legacy and file in ('chemistry','physics'):note+=' The relevant IB data booklet is required.'
 ar['archiveNote']=note
 if row['questionPaper'] not in {x.get('questionPaper') for x in ar['papers']}:ar['papers'].append(row)
for slug,tuples in packs.items():
 for i,(qp,ms,marks) in enumerate(tuples):
  lv='hl' if i<3 else 'sl'; section=['1A','1B','2'][i%3]; group='Paper 2' if section=='2' else 'Paper 1'
  add(slug,lv,slug,2025,group,'Paper '+section,qp,ms,marks,(150 if lv=='hl' else 90) if section=='2' else None)
it='information-technology-in-a-global-society-itgs'
for lv in ('hl','sl'):
 add(it,lv,'itgs',2016,'Paper 1','Paper 1',3 if lv=='hl' else 45,19 if lv=='hl' else 53,60 if lv=='hl' else 40,135 if lv=='hl' else 90,True)
 add(it,lv,'itgs',2016,'Paper 2','Paper 2',73,81,26,75,True,[('Source booklet',71)])
add(it,'hl','itgs',2016,'Paper 3','Paper 3',107,115,30,75,True,[('Case study',97)])
Path(sys.argv[2]).write_text(json.dumps(archive,ensure_ascii=False))
