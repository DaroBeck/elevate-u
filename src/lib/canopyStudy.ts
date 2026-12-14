export const canopyActivities = {
  questions: "Topical questions", papers: "Past papers", flashcards: "Flashcards",
  notes: "Revision notes", homework: "Homework", reading: "Reading", lesson: "Lesson / lecture",
  coursework: "Coursework", practice: "Independent practice", other: "Custom activity",
} as const;
export type StudyActivity = keyof typeof canopyActivities;
export type StudyLog = {
  id:string; subject:string; activity:StudyActivity; detail:string; shared:boolean; source:"timer"|"manual";
  seconds:number; startedAt:string; runningAt:string|null; completedAt:string|null;
};
export type StudyFeedItem = Omit<StudyLog,"detail"|"shared"> & { seat:number; you:boolean; kudos:number; cheered:boolean };
export type GroupStudy = {
  custom:string[]; mine: StudyLog[]; open:StudyLog|null; openGroup:{id:string;name:string}|null; feed: StudyFeedItem[];
  totals:{seat:number;you:boolean;today:number;week:number;active:boolean}[]; today:number; week:number; serverTime:number;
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
