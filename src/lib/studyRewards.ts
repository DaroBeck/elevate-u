import { dayKey, type HubActivity } from "./hubActivity";
import type { PlannerEntry } from "./studyPlanner";
import type { Mistake } from "./studyWorkspace";

/** Rewards are permanent cosmetic items, not an XP leaderboard. Each grant is
 * keyed by a single quest/period; rereading the same evidence can't mint more. */
export const REWARD_ITEMS = {
  "seed-lavender": { name: "Lavender seed", icon: "🪻" },
  "seed-sunflower": { name: "Sunflower seed", icon: "🌻" },
  "decor-lantern": { name: "Garden lantern", icon: "🏮" },
  "decor-bench": { name: "Garden bench", icon: "🪑" },
  "decor-pond": { name: "Little pond", icon: "💧" },
  "decor-path": { name: "Stepping stone", icon: "🪨" },
} as const;
export type RewardItem = keyof typeof REWARD_ITEMS;
type QuestId = "focus" | "follow-through" | "recall" | "steady-days" | "weekly-plan" | "weekly-review";
type QuestSpec = {
  id: QuestId; window: "daily" | "weekly"; label: string; description: string;
  unit: string; target: number; href: string; rewards: readonly RewardItem[];
};
export const QUESTS: readonly QuestSpec[] = [
  { id:"focus", window:"daily", label:"Make a little time", description:"Log ten minutes of focused study.", unit:"min", target:10, href:"/hub", rewards:["seed-lavender","seed-sunflower"] },
  { id:"follow-through", window:"daily", label:"Follow through", description:"Finish one planned block, logged paper or homework session.", unit:"task", target:1, href:"/hub?view=plan", rewards:["decor-path","decor-lantern"] },
  { id:"recall", window:"daily", label:"Practise recall", description:"Mark three questions or review a saved mistake.", unit:"steps", target:3, href:"/hub?view=mistakes", rewards:["seed-sunflower","seed-lavender"] },
  { id:"steady-days", window:"weekly", label:"Small steps", description:"Study on three different days this week.", unit:"days", target:3, href:"/hub", rewards:["decor-bench","decor-pond"] },
  { id:"weekly-plan", window:"weekly", label:"Keep your promises to yourself", description:"Complete two planned blocks, logged papers or homework sessions.", unit:"tasks", target:2, href:"/hub?view=plan", rewards:["decor-lantern","decor-bench"] },
  { id:"weekly-review", window:"weekly", label:"Learn from mistakes", description:"Review two different saved mistakes this week, or mark six questions.", unit:"steps", target:6, href:"/hub?view=mistakes", rewards:["decor-pond","decor-path"] },
] as const;

type MedalId = "first-session" | "first-paper" | "first-correction" | "growing-roots" | "steady-growth" |
  "paper-practice" | "recall-routine" | "review-improved" | "plan-followthrough" | "three-days" | "target-grade";
export const MEDALS = [
  { id:"first-session", name:"First page", icon:"📖", description:"Record your first study day." },
  { id:"first-paper", name:"Paper pioneer", icon:"📝", description:"Finish your first logged past paper." },
  { id:"first-correction", name:"Second chance", icon:"🌱", description:"Review your first saved mistake." },
  { id:"growing-roots", name:"Growing roots", icon:"🪴", description:"Study on ten different days, at your own pace." },
  { id:"steady-growth", name:"Steady growth", icon:"🌳", description:"Study on twenty-one different days." },
  { id:"paper-practice", name:"Paper collection", icon:"📚", description:"Log five completed paper sessions." },
  { id:"recall-routine", name:"Recall routine", icon:"💡", description:"Mark twenty-five questions." },
  { id:"review-improved", name:"Bloom again", icon:"🌸", description:"Improve on a recorded retry at the same maximum mark." },
  { id:"plan-followthrough", name:"Plan in action", icon:"🗓️", description:"Complete five dated study blocks." },
  { id:"three-days", name:"A little rhythm", icon:"🎐", description:"Study on three days in one week." },
  { id:"target-grade", name:"Target in sight", icon:"🎯", description:"Reach your target in a practice result calculated from whole-qualification boundaries (not a school prediction or an awarded grade)." },
] as const satisfies readonly {id:MedalId; name:string; icon:string; description:string}[];

export type RewardGrant = { id: string; item: RewardItem; at: number };
export type StudyRewardRecords = { studiedDays: number; papers: number; questions: number; reviews: number;
  daysInWeek: number; completedPlans: number; subjects: number };
export const EMPTY_RECORDS: StudyRewardRecords = { studiedDays:0, papers:0, questions:0, reviews:0, daysInWeek:0, completedPlans:0, subjects:0 };
type RewardHistory = { days: string[]; paperIds: string[]; planIds: string[]; reviewIds: string[];
  subjectKeys: string[]; questionsByDay: Record<string,number> };
const EMPTY_HISTORY:RewardHistory={days:[],paperIds:[],planIds:[],reviewIds:[],subjectKeys:[],questionsByDay:{}};
export type StudyRewardLedger = { startedAt: number; grants: RewardGrant[]; medals: Partial<Record<MedalId, number>>;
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

export function parseStudyRewards(raw: string|null): StudyRewardLedger {
  if (!raw) return EMPTY_REWARDS;
  try {
    const data = JSON.parse(raw);
    if (!data || !validTimestamp(data.startedAt)) return EMPTY_REWARDS;
    const grants = new Map<string,RewardGrant>();
    for (const row of Array.isArray(data.grants) ? data.grants : []) {
      if (!row || typeof row.id!=="string" || !validTimestamp(row.at)) continue;
      const [prefix,period,questId,...junk] = row.id.split(":");
      const spec = QUESTS.find(q=>q.id===questId && q.window===prefix);
      if (junk.length || !spec || !validDate(period) || (prefix==="weekly" && rewardWeek(period)!==period) ||
          rewardItem(spec,period)!==row.item || grants.has(row.id)) continue;
      grants.set(row.id,{id:row.id,item:row.item,at:row.at});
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
    return {startedAt:data.startedAt, grants:[...grants.values()], medals, seasons, records, history};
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
type EvidenceDay = { seconds: number; questions: number; tasks: number; papers: number; plans: number; reviewed: Set<string>; active: boolean };
function evidenceDay(): EvidenceDay { return {seconds:0,questions:0,tasks:0,papers:0,plans:0,reviewed:new Set(),active:false}; }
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
    if (row.kind==="paper" && amount>0) { paperIds.add(row.id); day.papers++; if(!row.id.startsWith("plan:")) day.tasks++; }
    if (row.kind==="focus" && amount>=300 && row.details?.activity?.trim().toLowerCase()==="homework" && !row.id.startsWith("plan:")) day.tasks++;
    const details=row.kind==="focus"?row.details:row.kind==="paper"?row.paperDetails:undefined;
    if (amount>0 && details?.subjectKey) subjects.add(details.subjectKey);
  }
  const today=dayKey(now);
  for (const entry of entries) {
    // A calendar date or planned item alone is not proof of study. Count only
    // explicitly completed blocks, dated by the completion (not intended date).
    if (entry.status!=="done" || !validDate(entry.completedOn) || entry.completedOn>today || planIds.has(entry.id)) continue;
    planIds.add(entry.id);
    const day=get(entry.completedOn); day.tasks++; day.plans++; day.active=true;
  }
  for (const mistake of mistakes) {
    const attempts = (mistake.guidedReview?.attempts??[]).filter(a=>validTimestamp(a.at)&&a.at<=now).sort((a,b)=>a.at-b.at);
    const reviews=[...attempts.map(a=>a.at), ...(validTimestamp(mistake.reviewedAt)&&mistake.reviewedAt<=now?[mistake.reviewedAt]:[])];
    // Several retries of the very same mistake in one day only count once.
    for (const at of reviews) { const day=get(dayKey(at)); day.reviewed.add(mistake.id); day.active=true; }
    let previous=mistake.guidedReview?.original;
    for (const attempt of attempts) {
      if(previous && validTimestamp(previous.at) && previous.at<attempt.at && previous.max===attempt.max && attempt.awarded>previous.awarded) improved=true;
      previous=attempt;
    }
  }
  const weeks=new Map<string,EvidenceDay & {days:number}>();
  for (const [key,day] of days) {
    const weekKey=rewardWeek(key), week=weeks.get(weekKey)??{...evidenceDay(),days:0};
    week.seconds+=day.seconds; week.questions+=day.questions; week.tasks+=day.tasks; week.papers+=day.papers; week.plans+=day.plans;
    if(day.active) {week.active=true;week.days++;}
    for(const id of day.reviewed)week.reviewed.add(id);
    weeks.set(weekKey,week);
  }
  const all=[...days.values()], distinctReviews=new Set(all.flatMap(day=>[...day.reviewed]));
  const history:RewardHistory={days:[...days].filter(([,day])=>day.active).map(([key])=>key).sort(),
    paperIds:[...paperIds],planIds:[...planIds],reviewIds:[...distinctReviews],subjectKeys:[...subjects],
    questionsByDay:Object.fromEntries([...days].filter(([,day])=>day.questions>0).map(([key,day])=>[key,day.questions]))};
  return {days,weeks,improved,history};
}
export function seasonKey(date: string) {
  const year=Number(date.slice(0,4)), month=Number(date.slice(5,7));
  // December starts the next year's winter, followed by January and February.
  return month===12 ? (year+1)+"-winter" : year+"-"+(month<=2?"winter":month<=5?"spring":month<=8?"summer":"autumn");
}
export const SEASON_ART = {spring:{icon:"🌷",label:"Spring blossoms"},summer:{icon:"🌞",label:"Summer light"},autumn:{icon:"🍁",label:"Autumn leaves"},winter:{icon:"❄️",label:"Winter stillness"}} as const;
function questProgress(spec:QuestSpec, evidence:EvidenceDay & {days?:number}):number {
  switch (spec.id) {
    case "focus": return Math.floor(evidence.seconds/60);
    case "follow-through": case "weekly-plan": return evidence.tasks;
    case "recall": case "weekly-review": return Math.max(evidence.reviewed.size*3,evidence.questions);
    case "steady-days": return evidence.days??0;
  }
}
export type QuestProgress = QuestSpec & { grantId:string; item:RewardItem; progress:number; earned:boolean };
export function currentQuests(ledger:StudyRewardLedger, evidence:RewardEvidence):QuestProgress[] {
  const facts=rewardFacts(evidence), today=dayKey(evidence.now), monday=rewardWeek(today);
  return QUESTS.map(spec=>{
    const period=spec.window==="daily"?today:monday, grantId=spec.window+":"+period+":"+spec.id;
    const data=spec.window==="daily"?facts.days.get(period):facts.weeks.get(period);
    const earned=ledger.grants.some(row=>row.id===grantId);
    return {...spec,grantId,item:rewardItem(spec,period),progress:earned?spec.target:Math.min(spec.target,questProgress(spec,data??evidenceDay())),earned};
  });
}
export function accrueStudyRewards(ledger:StudyRewardLedger,evidence:RewardEvidence):StudyRewardLedger {
  if(!validTimestamp(evidence.now)) return ledger;
  const first=ledger.startedAt||evidence.now, firstDay=dayKey(first), firstWeek=rewardWeek(firstDay);
  const facts=rewardFacts(evidence);
  const grants=new Map(ledger.grants.map(grant=>[grant.id,grant]));
  let changed=ledger.startedAt!==first;
  for(const spec of QUESTS) {
    const periods=spec.window==="daily"?facts.days:facts.weeks;
    for (const [period,day] of periods) {
      if(period<(spec.window==="daily"?firstDay:firstWeek)||questProgress(spec,day)<spec.target) continue;
      const id=spec.window+":"+period+":"+spec.id;
      if(grants.has(id))continue;
      grants.set(id,{id,item:rewardItem(spec,period),at:evidence.now});changed=true;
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
  const earned:Record<MedalId,boolean>={
    "first-session":firstSession,"first-paper":records.papers>=1,"first-correction":records.reviews>=1,"growing-roots":records.studiedDays>=10,
    "steady-growth":records.studiedDays>=21,"paper-practice":records.papers>=5,"recall-routine":records.questions>=25,
    "review-improved":facts.improved,"plan-followthrough":records.completedPlans>=5,"three-days":records.daysInWeek>=3,"target-grade":false,
  };
  const medals={...ledger.medals};
  for(const {id} of MEDALS) if(earned[id]&&!medals[id]) {medals[id]=evidence.now;changed=true;}
  const seasons={...ledger.seasons};
  for(const [season,count] of allSeasons) if(count>=3&&!seasons[season]) {seasons[season]=evidence.now;changed=true;}
  return changed?{startedAt:first,grants:[...grants.values()],records,medals,seasons,history}:ledger;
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
