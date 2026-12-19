import { paperRetryHref } from "./paperReview";
import { paperQuestionTarget } from "./paperQuestionRetry";
import { cleanQuestionHref, cleanRetryHref } from "./cleanRetry";
import { exactMistakeKey } from "./savedRevision";
import { openSpacedReviews } from "./spacedReview";
import { mistakeIsDue, studyLink, type Mistake, type StudySubject } from "./studyWorkspace";
import type { PlannerEntry } from "./studyPlanner";
import { questionIdPrefix, topicRecoveryIds, topicScores, weakTopics, type BankTopicData } from "./questionBankRoutes";
import type { BankQuestionScore } from "./questionBankMarks";
import { confidenceKey, topicsForPaper, type Ratings } from "./topicReadiness";
import type { RunwayEntry } from "./examRunway";

type ReviewItem = { key: string; title: string; detail: string; href: string; minutes: number; source: "Spaced review" | "Saved retry" };
export function reviewQueue(entries: readonly PlannerEntry[], mistakes: readonly Mistake[], {today, now, paused = [], busy = false}: {
  today: string; now: number; paused?: readonly string[]; busy?: boolean;
}) {
  const limit = busy ? 1 : 3;
  const plans = openSpacedReviews(entries,today).due
    .filter(e => !e.subjectKey || !paused.includes(e.subjectKey))
    .sort((a,b) => Number(b.date === today)-Number(a.date === today) || b.date.localeCompare(a.date) || a.time.localeCompare(b.time))
    .map((e):ReviewItem => ({
      key: "plan:"+e.id, title: e.title, detail:"Try recalling the topic before opening your notes.",
      href:"/hub?view=plan&day="+encodeURIComponent(e.date)+"#plan-entry-"+encodeURIComponent(e.id),
      minutes:e.duration, source:"Spaced review",
    }));
  const retries: ReviewItem[] = [];
  const seen = new Set<string>();
  for (const m of [...mistakes].sort((a,b)=>b.createdAt-a.createdAt || a.id.localeCompare(b.id))) {
    const href = studyLink(m.href);
    if (href && paused.some(path=>href.split("?")[0].startsWith(path+"/") || href.split("?")[0]===path)) continue;
    const key = exactMistakeKey(m) ?? "note:"+m.id;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!mistakeIsDue(m, now)) continue;
    retries.push({key,title:m.title,detail:[m.subject,m.question&&"Question "+m.question].filter(Boolean).join(" · ") || "Revisit the note you saved.",
      href:(paperQuestionTarget(m) ? paperRetryHref(m.id) : cleanRetryHref(href,m.question)) ?? paperRetryHref(m.id), minutes:10, source:"Saved retry"});
  }
  // Mix both sources when available. The queue is deliberately short; never show an overdue total.
  return [...retries.slice(0,1),...plans.slice(0,1),...retries.slice(1),...plans.slice(1)].slice(0,limit);
}

type RevisitTopic = { key: string; title: string; subject: string; source: "Question Bank marks" | "Exam Runway confidence"; detail: string; href: string };
export function recentQuestionScores(scores: Readonly<Record<string,BankQuestionScore>>, now: number) {
  return Object.fromEntries(Object.entries(scores).filter(([,s]) => s.at !== undefined && s.at <= now && s.at >= now - 30*86_400_000));
}

export function topicsToRevisit({recent, data, runway, confidence, subjects, paused = []}:{
  recent: Readonly<Record<string,BankQuestionScore>>; data: Readonly<Record<string,BankTopicData>>;
  runway: readonly RunwayEntry[]; confidence: Ratings; subjects: readonly StudySubject[]; paused?: readonly string[];
}) {
  const marked = Object.entries(data).flatMap(([path, topics]) => {
    if (paused.includes(path)) return [];
    const prefix = questionIdPrefix(path);
    const current = Object.fromEntries(Object.entries(recent).filter(([id])=>id.startsWith(prefix)));
    const subject = subjects.find(s=>s.path===path);
    const label = subject ? [subject.name, subject.board].join(" · ") : path.split("/").slice(1).map(part=>part.replaceAll("-"," ")).join(" · ");
    return weakTopics(topicScores(path,current,topics)).flatMap(t => {
      const {repeat} = topicRecoveryIds(t.code,topics,current);
      if (!repeat || !Object.hasOwn(topics.titles,t.code)) return [];
      const key = path + ":" + t.title.trim().toLowerCase();
      return [{key,title:t.title,subject:label,source:"Question Bank marks" as const,
        detail:t.awarded+"/"+t.max+" marks across "+t.questions+" recent questions (may include self-marking)",
        href:cleanQuestionHref(path+"/question-bank?"+new URLSearchParams({item:repeat})) ?? path+"/question-bank", share:t.awarded/t.max, missed:t.max-t.awarded}];
    });
  }).sort((a,b)=>a.share-b.share || b.missed-a.missed || a.key.localeCompare(b.key));
  const ratings = runway.flatMap(({official}) => {
    if (!official || paused.includes(official.subjectPath)) return [];
    const subject = subjects.find(s=>s.path===official.subjectPath);
    if (!subject) return [];
    return (topicsForPaper(official)?.groups ?? []).flatMap(([id,title]):RevisitTopic[] => {
      if (confidence[confidenceKey(official.subjectPath,id)] !== "needs-practice") return [];
      return [{key:official.subjectPath+":"+title.trim().toLowerCase(),title,subject:[subject.name,subject.board].join(" · "),
        source:"Exam Runway confidence", detail:"You marked this topic Needs practice.",href:"/hub?view=exams"}];
    });
  });
  // Keep both kinds of evidence visible when they point to different topics.
  const top: RevisitTopic[] = [];
  for (const item of [...marked.slice(0,2),...ratings,...marked.slice(2)]) {
    if (!top.some(t=>t.key===item.key)) top.push(item);
    if (top.length===3) break;
  }
  return top;
}
