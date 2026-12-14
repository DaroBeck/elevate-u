import {allSubjectsForLevel,examBoardsFor,levelLabels,slugify,OTHER_SUBJECTS_LABEL} from '../../src/lib/subjects';
import {getPastPapers} from '../../src/lib/paperCatalog';
import {getCourseOverview} from '../../src/lib/courseOverview';
import {archivePaperGroup,archiveSittingKey} from '../../src/lib/paperPractice';
const data: Record<string,unknown> = {};
for(const level of Object.keys(levelLabels) as (keyof typeof levelLabels)[])for(const subject of allSubjectsForLevel(level))if(subject!==OTHER_SUBJECTS_LABEL)for(const board of examBoardsFor(level,subject)){
 const k=[level,slugify(subject),board.code].join('/');
 const papers=getPastPapers(level,slugify(subject),board.code)?.papers??[];
 const v=getCourseOverview(level,slugify(subject),board.code)??[];
 data[k]={name:subject,board:board.name,papers:papers.map(p=>({y:p.year,s:archiveSittingKey(p),g:archivePaperGroup(p,k),t:p.title,v:p.variant,c:p.code,l:p.qualificationLevel,k:p.kind,q:p.questionPaper,m:p.markScheme,r:p.examinerReport,x:p.modified,z:p.legacy})), variants:v.map(x=>({id:x.id,code:x.code,topics:x.topics?.map(t=>({n:t.number,t:t.title,p:t.assessedIn})),assessments:x.assessments.map(a=>({id:a.id,code:a.code,label:a.label}))}))};
}
console.log(JSON.stringify(data));
