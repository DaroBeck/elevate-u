import { cleanRetryHref } from "./cleanRetry";
import { paperQuestionTarget, mistakeReviewHref } from "./paperQuestionRetry";
import { examDaysLeft, type mergeRunway } from "./examRunway";
import { leastRecent } from "./quickRevision";
import { confidenceKey, nextTopic, type Ratings } from "./topicReadiness";
import { mistakeIsDue, studyLink, type Mistake, type StudySubject, type StudyVisit } from "./studyWorkspace";

type RunwayMatch = ReturnType<typeof mergeRunway>[number];
export type TodayStudyAction = {
  kind: "exam-day" | "retry" | "topic" | "exam-practice" | "practice"; title: string; reason: string; instruction: string;
  href: string; button: string; minutes?: number;
};

type Input = {
  subjects: readonly StudySubject[]; visits: readonly StudyVisit[]; mistakes: readonly Mistake[];
  runway: readonly RunwayMatch[]; confidence: Ratings; now: number; today: string;
};

function retrySubject(mistake: Mistake, subjects: readonly StudySubject[]) {
  const link = studyLink(mistake.href);
  if (link) return link.split("?")[0].split("/").slice(0,4).join("/");
  // Older entries only have a display label. Never guess if two saved courses match.
  const labels = new Set(mistake.subject.toLowerCase().split("·").map(x=>x.trim()));
  const matches = subjects.filter(s=>labels.has(s.name.toLowerCase().trim()));
  return matches.length === 1 ? matches[0].path : undefined;
}

const falls = (days:number) => days===0?"is today":days===1?"is tomorrow":`is in ${days} days`;
const archiveHref = (subjectPath:string) => studyLink(subjectPath+"/past-papers",subjectPath);

function retry(item:Mistake,reason:string):TodayStudyAction {
    const what=item.question ? `Retry question ${item.question}` : item.title ? `Retry: ${item.title}` : "Retry a saved mistake";
    return {kind:"retry", title:what, reason, instruction:"Try it again without your notes, then compare your answer and record what changed.",
      href:(paperQuestionTarget(item) ? mistakeReviewHref(item.id) : cleanRetryHref(item.href,item.question)) ?? "/hub?view=mistakes&review="+item.id,button:"Start retry",minutes:15};
  }

export function dueStudyAlternatives(mistakes: readonly Mistake[], now: number) {
  return mistakes.filter(item => mistakeIsDue(item, now) && /^[a-zA-Z0-9-]{1,80}$/.test(item.id))
    .sort((a,b) => a.dueAt - b.dueAt || a.id.localeCompare(b.id)).slice(0, 4)
    .map(item => retry(item, [item.title, item.subject, "Due in your Mistake Bank"].filter(Boolean).join(" · ")));
}

export function todayStudyAction({subjects,visits,mistakes,runway,confidence,now,today}:Input):TodayStudyAction|undefined {
  const due=mistakes.filter(m=>mistakeIsDue(m,now)&&/^[a-zA-Z0-9-]{1,80}$/.test(m.id)).sort((a,b)=>a.dueAt-b.dueAt||a.id.localeCompare(b.id));
  const next = runway.map(match=>({...match,days:examDaysLeft(match.exam.date,today)}))
    .filter(match=>Number.isFinite(match.days)&&match.days>=0).sort((a,b)=>a.days-b.days)[0];
  const examContext = next && `${next.exam.title} ${falls(next.days)}${next.official&&!next.exam.detailsEdited?" (published timetable)":" (your timetable)"}.`;
  const exactCourse = next?.official?.subjectPath ?? next?.exam.subjectPath;

  if(next?.days===0 && examContext) return {
    kind:"exam-day",title:"Check your exam-day details",reason:examContext,
    instruction:"Check your school’s start time, venue and equipment. If there’s time before the exam, do a brief recall check.",
    href:"/hub?view=exams",button:"Open Exam Runway",
  };
  if(next && exactCourse && examContext && next.days<=21){
    const matchingDue=due.find(item=>retrySubject(item,subjects)===exactCourse);
    if(matchingDue) return retry(matchingDue,examContext+" This retry is due in your Mistake Bank.");
  }
  const topic = next?.official && exactCourse && nextTopic(next.official,confidence);
  const topicRating=topic&&exactCourse ? confidence[confidenceKey(exactCourse,topic[0])] : undefined;
  if(next && topic && exactCourse && examContext && next.days<=30 &&
    (topicRating==="needs-practice"||(topicRating==="not-started"&&next.days<=7)) &&
    (next.days<=7||!due.length)){
    const href=archiveHref(exactCourse);
    if(href)return {
      kind:"topic",title:`Practise ${topic[1]}`,reason:examContext+` You marked this topic ${topicRating==="needs-practice"?"Needs practice":"Not started"}.`,
      instruction:"Recall the key ideas first, then find one question on this topic and mark it.",
      href,button:"Open past papers",minutes:20,
    };
  }
  if(next && exactCourse && examContext && next.days<=7){
    const href=archiveHref(exactCourse);
    if(href)return {kind:"exam-practice",title:"Try one section of a past paper",reason:examContext,
      instruction:"Choose the component and tier you’re sitting. Try a short section without notes and check it against the mark scheme.",
      href,button:"Find a matching paper",minutes:20};
  }
  if(due[0])return retry(due[0],"This is the oldest due retry in your Mistake Bank.");
  if(next && exactCourse && examContext && next.days<=21){
    const href=archiveHref(exactCourse);
    if(href)return {kind:"exam-practice",title:"Try one section of a past paper",reason:examContext,
      instruction:"Choose the component and tier you’re sitting, then mark the section and save one mistake to revisit.",
      href,button:"Open past papers",minutes:20};
  }
  const course=leastRecent(subjects,visits)[0];
  const href=course&&archiveHref(course.path);
  if(course&&href)return {
    kind:"practice",title:`Try a short section of ${course.name}`,reason:"No nearer exam or due retry is driving this suggestion. This is the saved subject you opened least recently.",
    instruction:"Choose one question, try it without notes, and use the mark scheme to check your work.",
    href,button:"Open past papers",minutes:15,
  };
}
