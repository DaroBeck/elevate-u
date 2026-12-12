"""References to public IB specimen packs, with verified page offsets."""
import json,sys
from pathlib import Path
base='https://www.ibo.org/globalassets/new-structure/'
hub='https://www.ibo.org/en/programmes/diploma-programme/assessment-and-exams/sample-exam-papers/'
prefix=base+'programmes/dp/pdfs/'
files={
 'lit1':prefix+'english-a-literature-hl-paper-1-en.pdf',
 'lit2':prefix+'english-a-literature-hl-sl-paper-2-en.pdf',
 'eng':prefix+'english-b-hl-sl-specimen-papers-en.pdf',
 'geo':prefix+'geography-hl-specimen-papers-1-2-3-en.pdf',
 'his1':prefix+'history-hl-sl-paper-1-en.pdf',
 'his2':prefix+'history-hl-sl-specimen-paper-2-en.pdf',
 'his3':prefix+'history-hl-paper-3-history-of-africa-and-the-middle-east-en.pdf',
 'ds':prefix+'digital-society-hl-sl-specimen-papers-1-2-3-en.pdf',
 'aa':base+'university-admission/pdfs/dp-mathematics-analysis-and-approaches-specimen-papers-en.pdf',
 'ai':base+'university-admission/pdfs/dp-mathematics-applications-and-interpretation-specimen-papers-en.pdf',
}
archive={}
notes={'language-b':'These specimens cover English B, not every Language B option.','history':'The Paper 1 specimen requires a source booklet that is not linked in the public pack.','mathematics-analysis-and-approaches':'For the official AA formula booklet, check with your school.','mathematics-applications-and-interpretation':'For the official AI formula booklet, check with your school.'}
def page(file,num):return files[file]+f'#page={num}'
def add(slug,lv,n,y,f,q,m,minutes=None,marks=None,label='',extras=None):
 key=f'ib/{slug}/{lv}'; group=f'Paper {n}'
 p=dict(kind='specimen',year=y,session=f'Specimen (first assessment {y})',group=group,title=group+(f' · {label}' if label else ''),questionPaper=page(f,q))
 if m:p['markScheme']=page(f,m)
 if minutes:p['durationMinutes']=minutes
 if marks:p['maxMarks']=marks
 if extras:p['extras']=[{'label':a,'url':b} for a,b in extras]
 default={'source':{'label':'IB public sample and specimen papers','url':hub},'papers':[]}
 if slug in notes:default['archiveNote']=notes[slug]
 archive.setdefault(key,default)['papers'].append(p)
for lv in ['sl','hl']:
 add('language-a-literature',lv,1,2021,'lit1',1 if lv=='hl' else 5,9,135 if lv=='hl' else 75,40 if lv=='hl' else 20,'English A Literature')
 for slug in ['language-a-literature','language-a-language-and-literature']:
  add(slug,lv,2,2021,'lit2',1,None,105,30,'English A')
 add('language-b',lv,1,2020,'eng',3 if lv=='hl' else 41,None,90 if lv=='hl' else 75,30,'English B Writing')
 audio=prefix+f'2020_may_english_b_{lv}_paper_two_listening.mp3'
 add('language-b',lv,2,2020,'eng',5 if lv=='hl' else 43,13 if lv=='hl' else 51,60 if lv=='hl' else 45,25,'English B Listening',[('Listening audio',audio)])
 add('language-b',lv,2,2020,'eng',17 if lv=='hl' else 55,36 if lv=='hl' else 72,60,40,'English B Reading',[('Reading text booklet',page('eng',29 if lv=='hl' else 67))])
 add('geography',lv,1,2019,'geo',4 if lv=='hl' else 92,22,135 if lv=='hl' else 90,60 if lv=='hl' else 40,extras=[('Resource booklet',page('geo',16))])
 add('geography',lv,2,2019,'geo',46,68,75,50,extras=[('Resource booklet',page('geo',62))])
 add('history',lv,1,2017,'his1',1,None,60,24)
 add('history',lv,2,2017,'his2',2,7,90,30)
 add('digital-society',lv,1,2024,'ds',3 if lv=='hl' else 73,11 if lv=='hl' else 81,135 if lv=='hl' else 90,52 if lv=='hl' else 40)
 add('digital-society',lv,2,2024,'ds',37,45,75,24,extras=[('Source booklet',page('ds',33))])
add('geography','hl',3,2019,'geo',78,80,60,28)
add('history','hl',3,2017,'his3',1,6,150,45,'Africa and the Middle East')
add('digital-society','hl',3,2024,'ds',57,65,75,30,extras=[('Source booklet',page('ds',53)),('Pre-released statement',page('ds',97))])
for key,slug,qp,ms in [
 ('aa','mathematics-analysis-and-approaches',[3,35,63,77,100],[19,47,68,89,112]),
 ('ai','mathematics-applications-and-interpretation',[3,43,65,83,117],[27,51,73,103,127]),
]:
 for i,(lv,n,m,marks) in enumerate([('hl',1,120,110),('hl',2,120,110),('hl',3,60,55),('sl',1,90,80),('sl',2,90,80)]):
  add(slug,lv,n,2021,key,qp[i],ms[i],m,marks)
assert len(archive)==16 and sum(len(x['papers']) for x in archive.values())==37
Path(sys.argv[1]).write_text(json.dumps(archive,ensure_ascii=False))
