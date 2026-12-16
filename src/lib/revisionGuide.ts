import { dateKey, dayAt, type PlannerEntry, type PlannerSubject } from "./studyPlanner";
import { studyLink, type StudySubject, type StudyVisit } from "./studyWorkspace";

export const weeklyGoals = [30, 60, 90, 120, 180, 240, 360] as const;
export const defaultWeeklyGoal = 120;

export function revisionPicks(input: {
  subjects: readonly StudySubject[];
  visits: readonly StudyVisit[];
  due: number;
  entries: readonly PlannerEntry[];
  now: number;
}) {
  const { subjects, visits, due, entries, now } = input;
  const results: { title: string; why: string; href: string; action: string; kind: "review" | "plan" | "paper" }[] = [];
  if (due > 0) results.push({kind:"review", title:"Revisit a mistake", why:`${due} ${due === 1 ? "question is" : "questions are"} due for another try.`, href:"/hub?view=mistakes", action:"Open Mistake Bank"});
  const next = [...entries].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).find(e => +new Date(e.date+"T"+e.time) + e.duration * 60_000 > now);
  if (next) results.push({kind:"plan", title:next.title, why:`On your plan · ${dayAt(next.date).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"})}, ${next.time}`, href:`/hub?view=plan&day=${next.date}`, action:"See planned session"});
  const stamps = new Map(visits.map(v => [v.subject.path,v.at]));
  const subject = [...subjects].sort((a,b)=>(stamps.get(a.path) ?? 0) - (stamps.get(b.path) ?? 0))[0];
  const href = subject && studyLink(subject.path+"/past-papers",subject.path);
  if (subject && href) results.push({kind:"paper", title:`Try a ${subject.name} paper`,
    why: stamps.has(subject.path) && subjects.length > 1 ? `Your least recently opened subject · ${subject.level} · ${subject.board}` : `${subject.level} · ${subject.board}. Start with one question or try a full paper.`,
    href, action:"Find past papers"});
  return results;
}

type DraftSession = Omit<PlannerEntry, "id">;
function startAt(entry: Pick<PlannerEntry, "date" | "time">) {
  return +new Date(entry.date + "T" + entry.time + ":00");
}
export function slotsOverlap(a: DraftSession, b: DraftSession) {
  const x=startAt(a),y=startAt(b);
  return x < y+b.duration*60_000 && y < x+a.duration*60_000;
}

/** Preview only: proposes one session per free day, never modifies the calendar. */
export function draftRevisionWeek(input: {
  subjects: readonly PlannerSubject[];
  existing: readonly PlannerEntry[];
  now: number;
  time: string;
  duration: number;
  limit: number;
  before?: string;
}): DraftSession[] {
  const { subjects, existing, now, time, duration, limit, before } = input;
  if (!subjects.length || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || ![15,25,45].includes(duration) || ![1,2,3,5].includes(limit)) return [];
  const today=new Date(now);
  const weekEnd=new Date(today.getFullYear(),today.getMonth(),today.getDate()+7);
  const counts=new Map(subjects.map(s=>[s.key,0]));
  for (const e of existing) {
    if (e.subjectKey && counts.has(e.subjectKey) && startAt(e) >= now && startAt(e) < +weekEnd) counts.set(e.subjectKey,counts.get(e.subjectKey)!+1);
  }
  const draft: DraftSession[]=[];
  for(let offset=0; offset<7 && draft.length<limit; offset++){
    const date=dateKey(new Date(today.getFullYear(),today.getMonth(),today.getDate()+offset));
    if (before && date >= before) break;
    const slot={date,time,duration,title:"Revision"};
    if(startAt(slot)<=now || existing.some(e=>slotsOverlap(slot,e))) continue;
    const subject=[...subjects].sort((a,b)=>counts.get(a.key)!-counts.get(b.key)!)[0];
    draft.push({...slot,subjectKey:subject.key,title:`${subject.label} revision`.slice(0,100)});
    counts.set(subject.key,counts.get(subject.key)!+1);
  }
  return draft;
}
