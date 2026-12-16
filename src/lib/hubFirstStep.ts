import { studyResumeHref, type StudySubject, type StudyVisit } from "./studyWorkspace";
import type { HubCourseAvailabilityMap } from "./studyCoursePicker";
import type { TodayStudyAction } from "./todayStudyAction";

export type HubFirstStep =
  | { kind: "add" }
  | { kind: "open"; title: string; context: string; detail?: string; minutes?: number; href: string; label: string };

export function hubFirstStep({
  subjects, latest, recommendation, availability,
}: {
  subjects: readonly StudySubject[];
  latest?: StudyVisit;
  recommendation?: TodayStudyAction;
  availability: HubCourseAvailabilityMap;
}): HubFirstStep {
  if (!subjects.length && recommendation?.kind !== "retry") return { kind: "add" };
  // A specific exam/retry takes precedence. The broad "try a paper" default
  // is less helpful than resuming an exact session the student already opened.
  if (latest && (!recommendation || recommendation.kind === "practice")) {
    return {
      kind: "open", title: "Continue studying",
      context: [latest.subject.name, latest.subject.level, latest.subject.board].join(" · "),
      minutes: 10, detail: "Open your last resource and spend 10 minutes on one small section, not a full paper.",
      href: studyResumeHref(latest.subject, latest), label: "Resume " + latest.label,
    };
  }
  if (recommendation) {
    const coursePath = recommendation.href.endsWith("/past-papers") ? recommendation.href.slice(0, -"/past-papers".length) : undefined;
    const library = coursePath ? availability[coursePath] : undefined;
    if (coursePath && library?.papers !== true) {
      return {
        kind: "open", title: "Start with " + (subjects.find(s => s.path === coursePath)?.name ?? "this subject"),
        context: library ? "No question papers are published for this course yet." : "See what’s available for your exam board.",
        minutes: 5, detail: library?.bank ? "Choose one question to try." : "Find one resource to use for your next study session.",
        href: library?.bank ? coursePath + "/question-bank" : coursePath,
        label: library?.bank ? "Open Question Bank" : "Open subject",
      };
    }
    return { kind: "open", title: recommendation.title, context: recommendation.reason, detail: recommendation.instruction,
      minutes: recommendation.minutes ?? 5, href: recommendation.href, label: recommendation.button };
  }
  const subject = subjects[0];
  return { kind: "open", title: "Start with " + subject.name, context: [subject.level, subject.board].join(" · "), href: subject.path, label: "Open subject", minutes: 5, detail: "Pick one resource to use for your next study session." };
}

type OpenStep = Extract<HubFirstStep, { kind: "open" }>;

export function alternativeHubSteps({ first, subjects, visits, availability, retries }: {
  first: OpenStep; subjects: readonly StudySubject[]; visits: readonly StudyVisit[];
  availability: HubCourseAvailabilityMap; retries: readonly TodayStudyAction[];
}): OpenStep[] {
  const seen = new Set([first.href]);
  const alternatives: OpenStep[] = [];
  const add = (step: OpenStep) => {
    if (seen.has(step.href)) return;
    seen.add(step.href);
    alternatives.push(step);
  };
  for (const retry of retries) {
    if (retry.kind !== "retry") continue;
    add({ kind: "open", title: retry.title, context: retry.reason, detail: retry.instruction,
      minutes: retry.minutes, href: retry.href, label: retry.button });
  }
  const latest = visits.find(v => subjects.some(s => s.path === v.subject.path));
  if (latest) {
    add({ kind: "open", title: "Continue studying", context: latest.subject.name,
      detail: "Open your recent resource and spend 10 minutes on one small section, not a full paper.", minutes: 10,
      href: studyResumeHref(latest.subject, latest), label: "Resume " + latest.label });
  }
  for (const subject of subjects) {
    const library = availability[subject.path];
    if (!library?.bank && !library?.papers) continue;
    add({ kind: "open", title: "Try one " + subject.name + " question", context: [subject.level, subject.board].join(" · "),
      detail: "Choose one question, try it without notes, then check your answer.", minutes: 10,
      href: subject.path + (library.bank ? "/question-bank" : "/past-papers"),
      label: library.bank ? "Open Question Bank" : "Open past papers" });
  }
  add({ kind: "open", title: "Plan one short study session", context: "Make the next step easier to start.",
    detail: "Choose a subject and put a 15-minute session on your plan.", minutes: 5,
    href: "/hub?view=plan", label: "Open Study Plan" });
  return alternatives;
}
