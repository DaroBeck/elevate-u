import { studyFormatLabels } from "./studySubjectDefaults";
import type { HubCourseAvailabilityMap } from "./studyCoursePicker";
import { studyLink, type StudySubject } from "./studyWorkspace";

export function firstDeskTask(subject: StudySubject, availability: HubCourseAvailabilityMap) {
  if (studyLink(subject.path, subject.path) !== subject.path) return;
  const found = availability[subject.path];
  const context = [subject.level, subject.board, subject.defaults?.specCode, subject.defaults?.tier,
    subject.defaults?.format && studyFormatLabels[subject.defaults.format]].filter(Boolean).join(" · ");
  if (found?.overview) return {
    href: subject.path + "/learning-checklist", context,
    button: "Rate one topic", task: "Choose a topic and rate how confident you feel. That gives you a starting point for your next session.",
  };
  if (found?.bank || found?.papers) {
    const params = new URLSearchParams();
    if (subject.defaults?.tier) params.set("tier", subject.defaults.tier);
    if (subject.defaults?.format) params.set("format", subject.defaults.format);
    if (subject.defaults?.specCode) params.set("specCode", subject.defaults.specCode);
    const suffix = params.size ? "?" + params.toString() : "";
    return {
      href: subject.path + (found.bank ? "/question-bank" : "/past-papers") + suffix, context,
      button: found.bank ? "Try one question" : "Find a past paper",
      task: "Try one question without looking at the answers. There’s no need to finish a whole paper today.",
    };
  }
  return {
    href: subject.path, context,
    button: "Open course resources",
    task: found?.specification
      ? "Open your specification and pick one topic to work on this week."
      : "See the resources available for this exact course.",
  };
}
