import { planCoursePattern } from "./planResourceLinks";
import { assessmentScore, validAssessmentDate, type SchoolAssessment } from "./schoolAssessments";

/** Weights are basis points of the final percentage: 25.50% = 2550.
 * Explicit integer weights avoid floating-point drift at the 100% boundary. */
export type GradeComponent={id:string;label:string;weightBp:number;assessmentId?:string};
export type SchoolGradeBand={id:string;label:string;minimumBp:number};
export type SchoolGradePlan={id:string;title:string;coursePath:string;subject:string;term:string;components:GradeComponent[];bands:SchoolGradeBand[];targetBp?:number;createdAt:number;updatedAt:number};
export type GradePlanDraft=Omit<SchoolGradePlan,"id"|"createdAt"|"updatedAt">;
const tidy=(v:unknown,max:number)=>typeof v==="string"?v.trim().slice(0,max):"";
const idValid=(v:unknown):v is string=>typeof v==="string"&&/^[\w-]{1,128}$/.test(v);
const stamp=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const bp=(v:unknown,minimum=0):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=minimum&&v<=10000;
const normal=(v:string)=>v.trim().normalize("NFKC").toLowerCase().replace(/\s+/g," ");
export const sameSchoolTerm=(a:string|undefined,b:string)=>normal(a??"")===normal(b);

export function percentageToBp(value:string):number|undefined {
  if(!/^\d{1,3}(?:\.\d{1,2})?$/.test(value.trim()))return;
  const [whole,decimal=""]=value.trim().split(".");
  const n=Number(whole)*100+Number(decimal.padEnd(2,"0"));
  return bp(n)?n:undefined;
}
export const bpToPercentage=(value:number)=>String(value/100);

export function cleanSchoolGradePlan(value:unknown):SchoolGradePlan|undefined{
  if(!value||typeof value!=="object"||Array.isArray(value))return;
  const row=value as Record<string,unknown>;
  const title=tidy(row.title,120),subject=tidy(row.subject,120),term=tidy(row.term,70);
  if(!idValid(row.id)||!title||!subject||!term||typeof row.coursePath!=="string"||row.coursePath.length>210||!planCoursePattern.test(row.coursePath)||!stamp(row.createdAt)||!stamp(row.updatedAt)||row.updatedAt<row.createdAt)return;
  if(!Array.isArray(row.components)||!row.components.length||row.components.length>50||!Array.isArray(row.bands)||row.bands.length>20)return;
  const ids=new Set<string>(),assessmentIds=new Set<string>();
  const components:GradeComponent[]=[];
  for(const raw of row.components){
    if(!raw||typeof raw!=="object"||Array.isArray(raw)||!idValid(raw.id)||ids.has(raw.id)||!tidy(raw.label,120)||!bp(raw.weightBp,1))return;
    if(raw.assessmentId!==undefined&&(!idValid(raw.assessmentId)||assessmentIds.has(raw.assessmentId)))return;
    ids.add(raw.id);if(raw.assessmentId)assessmentIds.add(raw.assessmentId);
    components.push({id:raw.id,label:tidy(raw.label,120),weightBp:raw.weightBp,...(raw.assessmentId?{assessmentId:raw.assessmentId}:{})});
  }
  const bands:SchoolGradeBand[]=[];const bandIds=new Set<string>(),thresholds=new Set<number>(),bandLabels=new Set<string>();
  for(const raw of row.bands){
    if(!raw||typeof raw!=="object"||Array.isArray(raw)||!idValid(raw.id)||bandIds.has(raw.id)||!tidy(raw.label,40)||!bp(raw.minimumBp)||thresholds.has(raw.minimumBp)||bandLabels.has(normal(tidy(raw.label,40))))return;
    bandIds.add(raw.id);thresholds.add(raw.minimumBp);bandLabels.add(normal(tidy(raw.label,40)));bands.push({id:raw.id,label:tidy(raw.label,40),minimumBp:raw.minimumBp});
  }
  if(row.targetBp!==undefined&&!bp(row.targetBp))return;
  return {id:row.id,title,subject,term,coursePath:row.coursePath,components,bands:bands.sort((a,b)=>b.minimumBp-a.minimumBp),...(row.targetBp!==undefined?{targetBp:row.targetBp as number}:{}),createdAt:row.createdAt,updatedAt:row.updatedAt};
}

export function parseSchoolGradePlans(raw:string|null):SchoolGradePlan[]|null{
  if(raw===null)return [];
  if(raw.length>2_000_000)return null;
  try{
    const items:unknown=JSON.parse(raw);
    if(!Array.isArray(items)||items.length>100)return null;
    const seen=new Set<string>(),out:SchoolGradePlan[]=[];
    for(const item of items){const plan=cleanSchoolGradePlan(item);if(!plan||seen.has(plan.id))return null;seen.add(plan.id);out.push(plan);}
    return out;
  }catch{return null;}
}

export type GradeComponentResult={component:GradeComponent;assessment?:SchoolAssessment;state:"scored"|"pending"|"invalid";percentage?:number;weightedPoints?:number;message?:string};
export type GradePlanResult={components:GradeComponentResult[];totalWeightBp:number;scoredWeightBp:number;pendingWeightBp:number;issues:string[];scoredAverage?:number;weightedPoints?:number;finalPercentage?:number;band?:string;target?:{requiredAverage?:number;possible:boolean;reached?:boolean;message:string}};

export function gradePlanResult(plan:SchoolGradePlan,assessments:readonly SchoolAssessment[],today:string):GradePlanResult{
  const candidates=new Map(assessments.map(row=>[row.id,row]));
  const seen=new Set<string>();
  const issues:string[]=[];
  const totalWeightBp=plan.components.reduce((sum,row)=>sum+row.weightBp,0);
  if(totalWeightBp!==10000)issues.push("Component weights must total exactly 100% before calculating a result.");
  if(!validAssessmentDate(today))issues.push("Current assessment date is unavailable.");
  const components:GradeComponentResult[]=plan.components.map(component=>{
    if(!component.assessmentId)return {component,state:"pending"};
    if(seen.has(component.assessmentId))return {component,state:"invalid",message:"This assessment is linked twice."};
    seen.add(component.assessmentId);
    const assessment=candidates.get(component.assessmentId);
    if(!assessment)return {component,state:"invalid",message:"The linked assessment cannot be found; choose a replacement or mark this component pending."};
    if(assessment.coursePath!==plan.coursePath||!sameSchoolTerm(assessment.term,plan.term))return {component,assessment,state:"invalid",message:"The assessment's exact course or term does not match this gradebook."};
    const percentage=assessmentScore(assessment);
    if(percentage===undefined||!Number.isFinite(percentage)||percentage<0||percentage>100)return {component,assessment,state:"invalid",message:"This assessment has no numeric mark. School grade-only records stay separate."};
    if(assessment.date>today)return {component,assessment,state:"invalid",message:"A future assessment cannot supply a completed mark."};
    return {component,assessment,state:"scored",percentage,weightedPoints:percentage*component.weightBp/10000};
  });
  const invalid=components.filter(c=>c.state==="invalid");
  issues.push(...invalid.map(c=>c.component.label+": "+c.message));
  const scoredWeightBp=components.filter(c=>c.state==="scored").reduce((sum,c)=>sum+c.component.weightBp,0);
  const pendingWeightBp=components.filter(c=>c.state==="pending").reduce((sum,c)=>sum+c.component.weightBp,0);
  const result:GradePlanResult={components,totalWeightBp,scoredWeightBp,pendingWeightBp,issues};
  if(issues.length)return result;
  const weightedPoints=components.reduce((sum,c)=>sum+(c.weightedPoints??0),0);
  result.weightedPoints=weightedPoints;
  if(scoredWeightBp>0)result.scoredAverage=weightedPoints*10000/scoredWeightBp;
  if(pendingWeightBp===0&&scoredWeightBp===10000){
    result.finalPercentage=weightedPoints;
    // Band labels are manually configured by the learner. No default cutoffs.
    result.band=[...plan.bands].sort((a,b)=>b.minimumBp-a.minimumBp).find(b=>weightedPoints*100+1e-7>=b.minimumBp)?.label;
  }
  if(plan.targetBp!==undefined&&scoredWeightBp>0){
    const target=plan.targetBp/100;
    if(pendingWeightBp===0)result.target={possible:weightedPoints+1e-9>=target,reached:weightedPoints+1e-9>=target,message:weightedPoints+1e-9>=target?"The completed weighted score meets this target.":"The completed weighted score is below this target."};
    else{
      const required=(target-weightedPoints)*10000/pendingWeightBp;
      result.target={possible:required<=100+1e-9,requiredAverage:Math.max(0,required),message:required>100+1e-9?"This target is mathematically unreachable with the current marks and remaining weights.":required<=0?"The recorded contributions already reach this target, even with zero from the remaining components.":"Average percentage required across all explicitly pending weighted components."};
    }
  }
  return result;
}
