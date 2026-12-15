import { studyResumeHref, type StudySubject, type StudyVisit } from "./studyWorkspace";
import type { HubCourseAvailabilityMap } from "./studyCoursePicker";
import type { TodayStudyAction } from "./todayStudyAction";

type HubFirstStep =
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
  if (!subjects.length) return { kind: "add" };
  // A specific exam/retry takes precedence. The broad "try a paper" default
  // is less helpful than resuming an exact session the student already opened.
  if (latest && (!recommendation || recommendation.kind === "practice")) {
    return {
      kind: "open", title: "Continue studying",
      context: [latest.subject.name, latest.subject.level, latest.subject.board].join(" · "),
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
        href: library?.bank ? coursePath + "/question-bank" : coursePath,
        label: library?.bank ? "Open Question Bank" : "Open subject",
      };
    }
    return { kind: "open", title: recommendation.title, context: recommendation.reason, detail: recommendation.instruction,
      minutes: recommendation.minutes, href: recommendation.href, label: recommendation.button };
  }
  const subject = subjects[0];
  return { kind: "open", title: "Start with " + subject.name, context: [subject.level, subject.board].join(" · "), href: subject.path, label: "Open subject" };
}
