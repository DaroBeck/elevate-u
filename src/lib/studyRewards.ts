import { dayKey, type HubActivity } from "./hubActivity";
import type { PlannerEntry } from "./studyPlanner";
import type { Mistake } from "./studyWorkspace";

/** Permanent cosmetics + finite XP receipts. No spending or XP per hour.
 * A given quest/period can grant once, and old reward pools never change. */
export const REWARD_ITEMS = {
  "seed-lavender": { name: "Lavender seed", icon: "🪻", collection:"Cottage", rarity:"Common" },
  "seed-sunflower": { name: "Sunflower seed", icon: "🌻", collection:"Cottage", rarity:"Common" },
  "decor-lantern": { name: "Garden lantern", icon: "🏮", collection:"Moon garden", rarity:"Common" },
  "decor-bench": { name: "Garden bench", icon: "🪑", collection:"Scholar's retreat", rarity:"Common" },
  "decor-pond": { name: "Little pond", icon: "💧", collection:"Water garden", rarity:"Common" },
  "decor-path": { name: "Stepping stone", icon: "🪨", collection:"Cottage", rarity:"Common" },
  "seed-daisy": { name:"Daisy seed",icon:"🌼",collection:"Cottage",rarity:"Common" },
  "seed-tulip": { name:"Tulip seed",icon:"🌷",collection:"Cottage",rarity:"Common" },
  "seed-rose": { name:"Rose seed",icon:"🌹",collection:"Scholar's retreat",rarity:"Uncommon" },
  "seed-fern": { name:"Woodland fern",icon:"🌿",collection:"Woodland",rarity:"Uncommon" },
  "seed-moonflower": { name:"Moonflower seed",icon:"🌙",collection:"Moon garden",rarity:"Rare" },
  "seed-succulent": { name:"Succulent",icon:"🪴",collection:"Scholar's retreat",rarity:"Uncommon" },
  "decor-birdhouse": { name:"Birdhouse",icon:"🐦",collection:"Woodland",rarity:"Uncommon" },
  "decor-fountain": { name:"Fountain",icon:"⛲",collection:"Water garden",rarity:"Rare" },
  "decor-bridge": { name:"Little bridge",icon:"🌉",collection:"Water garden",rarity:"Uncommon" },
  "decor-butterfly": { name:"Butterfly ornament",icon:"🦋",collection:"Moon garden",rarity:"Uncommon" },
  "decor-fence": { name:"Garden fence",icon:"🪵",collection:"Cottage",rarity:"Common" },
  "decor-book-nook": { name:"Reading nook",icon:"📚",collection:"Scholar's retreat",rarity:"Rare" },
  "decor-flowerpot": { name:"Terracotta pot",icon:"🏺",collection:"Cottage",rarity:"Common" },
  "decor-mushrooms": { name:"Woodland mushrooms",icon:"🍄",collection:"Woodland",rarity:"Uncommon" },
} as const;
export type RewardItem = keyof typeof REWARD_ITEMS;
export type QuestWindow = "daily" | "weekly" | "monthly" | "seasonal";
type Metric = "minutes"|"tasks"|"recall"|"days"|"papers"|"plans"|"subjects"|"methods"|"intentions"|"improvement"|"reviews";
export const QUEST_STYLES = [
  {id:"balanced",label:"Balanced",description:"Small, varied actions"},
  {id:"focus",label:"Focus",description:"Intentional study time"},
  {id:"recall",label:"Recall",description:"Questions and corrections"},
  {id:"planner",label:"Planner",description:"Complete study blocks"},
  {id:"papers",label:"Exam prep",description:"Logged past papers"},
] as const;
export type QuestStyle = typeof QUEST_STYLES[number]["id"];
type QuestSpec = {
  id: string; window: QuestWindow; label: string; description: string; metric: Metric;
  unit: string; target: number; href: string; rewards: readonly RewardItem[]; xp: number;
  spotlight?:true; legacy?:true;
};
const hub="/hub", planHref="/hub?view=plan", reviewHref="/hub?view=mistakes", papersHref="/hub?view=papers";
export const QUESTS: readonly QuestSpec[] = [
  { id:"focus",window:"daily",label:"Make a little time",description:"Log ten minutes of focused study.",metric:"minutes",unit:"min",target:10,href:hub,rewards:["seed-lavender","seed-sunflower"],xp:10,legacy:true },
  { id:"follow-through",window:"daily",label:"Follow through",description:"Finish one planned block, logged paper or homework session.",metric:"tasks",unit:"task",target:1,href:planHref,rewards:["decor-path","decor-lantern"],xp:10,legacy:true },
  { id:"recall",window:"daily",label:"Practise recall",description:"Mark three questions or review a saved mistake.",metric:"recall",unit:"steps",target:3,href:reviewHref,rewards:["seed-sunflower","seed-lavender"],xp:10,legacy:true },
  { id:"intentional",window:"daily",label:"Study with intention",description:"Log a five-minute session with a subject or study activity attached.",metric:"intentions",unit:"session",target:1,href:hub,rewards:["seed-daisy","decor-flowerpot"],xp:10 },
  { id:"paper-day",window:"daily",label:"Paper practice",description:"Finish a logged past-paper session.",metric:"papers",unit:"paper",target:1,href:papersHref,rewards:["seed-tulip","decor-fence"],xp:10 },
  { id:"spotlight",window:"daily",label:"Daily spotlight",description:"Try a different kind of study.",metric:"minutes",unit:"min",target:20,href:hub,rewards:["seed-daisy","seed-tulip","decor-flowerpot","decor-fence"],xp:15,spotlight:true },
  { id:"steady-days",window:"weekly",label:"Small steps",description:"Study on three different days this week.",metric:"days",unit:"days",target:3,href:hub,rewards:["decor-bench","decor-pond"],xp:30,legacy:true },
  { id:"weekly-plan",window:"weekly",label:"Keep your promises to yourself",description:"Complete two planned blocks, logged papers or homework sessions.",metric:"tasks",unit:"tasks",target:2,href:planHref,rewards:["decor-lantern","decor-bench"],xp:30,legacy:true },
  { id:"weekly-review",window:"weekly",label:"Learn from mistakes",description:"Review two different saved mistakes this week, or mark six questions.",metric:"recall",unit:"steps",target:6,href:reviewHref,rewards:["decor-pond","decor-path"],xp:30,legacy:true },
  { id:"weekly-methods",window:"weekly",label:"Mix it up",description:"Try two different study activities, such as notes and practice.",metric:"methods",unit:"methods",target:2,href:hub,rewards:["seed-fern","seed-succulent"],xp:25 },
  { id:"weekly-subjects",window:"weekly",label:"Across the desk",description:"Log study for two different subjects, if you study more than one.",metric:"subjects",unit:"subjects",target:2,href:hub,rewards:["decor-birdhouse","decor-butterfly"],xp:25 },
  { id:"weekly-improve",window:"weekly",label:"A better answer",description:"Improve on a recorded retry at the same maximum mark.",metric:"improvement",unit:"retry",target:1,href:reviewHref,rewards:["seed-rose","decor-mushrooms"],xp:25 },
  { id:"spotlight",window:"weekly",label:"Weekly spotlight",description:"Choose a challenge that suits your week.",metric:"days",unit:"days",target:4,href:hub,rewards:["seed-rose","seed-fern","decor-birdhouse","decor-bridge"],xp:35,spotlight:true },
  { id:"monthly-days",window:"monthly",label:"Roots take hold",description:"Study on eight different days this month, no streak required.",metric:"days",unit:"days",target:8,href:hub,rewards:["seed-fern","seed-succulent"],xp:60 },
  { id:"monthly-plans",window:"monthly",label:"Plans into action",description:"Complete five dated study blocks.",metric:"plans",unit:"blocks",target:5,href:planHref,rewards:["decor-bridge","decor-fence"],xp:60 },
  { id:"monthly-recall",window:"monthly",label:"Recall trail",description:"Review five different mistakes or mark fifteen questions.",metric:"recall",unit:"steps",target:15,href:reviewHref,rewards:["decor-mushrooms","seed-rose"],xp:60 },
  { id:"monthly-papers",window:"monthly",label:"Exam explorer",description:"Finish two logged past-paper sessions.",metric:"papers",unit:"papers",target:2,href:papersHref,rewards:["decor-fountain","decor-book-nook"],xp:60 },
  { id:"spotlight",window:"monthly",label:"Monthly spotlight",description:"Choose a bigger personal goal.",metric:"days",unit:"days",target:10,href:hub,rewards:["seed-moonflower","decor-fountain","decor-book-nook"],xp:75,spotlight:true },
  { id:"seasonal-days",window:"seasonal",label:"A season of growth",description:"Study on twenty days this season, whenever it suits you.",metric:"days",unit:"days",target:20,href:hub,rewards:["seed-moonflower","decor-fountain"],xp:100 },
  { id:"seasonal-recall",window:"seasonal",label:"Garden of knowledge",description:"Review fifteen different mistakes or mark forty-five questions this season.",metric:"recall",unit:"steps",target:45,href:reviewHref,rewards:["decor-book-nook","seed-succulent"],xp:100 },
  { id:"seasonal-plans",window:"seasonal",label:"The long game",description:"Complete ten dated study blocks during this season.",metric:"plans",unit:"blocks",target:10,href:planHref,rewards:["decor-bridge","decor-butterfly"],xp:100 },
] as const;

const medalDefinitions = [
  ["first-session","First page","📖","Record your first study day.",25],
  ["first-paper","Paper pioneer","📝","Finish your first logged past paper.",25],
  ["first-correction","Second chance","🌱","Review your first saved mistake.",25],
  ["sprout-days","First roots","🌱","Study on three different days.",30],
  ["growing-roots","Growing roots","🪴","Study on ten different days, at your own pace.",50],
  ["steady-growth","Steady growth","🌳","Study on twenty-one different days.",75],
  ["month-of-days","One month of days","🍃","Study on thirty different days, not necessarily consecutive.",90],
  ["fifty-days","Forest trail","🌲","Study on fifty different days.",120],
  ["hundred-days","Centenary grove","🏡","Study on a hundred different days.",180],
  ["paper-practice","Paper collection","📚","Log five completed paper sessions.",50],
  ["paper-ten","Paper shelf","📂","Finish ten logged paper sessions.",75],
  ["paper-twenty-five","Paper library","🏛️","Finish twenty-five logged paper sessions.",120],
  ["recall-routine","Recall routine","💡","Mark twenty-five questions.",40],
  ["recall-fifty","Bright ideas","🔆","Mark fifty questions.",60],
  ["recall-century","Century of recall","💫","Mark a hundred questions.",90],
  ["recall-250","Question explorer","🧭","Mark two hundred and fifty questions.",140],
  ["review-improved","Bloom again","🌸","Improve on a recorded retry at the same maximum mark.",40],
  ["review-five","Second look","🔎","Review five different mistakes.",40],
  ["review-ten","Turning leaves","🍂","Review ten different mistakes.",60],
  ["review-twenty-five","Fresh start","🌅","Review twenty-five different mistakes.",100],
  ["plan-followthrough","Plan in action","🗓️","Complete five dated study blocks.",40],
  ["plan-ten","Making room","📅","Complete ten dated study blocks.",60],
  ["plan-twenty-five","The organised desk","🗂️","Complete twenty-five dated study blocks.",100],
  ["three-days","A little rhythm","🎐","Study on three days in one week.",30],
  ["two-subjects","Two shelves","📒","Log study for two different subjects.",30],
  ["five-subjects","A whole bookshelf","📕","Log study for five different subjects.",50],
  ["target-grade","Target in sight","🎯","Reach your target in a practice result calculated from whole-qualification boundaries (not a school prediction or an awarded grade).",100],
  ["quests-ten","Quest traveller","🗺️","Complete ten quests.",40],
  ["quests-fifty","Quest keeper","🏮","Complete fifty quests.",80],
  ["quests-century","Quest master","🏵️","Complete a hundred quests.",120],
  ["collection-five","Curio cabinet","🎁","Collect five different garden gifts.",40],
  ["collection-ten","Rare finds","💎","Collect ten different garden gifts.",75],
] as const;
type MedalId = typeof medalDefinitions[number][0];
export const MEDALS=medalDefinitions.map(([id,name,icon,description,xp])=>({id,name,icon,description,xp}));

export type RewardGrant = { id: string; item: RewardItem; at: number; style?:QuestStyle };
export type StudyRewardRecords = { studiedDays: number; papers: number; questions: number; reviews: number;
  daysInWeek: number; completedPlans: number; subjects: number };
export const EMPTY_RECORDS: StudyRewardRecords = { studiedDays:0, papers:0, questions:0, reviews:0, daysInWeek:0, completedPlans:0, subjects:0 };
type RewardHistory = { days: string[]; paperIds: string[]; planIds: string[]; reviewIds: string[];
  subjectKeys: string[]; questionsByDay: Record<string,number> };
const EMPTY_HISTORY:RewardHistory={days:[],paperIds:[],planIds:[],reviewIds:[],subjectKeys:[],questionsByDay:{}};
export type StudyRewardLedger = { startedAt: number; expandedAt?:number; questStyle?:QuestStyle; grants: RewardGrant[]; medals: Partial<Record<MedalId, number>>;
  seasons: Record<string, number>; records: StudyRewardRecords; history:RewardHistory };
export const EMPTY_REWARDS: StudyRewardLedger = { startedAt:0, grants:[], medals:{}, seasons:{}, records:EMPTY_RECORDS, history:EMPTY_HISTORY };
const datePattern = /^20\d\d-\d\d-\d\d$/;
function validDate(value: unknown): value is string {
  if (typeof value!=="string" || !datePattern.test(value)) return false;
  const date = new Date(value+"T12:00:00");
  return Number.isFinite(+date) && dayKey(+date)===value;
}
function validTimestamp(value: unknown): value is number {
  return typeof value==="number" && Number.isSafeInteger(value) && value>0 && value<=8.64e15;
}
export function rewardWeek(date: string) {
  const monday = new Date(date+"T12:00:00");
  monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
  return dayKey(+monday);
}
function rewardItem(spec: QuestSpec, period: string) {
  // Same period + quest yields the same prize for every account and across refreshes.
  let hash = 0;
  for (const char of period+spec.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return spec.rewards[hash%spec.rewards.length];
}

export function rewardMonth(date:string){return date.slice(0,7)+"-01";}
export function rewardSeasonStart(date:string){
  const year=date.slice(0,4),month=Number(date.slice(5,7));
  return month<3?`${Number(year)-1}-12-01`:`${year}-${month<6?"03":month<9?"06":month<12?"09":"12"}-01`;
}
function periodStart(window:QuestWindow,date:string){
  return window==="daily"?date:window==="weekly"?rewardWeek(date):window==="monthly"?rewardMonth(date):rewardSeasonStart(date);
}
const isQuestStyle=(value:unknown):value is QuestStyle=>QUEST_STYLES.some(style=>style.id===value);
function grantSpec(id:string):{spec:QuestSpec;period:string}|undefined{
  const [window,period,questId,...junk]=id.split(":");
  const spec=QUESTS.find(q=>q.window===window&&q.id===questId);
  if(junk.length||!spec||!validDate(period)||periodStart(spec.window,period)!==period)return;
  return {spec,period};
}
function spotlightSpec(spec:QuestSpec,style:QuestStyle):QuestSpec{
  if(!spec.spotlight)return spec;
  const span=spec.window==="daily"?0:spec.window==="weekly"?1:2;
  const metrics:Record<QuestStyle,{metric:Metric;targets:readonly number[];unit:string;href:string;description:(n:number)=>string}> = {
    balanced:span===0?{metric:"minutes",targets:[20,0,0],unit:"min",href:hub,description:n=>`Log ${n} minutes of focused study.`}:{metric:"days",targets:[0,4,10],unit:"days",href:hub,description:n=>`Study on ${n} different days, at your own pace.`},
    focus:{metric:"minutes",targets:[25,80,200],unit:"min",href:hub,description:n=>`Log ${n} minutes of focused study in this period.`},
    recall:{metric:"recall",targets:[6,15,30],unit:"steps",href:reviewHref,description:n=>`Mark ${n} questions or review ${n/3} different mistakes.`},
    planner:{metric:"plans",targets:[1,3,8],unit:"blocks",href:planHref,description:n=>`Complete ${n} dated study block${n===1?"":"s"}.`},
    papers:{metric:"papers",targets:[1,2,4],unit:"papers",href:papersHref,description:n=>`Finish ${n} logged past-paper session${n===1?"":"s"}.`},
  };
  const goal=metrics[style], target=goal.targets[span];
  return {...spec,metric:goal.metric,target,unit:goal.unit,href:goal.href,description:goal.description(target)};
}

export function parseStudyRewards(raw: string|null): StudyRewardLedger {
  if (!raw) return EMPTY_REWARDS;
  try {
    const data = JSON.parse(raw);
    if (!data || !validTimestamp(data.startedAt)) return EMPTY_REWARDS;
    const grants = new Map<string,RewardGrant>();
    for (const row of Array.isArray(data.grants) ? data.grants : []) {
      if (!row || typeof row.id!=="string" || !validTimestamp(row.at)) continue;
      const target=grantSpec(row.id);
      if (!target || target.period>periodStart(target.spec.window,dayKey(row.at)) || rewardItem(target.spec,target.period)!==row.item || grants.has(row.id) ||
          (target.spec.spotlight?!isQuestStyle(row.style):row.style!==undefined)) continue;
      grants.set(row.id,{id:row.id,item:row.item,at:row.at,...(target.spec.spotlight?{style:row.style}:{})});
    }
    const medals:StudyRewardLedger["medals"] = {};
    for (const {id} of MEDALS) if (validTimestamp(data.medals?.[id])) medals[id]=data.medals[id];
    const seasons:Record<string,number> = {};
    for (const [id,at] of Object.entries(data.seasons??{})) if (/^20\d\d-(spring|summer|autumn|winter)$/.test(id)&&validTimestamp(at)) seasons[id]=at;
    const records={...EMPTY_RECORDS};
    for (const key of Object.keys(records) as (keyof StudyRewardRecords)[]) {
      const number = data.records?.[key];
      if (Number.isSafeInteger(number)&&number>=0&&number<=1e9) records[key]=number;
    }
    const safeIds=(value:unknown,maxLength:number)=>Array.isArray(value)?
      [...new Set(value.filter((id):id is string=>typeof id==="string"&&id.length>0&&id.length<=maxLength&&!/[\u0000-\u001f]/.test(id)))]:[];
    const questionsByDay:RewardHistory["questionsByDay"]={};
    for(const [key,value] of Object.entries(data.history?.questionsByDay??{})) {
      if(validDate(key)&&typeof value==="number"&&Number.isSafeInteger(value)&&value>0&&value<=500_000) questionsByDay[key]=value;
    }
    const history:RewardHistory={
      days:Array.isArray(data.history?.days)?[...new Set<string>(data.history.days.filter(validDate))].sort():[],
      paperIds:safeIds(data.history?.paperIds,300), planIds:safeIds(data.history?.planIds,128),
      reviewIds:safeIds(data.history?.reviewIds,80), subjectKeys:safeIds(data.history?.subjectKeys,210),
      questionsByDay,
    };
    return {startedAt:data.startedAt,...(validTimestamp(data.expandedAt)?{expandedAt:data.expandedAt}:{}),...(isQuestStyle(data.questStyle)?{questStyle:data.questStyle}:{}), grants:[...grants.values()], medals, seasons, records, history};
  } catch { return EMPTY_REWARDS; }
}

export function rewardInventory(ledger: StudyRewardLedger): Partial<Record<RewardItem, number>> {
  const bins: Partial<Record<RewardItem,number>> = {};
  for (const grant of new Map(ledger.grants.map(row=>[row.id,row])).values()) bins[grant.item]=(bins[grant.item]??0)+1;
  return bins;
}

export type RewardEvidence = {
  rows: readonly HubActivity[]; entries: readonly PlannerEntry[]; mistakes: readonly Mistake[]; now: number;
};
type EvidenceDay = { seconds:number;questions:number;tasks:number;papers:number;plans:number;intentions:number;improvement:number;reviewed:Set<string>;subjects:Set<string>;methods:Set<string>;active:boolean };
function evidenceDay(): EvidenceDay { return {seconds:0,questions:0,tasks:0,papers:0,plans:0,intentions:0,improvement:0,reviewed:new Set(),subjects:new Set(),methods:new Set(),active:false}; }
function rewardFacts({rows,entries,mistakes,now}: RewardEvidence) {
  const days = new Map<string, EvidenceDay>(), rowIds = new Set<string>(), planIds = new Set<string>(), subjects = new Set<string>();
  const paperIds=new Set<string>();
  let improved = false;
  function get(key:string) {
    const day = days.get(key) ?? evidenceDay();
    days.set(key,day); return day;
  }
  for (const row of rows) {
    if (!validTimestamp(row.endedAt) || row.endedAt>now || !row.id || rowIds.has(row.id)) continue;
    rowIds.add(row.id);
    const amount = Number.isFinite(row.seconds) ? Math.max(0,Math.floor(row.seconds)) : 0;
    const day=get(dayKey(row.endedAt));
    // Question-bank marks have no timed duration; count them separately.
    const questions=row.kind==="questions"&&Number.isSafeInteger(row.questions) ? Math.max(0,row.questions??0):0;
    day.seconds+=amount; day.questions+=questions; day.active ||= amount>0 || questions>0;
    if (row.kind==="paper" && amount>=300) { paperIds.add(row.id); day.papers++; if(!row.id.startsWith("plan:")) day.tasks++; }
    if (row.kind==="focus" && amount>=300 && row.details?.activity?.trim().toLowerCase()==="homework" && !row.id.startsWith("plan:")) day.tasks++;
    const details=row.kind==="focus"?row.details:row.kind==="paper"?row.paperDetails:undefined;
    if (amount>0 && details?.subjectKey) {subjects.add(details.subjectKey);day.subjects.add(details.subjectKey);}
    if (amount>=300 && (details?.subject||details?.activity)) day.intentions++;
    if (amount>=300 && details?.activity) day.methods.add(details.activity.trim().toLowerCase());
    if(row.kind==="paper"&&amount>=300)day.methods.add("past paper");
    if(questions>0)day.methods.add("topic questions");
  }
  const today=dayKey(now);
  for (const entry of entries) {
    // A calendar date or planned item alone is not proof of study. Count only
    // explicitly completed blocks, dated by the completion (not intended date).
    if (entry.status!=="done" || !validDate(entry.completedOn) || entry.completedOn>today || planIds.has(entry.id)) continue;
    planIds.add(entry.id);
    const day=get(entry.completedOn); day.tasks++; day.plans++; day.active=true;
    if(entry.subjectKey){subjects.add(entry.subjectKey);day.subjects.add(entry.subjectKey);}
  }
  for (const mistake of mistakes) {
    const attempts = (mistake.guidedReview?.attempts??[]).filter(a=>validTimestamp(a.at)&&a.at<=now).sort((a,b)=>a.at-b.at);
    const reviews=[...attempts.map(a=>a.at), ...(validTimestamp(mistake.reviewedAt)&&mistake.reviewedAt<=now?[mistake.reviewedAt]:[])];
    // Several retries of the very same mistake in one day only count once.
    for (const at of reviews) { const day=get(dayKey(at)); day.reviewed.add(mistake.id); day.active=true; }
    let previous=mistake.guidedReview?.original;
    for (const attempt of attempts) {
      if(previous && validTimestamp(previous.at) && previous.at<attempt.at && previous.max===attempt.max && attempt.awarded>previous.awarded) {improved=true;get(dayKey(attempt.at)).improvement++;}
      previous=attempt;
    }
  }
  type EvidencePeriod=EvidenceDay&{days:number};
  function aggregate(window:QuestWindow){
    const periods=new Map<string,EvidencePeriod>();
    for(const [key,day] of days){
      const period=periodStart(window,key),sum=periods.get(period)??{...evidenceDay(),days:0};
      sum.seconds+=day.seconds;sum.questions+=day.questions;sum.tasks+=day.tasks;sum.plans+=day.plans;sum.papers+=day.papers;
      sum.intentions+=day.intentions;sum.improvement+=day.improvement;
      if(day.active){sum.active=true;sum.days++;}
      for(const value of day.reviewed)sum.reviewed.add(value);
      for(const value of day.subjects)sum.subjects.add(value);
      for(const value of day.methods)sum.methods.add(value);
      periods.set(period,sum);
    }
    return periods;
  }
  const periods={daily:aggregate("daily"),weekly:aggregate("weekly"),monthly:aggregate("monthly"),seasonal:aggregate("seasonal")};
  const all=[...days.values()], distinctReviews=new Set(all.flatMap(day=>[...day.reviewed]));
  const history:RewardHistory={days:[...days].filter(([,day])=>day.active).map(([key])=>key).sort(),
    paperIds:[...paperIds],planIds:[...planIds],reviewIds:[...distinctReviews],subjectKeys:[...subjects],
    questionsByDay:Object.fromEntries([...days].filter(([,day])=>day.questions>0).map(([key,day])=>[key,day.questions]))};
  return {periods,improved,history};
}
export function seasonKey(date: string) {
  const year=Number(date.slice(0,4)), month=Number(date.slice(5,7));
  // December starts the next year's winter, followed by January and February.
  return month===12 ? (year+1)+"-winter" : year+"-"+(month<=2?"winter":month<=5?"spring":month<=8?"summer":"autumn");
}
export const SEASON_ART = {spring:{icon:"🌷",label:"Spring blossoms"},summer:{icon:"🌞",label:"Summer light"},autumn:{icon:"🍁",label:"Autumn leaves"},winter:{icon:"❄️",label:"Winter stillness"}} as const;
function questProgress(spec:QuestSpec,evidence:EvidenceDay&{days?:number}):number{
  switch(spec.metric){
    case "minutes":return Math.floor(evidence.seconds/60);
    case "tasks":return evidence.tasks;
    case "recall":return Math.max(evidence.reviewed.size*3,evidence.questions);
    case "days":return evidence.days??0;
    case "papers":return evidence.papers;
    case "plans":return evidence.plans;
    case "reviews":return evidence.reviewed.size;
    case "subjects":return evidence.subjects.size;
    case "methods":return evidence.methods.size;
    case "intentions":return evidence.intentions;
    case "improvement":return evidence.improvement;
  }
}
export type QuestProgress = QuestSpec & {grantId:string;item:RewardItem;progress:number;earned:boolean;style?:QuestStyle};
export function currentQuests(ledger:StudyRewardLedger,evidence:RewardEvidence):QuestProgress[]{
  const facts=rewardFacts(evidence),today=dayKey(evidence.now);
  const received=new Map(ledger.grants.map(grant=>[grant.id,grant]));
  return QUESTS.map(spec=>{
    const period=periodStart(spec.window,today),grantId=spec.window+":"+period+":"+spec.id,grant=received.get(grantId),earned=!!grant;
    const style=spec.spotlight?(grant?.style??ledger.questStyle??"balanced"):undefined;
    const goal=style?spotlightSpec(spec,style):spec;
    const data=facts.periods[spec.window].get(period);
    return {...goal,grantId,item:rewardItem(spec,period),progress:earned?goal.target:Math.min(goal.target,questProgress(goal,data??evidenceDay())),earned,...(style?{style}:{})};
  });
}
export function chooseQuestStyle(ledger:StudyRewardLedger,style:QuestStyle):StudyRewardLedger{
  return isQuestStyle(style)&&ledger.questStyle!==style?{...ledger,questStyle:style}:ledger;
}
export function accrueStudyRewards(ledger:StudyRewardLedger,evidence:RewardEvidence):StudyRewardLedger {
  if(!validTimestamp(evidence.now)) return ledger;
  const first=ledger.startedAt||evidence.now,expandedAt=ledger.expandedAt||evidence.now;
  const firstDay=dayKey(first),expansionDay=dayKey(expandedAt),today=dayKey(evidence.now);
  const facts=rewardFacts(evidence);
  const grants=new Map(ledger.grants.map(grant=>[grant.id,grant]));
  let changed=ledger.startedAt!==first||ledger.expandedAt!==expandedAt;
  for(const spec of QUESTS){
    const periods=facts.periods[spec.window], start=periodStart(spec.window,spec.legacy?firstDay:expansionDay);
    const activePeriod=periodStart(spec.window,today);
    for(const [period,day] of periods){
      if(period<start||period>activePeriod)continue;
      // Spotlight is an optional current choice; no retrospective swapping
      // across earlier periods. Once complete all styles share ONE receipt ID.
      if(spec.spotlight&&period!==activePeriod)continue;
      const style=spec.spotlight?(ledger.questStyle??"balanced"):undefined;
      const goal=style?spotlightSpec(spec,style):spec;
      if(questProgress(goal,day)<goal.target)continue;
      const id=spec.window+":"+period+":"+spec.id;
      if(grants.has(id))continue;
      grants.set(id,{id,item:rewardItem(spec,period),at:evidence.now,...(style?{style}:{})});changed=true;
    }
  }
  // The activity feed retains a bounded list, so keep durable, deduplicated
  // earning evidence. Counts don't stall when an old session leaves the feed.
  const merge=(old:readonly string[],fresh:readonly string[])=>[...new Set([...old,...fresh])];
  const history:RewardHistory={
    days:merge(ledger.history.days,facts.history.days).sort(),
    paperIds:merge(ledger.history.paperIds,facts.history.paperIds),
    planIds:merge(ledger.history.planIds,facts.history.planIds),
    reviewIds:merge(ledger.history.reviewIds,facts.history.reviewIds),
    subjectKeys:merge(ledger.history.subjectKeys,facts.history.subjectKeys),
    questionsByDay:{...ledger.history.questionsByDay},
  };
  for(const [date,amount] of Object.entries(facts.history.questionsByDay)) {
    history.questionsByDay[date]=Math.max(history.questionsByDay[date]??0,amount);
  }
  if(JSON.stringify(history)!==JSON.stringify(ledger.history)) changed=true;
  const studyWeeks=new Map<string,number>(), allSeasons=new Map<string,number>();
  for(const date of history.days) {
    const week=rewardWeek(date),season=seasonKey(date);
    studyWeeks.set(week,(studyWeeks.get(week)??0)+1);
    allSeasons.set(season,(allSeasons.get(season)??0)+1);
  }
  const newRecords:StudyRewardRecords={studiedDays:history.days.length,papers:history.paperIds.length,questions:Object.values(history.questionsByDay).reduce((total,amount)=>total+amount,0),
    reviews:history.reviewIds.length,daysInWeek:Math.max(0,...studyWeeks.values()),completedPlans:history.planIds.length,subjects:history.subjectKeys.length};
  const records={...ledger.records};
  for(const key of Object.keys(records) as (keyof StudyRewardRecords)[]) {
    const n=Math.max(records[key],newRecords[key]);if(n!==records[key]){records[key]=n;changed=true;}
  }
  const firstSession=records.studiedDays>0;
  const items=new Set([...grants.values()].map(grant=>grant.item));
  const earned:Record<MedalId,boolean>={
    "first-session":firstSession,"first-paper":records.papers>=1,"first-correction":records.reviews>=1,
    "sprout-days":records.studiedDays>=3,"growing-roots":records.studiedDays>=10,"steady-growth":records.studiedDays>=21,
    "month-of-days":records.studiedDays>=30,"fifty-days":records.studiedDays>=50,"hundred-days":records.studiedDays>=100,
    "paper-practice":records.papers>=5,"paper-ten":records.papers>=10,"paper-twenty-five":records.papers>=25,
    "recall-routine":records.questions>=25,"recall-fifty":records.questions>=50,"recall-century":records.questions>=100,"recall-250":records.questions>=250,
    "review-improved":facts.improved,"review-five":records.reviews>=5,"review-ten":records.reviews>=10,"review-twenty-five":records.reviews>=25,
    "plan-followthrough":records.completedPlans>=5,"plan-ten":records.completedPlans>=10,"plan-twenty-five":records.completedPlans>=25,
    "three-days":records.daysInWeek>=3,"two-subjects":records.subjects>=2,"five-subjects":records.subjects>=5,"target-grade":false,
    "quests-ten":grants.size>=10,"quests-fifty":grants.size>=50,"quests-century":grants.size>=100,"collection-five":items.size>=5,"collection-ten":items.size>=10,
  };
  const medals={...ledger.medals};
  for(const {id} of MEDALS) if(earned[id]&&!medals[id]) {medals[id]=evidence.now;changed=true;}
  const seasons={...ledger.seasons};
  for(const [season,count] of allSeasons) if(count>=3&&!seasons[season]) {seasons[season]=evidence.now;changed=true;}
  return changed?{startedAt:first,expandedAt,...(ledger.questStyle?{questStyle:ledger.questStyle}:{}),grants:[...grants.values()],records,medals,seasons,history}:ledger;
}


/** Grade ordering must come from the same published qualification row when
 * available. Otherwise celebrate an exact match only, never infer a scale from
 * another board/course or compare a school prediction/component indication. */
export function reachedStudyTarget(target:string|undefined, result:{grade:string;kind:"qualification"|"component"}|undefined, descendingGrades:readonly string[]=[]):boolean {
  if(!target || !result || result.kind!=="qualification")return false;
  const goal=target.trim().toUpperCase(), achieved=result.grade.trim().toUpperCase();
  if(!goal || !achieved || goal==="U" || achieved==="U")return false;
  if(goal===achieved)return true;
  const order=descendingGrades.map(grade=>grade.trim().toUpperCase());
  if(new Set(order).size!==order.length)return false;
  const currentIndex=order.indexOf(achieved),goalIndex=order.indexOf(goal);
  return currentIndex>=0 && goalIndex>=0 && currentIndex<=goalIndex;
}
export function awardTargetMedal(ledger:StudyRewardLedger,now:number):StudyRewardLedger {
  if(!validTimestamp(now)||ledger.medals["target-grade"])return ledger;
  return {...ledger,startedAt:ledger.startedAt||now,medals:{...ledger.medals,"target-grade":now}};
}

export const SEASON_KEEP_XP=40;
export type XPReceipt={id:string;label:string;xp:number;at:number;kind:"quest"|"milestone"|"season";period?:string;window?:QuestWindow};
/** Rebuild XP from immutable, deduplicated receipts, not a mutable counter.
 * Local browser receipts are not verifiable records for public competitions. */
export function studyXPReceipts(ledger:StudyRewardLedger,now:number):XPReceipt[]{
  const receipts:XPReceipt[]=[];
  for(const grant of new Map(ledger.grants.map(item=>[item.id,item])).values()){
    const target=grantSpec(grant.id);
    if(!target||!validTimestamp(grant.at)||grant.at>now||rewardItem(target.spec,target.period)!==grant.item||
        (target.spec.spotlight?!isQuestStyle(grant.style):grant.style!==undefined)||
        target.period>periodStart(target.spec.window,dayKey(grant.at)))continue;
    receipts.push({id:grant.id,label:target.spec.label,xp:target.spec.xp,at:grant.at,kind:"quest",period:target.period,window:target.spec.window});
  }
  for(const medal of MEDALS){
    const at=ledger.medals[medal.id];
    if(validTimestamp(at)&&at<=now)receipts.push({id:`medal:${medal.id}`,label:medal.name,xp:medal.xp,at,kind:"milestone"});
  }
  for(const [season,at] of Object.entries(ledger.seasons)){
    if(!validTimestamp(at)||at>now||!/^20\d\d-(winter|spring|summer|autumn)$/.test(season))continue;
    const [,part]=season.split("-");
    receipts.push({id:`season:${season}`,label:SEASON_ART[part as keyof typeof SEASON_ART].label,xp:SEASON_KEEP_XP,at,kind:"season"});
  }
  return receipts.sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id));
}
const levelName=(level:number)=>level>=40?"Garden keeper":level>=30?"Master gardener":level>=20?"Grove guardian":level>=14?"Pathfinder":level>=9?"Cultivator":level>=5?"Gardener":level>=3?"Sprout":"Seed";
export function xpLevel(lifetime:number){
  let level=1,levelStart=0,nextLevelAt=100;
  const safe=Number.isFinite(lifetime)?Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,lifetime)):0;
  // Exact closed-form threshold avoids unbounded loops at high lifetime XP.
  // threshold(L)=100*(L-1)+25*(L-1)*(L-2)/2
  const n=Math.max(0,Math.floor((-87.5+Math.sqrt(87.5**2+50*safe))/25));
  level=n+1;
  levelStart=100*n+25*n*(n-1)/2;
  nextLevelAt=levelStart+100+25*n;
  return {level,levelTitle:levelName(level),levelStart,nextLevelAt,levelProgress:Math.min(1,(safe-levelStart)/(nextLevelAt-levelStart))};
}
export function studyXP(ledger:StudyRewardLedger,now:number){
  const month=dayKey(now).slice(0,7),receipts=studyXPReceipts(ledger,now);
  const total=(test:(receipt:XPReceipt)=>boolean)=>receipts.reduce((sum,row)=>sum+(test(row)?row.xp:0),0);
  const lifetime=total(()=>true);
  const monthly=total(row=>dayKey(row.at).startsWith(month));
  // Competition comparison (if later verified) uses finite daily, weekly and
  // monthly quests in their period month, never legacy medals/catch-up credit.
  const monthlyQuestXP=total(row=>row.kind==="quest"&&row.window!=="seasonal"&&row.period?.slice(0,7)===month);
  const questXP=total(row=>row.kind==="quest"),milestoneXP=total(row=>row.kind!=="quest");
  return {lifetime,monthly,monthlyQuestXP,questXP,milestoneXP,month,...xpLevel(lifetime)};
}
