import { originalBank } from "./dailyChallengeBank";
import { examBoardsFor,levelLabels,resolveSubjectForLevel,type Level } from "./subjects";
import { foundationMaths,advancedMaths,foundationBiology,advancedBiology,foundationChemistry,advancedChemistry,foundationPhysics,advancedPhysics,type TrailPack,type MethodSeed } from "./arcadeQuestionPacks";
import type { StudySubject } from "./studyWorkspace";

export type ArcadeMethod={prompt:string;choices:string[];correctIndex:number;explanation:string};
export type ArcadeQuestion={id:string;topic:string;difficulty:1|2|3;prompt:string;choices:string[];correctIndex:number;explanation:string;method?:ArcadeMethod};
export const arcadePilotCourses:StudySubject[]=[
  {path:"/gcse/mathematics/aqa",name:"Mathematics",board:"AQA",level:"GCSE"},
  {path:"/gcse/mathematics/edexcel",name:"Mathematics",board:"Edexcel",level:"GCSE"},
  {path:"/gcse/mathematics/ocr",name:"Mathematics",board:"OCR",level:"GCSE"},
  {path:"/gcse/biology/aqa",name:"Biology",board:"AQA",level:"GCSE"},
  {path:"/gcse/chemistry/aqa",name:"Chemistry",board:"AQA",level:"GCSE"},
  {path:"/gcse/physics/aqa",name:"Physics",board:"AQA",level:"GCSE"},
  {path:"/a-level/mathematics/ocr-b",name:"Mathematics B (MEI)",board:"OCR",level:"A Level"},
  {path:"/a-level/biology/ocr-a",name:"Biology A",board:"OCR",level:"A Level"},
  {path:"/a-level/chemistry/edexcel",name:"Chemistry",board:"Edexcel",level:"A Level"},
  {path:"/a-level/physics/aqa",name:"Physics",board:"AQA",level:"A Level"},
  {path:"/igcse/mathematics/edexcel-a",name:"Mathematics A",board:"Edexcel",level:"IGCSE"},
  {path:"/level-3/additional-maths/ocr",name:"Additional Maths (FSMQ)",board:"OCR",level:"Level 3"},
];
const routePattern=/^\/(gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
const mathSubjects=new Set(["mathematics","mathematics-a","mathematics-b","additional-mathematics","additional-maths","further-mathematics","further-maths","mathematics-analysis-and-approaches","mathematics-applications-and-interpretation"]);
const advanced=new Set(["a-level","as-level","higher","advanced-higher"]);
function hash(value:string){let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return h>>>0;}
function shuffleChoice(correct:string,distractors:readonly string[],key:string){
  const all=[correct,...distractors];if(all.length!==4||new Set(all.map(s=>s.trim().toLowerCase())).size!==all.length)return;
  const choices=all.map((value,i)=>({value,i,rank:hash(key+":"+i)})).sort((a,b)=>a.rank-b.rank||a.i-b.i).map(x=>x.value);
  return {choices,correctIndex:choices.indexOf(correct)};
}
function methodSeed(method:MethodSeed,key:string):ArcadeMethod|undefined {
  const [prompt,correct,distractors,explanation]=method,options=shuffleChoice(correct,distractors,key+":method");
  return options?{prompt,explanation,...options}:undefined;
}
function choosePacks(level:string,slug:string):readonly TrailPack[]{
  // International and different domestic boards share these foundational topics;
  // only broadly common, independently authored material is offered here. AS
  // trails deliberately avoid Year 13-only material.
  const senior=advanced.has(level),school=["gcse","igcse","o-level","national-5"].includes(level);
  if(mathSubjects.has(slug))return senior?advancedMaths:school?foundationMaths:level==="level-3"&&slug.includes("additional")?[...foundationMaths,...advancedMaths.filter(p=>["differentiation","integration","quadratics"].includes(p.id))]:level==="level-2"&&slug.includes("further")?[...foundationMaths,advancedMaths[0]]:[];
  if(slug==="biology")return senior?advancedBiology:school?foundationBiology:[];
  if(slug==="chemistry")return senior?advancedChemistry:school?foundationChemistry:[];
  if(slug==="physics")return senior?advancedPhysics:school?foundationPhysics:[];
  return [];
}
const cache=new Map<string,ArcadeQuestion[]>();
export function isArcadeCourse(path:string):boolean{
  if(!routePattern.test(path))return false;
  const [,level,subject,board]=path.split("/");
  if(!Object.hasOwn(levelLabels,level))return false;
  const name=resolveSubjectForLevel(level as Level,subject);
  return Boolean(name&&examBoardsFor(level as Level,name).some(b=>b.code===board));
}
export function getArcadeQuestions(coursePath:string):ArcadeQuestion[]{
  if(cache.has(coursePath))return cache.get(coursePath)!;
  if(!isArcadeCourse(coursePath))return [];
  const [,level,slug]=coursePath.split("/");
  const prefix=coursePath.slice(1).replaceAll("/","-");
  const curated=choosePacks(level,slug).flatMap(p=>p.questions.flatMap((seed,index)=>{
    const [prompt,correct,distractors,explanation,method]=seed,id=prefix+"-trail-"+p.id+"-"+(index+1),opts=shuffleChoice(correct,distractors,id);
    if(!opts)return [];
    return [{id,topic:p.topic,difficulty:(index+1) as 1|2|3,prompt,explanation,...opts,...(method?{method:methodSeed(method,id)}:{})}];
  }));
  // The existing independent daily challenge bank adds a general mixed-revision
  // set. Its questions are not labelled as exact syllabus subtopic matches.
  // Duplicate options (even in older content) are excluded before play.
  const mixed=(originalBank((level==="higher"||level==="advanced-higher")?"a-level":level,slug)??[]).flatMap((lane,laneIndex)=>lane.flatMap((seed,index)=>{
    const [prompt,correct,a,b,c,explanation]=seed,id=prefix+"-mixed-"+laneIndex+"-"+index,opts=shuffleChoice(correct,[a,b,c],id);
    if(!opts||curated.some(q=>q.prompt===prompt))return [];
    return [{id,topic:"Mixed revision",difficulty:(laneIndex?3:1) as 1|2|3,prompt,explanation,...opts}];
  }));
  const result=[...curated,...mixed];if(cache.size>2000)cache.clear();cache.set(coursePath,result);return result;
}
