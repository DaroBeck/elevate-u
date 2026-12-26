export const canopyActivities = {
  questions: "Topical questions", papers: "Past papers", flashcards: "Flashcards",
  notes: "Revision notes", homework: "Homework", reading: "Reading", lesson: "Lesson / lecture",
  coursework: "Coursework", practice: "Independent practice", other: "Custom activity",
} as const;
export type StudyActivity = keyof typeof canopyActivities;
export type StudyLog = {
  id:string; subject:string; activity:StudyActivity; detail:string; shared:boolean; source:"timer"|"manual";
  seconds:number; outcome?:string; startedAt:string; runningAt:string|null; completedAt:string|null;
};
export type StudyFeedItem = Omit<StudyLog,"detail"|"shared"|"outcome"> & { seat:number; you:boolean; kudos:number; cheered:boolean };
export type StudyWeekRow = {day:string;subject:string;seconds:number};
export type StudyWeek = {startsOn:string;offset:number;rows:StudyWeekRow[]};
export type StudyGoal = {subject:string;sessions:number};
export type GroupStudy = {
  reflectionAvailable?:boolean; custom:string[]; mine: StudyLog[]; open:StudyLog|null; openGroup:{id:string;name:string}|null; feed: StudyFeedItem[];
  totals:{seat:number;you:boolean;today:number;week:number;active:boolean;goalCount:number}[]; today:number; week:number; studyWeek:StudyWeek; goal:StudyGoal|null; canManageGoal:boolean; serverTime:number;
};
export function activityKind(value:unknown): value is StudyActivity {
  return typeof value==="string" && Object.hasOwn(canopyActivities,value);
}
export function cleanStudyText(value:unknown,max:number) {
  if (typeof value!=="string") return null;
  const clean=value.trim().replace(/\s+/g," ");
  return clean && clean.length<=max && !/[\u0000-\u001f\u007f]/.test(clean) ? clean : null;
}
export function runningSeconds(log:Pick<StudyLog,"seconds"|"runningAt">,now:number) {
  const elapsed = log.runningAt ? Math.max(0,Math.floor((now-Date.parse(log.runningAt))/1000)) : 0;
  return Math.min(43200,log.seconds+elapsed);
}
export function studyDestination(path:string,kind:StudyActivity) {
  if (!/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(path)) return undefined;
  const suffix:Partial<Record<StudyActivity,string>> = {questions:"question-bank",papers:"past-papers",flashcards:"flashcards",notes:"revision-notes"};
  return suffix[kind] ? path+"/"+suffix[kind] : undefined;
}

export function studyWeekDays(startsOn:string) {
  const monday=new Date(startsOn+"T00:00:00Z");
  return Array.from({length:7},(_,i)=>new Date(monday.getTime()+i*86400000).toISOString().slice(0,10));
}

export function studyWeekSummary(week:StudyWeek) {
  const subjects=new Map<string,number>();
  const days=studyWeekDays(week.startsOn).map(day=>{
    const rows=week.rows.filter(row=>row.day===day);
    for(const row of rows) subjects.set(row.subject,(subjects.get(row.subject)??0)+row.seconds);
    return {day,rows,total:rows.reduce((sum,row)=>sum+row.seconds,0)};
  });
  return {
    days, total:days.reduce((sum,day)=>sum+day.total,0),
    subjects:[...subjects].map(([subject,seconds])=>({subject,seconds})).sort((a,b)=>b.seconds-a.seconds||a.subject.localeCompare(b.subject)),
  };
}

export type CanopyRankingPeriod = "today" | "week";

export function rankCanopyMembers(totals: GroupStudy["totals"], period: CanopyRankingPeriod) {
  const visible=totals.filter(row=>row[period]>0).sort((a,b)=>b[period]-a[period]||a.seat-b.seat);
  let rank=0;
  return visible.map((row,index)=>{
    if(index===0 || row[period]!==visible[index-1][period]) rank=index+1;
    return {seat:row.seat,you:row.you,seconds:row[period],rank};
  });
}
