import type { SubjectDefaultOptions } from "./studySubjectDefaults";
import { levelLabels, type Level } from "./subjects";

export type CoursePickerBoard = { code: string; name: string; specifications: { code: string; name: string }[] };
export type CoursePickerSubject = { slug: string; level: Level; label: string; boards: CoursePickerBoard[] };

export function qualificationSearchCode(value: string): string | undefined {
  const code = value.trim().toUpperCase();
  return /^(?=[A-Z0-9]{3,12}$)(?=.*[0-9])[A-Z0-9]+$/.test(code) ? code : undefined;
}

export function exactQualificationMatches(subjects: CoursePickerSubject[], code: string): CoursePickerSubject[] {
  const wanted = qualificationSearchCode(code);
  if (!wanted) return [];
  return subjects.flatMap(subject => {
    const boards = subject.boards.map(board => ({
      ...board,
      specifications: board.specifications.filter(spec => spec.code.toUpperCase() === wanted),
    })).filter(board => board.specifications.length > 0);
    return boards.length ? [{...subject, boards}] : [];
  });
}

function searchWords(value: string): string[] {
  return (value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\bfm\b/g, "further mathematics").replace(/\bmaths?\b/g, "mathematics").replace(/\bcomp\s+sci\b/g, "computer science")
    .replace(/\bi[ -]gcse\b/g, "igcse").match(/[a-z0-9]+/g) ?? []);
}

export function matchingPickerBoards(subject: CoursePickerSubject, query: string): CoursePickerBoard[] {
  const request = searchWords(query);
  const subjectWords = searchWords(`${subject.slug} ${subject.label} ${levelLabels[subject.level]}`);
  return subject.boards.filter(board => {
    const words = [...subjectWords, ...searchWords(`${board.name} ${board.code} ${board.specifications.map(s => s.code + " " + s.name).join(" ")}`)];
    // Exact code matches disambiguate similarly named A/AS qualifications.
    return request.every(term => /\d/.test(term) ? words.includes(term) : words.some(word => word.startsWith(term)));
  });
}

export type HubCourseAvailability = { papers: boolean; bank: boolean; practice: boolean; flashcards: boolean; overview: boolean; specification: boolean; defaultOptions?: SubjectDefaultOptions };
export type HubCourseAvailabilityMap = Record<string, HubCourseAvailability>;

export function courseAvailabilityLabel(course?: HubCourseAvailability): string {
  if (!course) return "Resource availability not confirmed";
  const labels = [
    course.papers && "Past papers", course.bank && "Question Bank", course.practice && "Topic Practice", course.flashcards && "Flashcards",
  ].filter(Boolean);
  if (labels.length) return labels.join(" · ");
  if (course.overview || course.specification)
    return [course.overview && "Course overview", course.specification && "Specification", "No practice resources yet"].filter(Boolean).join(" · ");
  return "No revision resources published yet";
}
