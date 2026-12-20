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
    .replace(/\bi[ -]gcse\b|\binternational gcse\b/g, "igcse")
    .replace(/\ba\s*level\b/g,"a level").replace(/\bas\s*level\b/g,"as level").replace(/\bo\s*level\b/g,"o level").match(/[a-z0-9]+/g) ?? []);
}

export function matchingPickerBoards(subject: CoursePickerSubject, query: string): CoursePickerBoard[] {
  const request = searchWords(query);
  const subjectWords = searchWords(`${subject.slug} ${subject.label} ${levelLabels[subject.level]}`);
  if (subject.level === "ib") subjectWords.push("international","baccalaureate");
  if (subject.level === "ap") subjectWords.push("advanced","placement");
  return subject.boards.filter(board => {
    const words = [...subjectWords, ...searchWords(`${board.name} ${board.code} ${board.specifications.map(s => s.code + " " + s.name).join(" ")}`)];
    // Exact code matches disambiguate similarly named A/AS qualifications.
    return request.every(term => /\d/.test(term) ? words.includes(term) : words.some(word => word.startsWith(term)));
  });
}

/** Resolve explicit qualification words without matching “A Level” inside “AS Level”. */
export function pickerQueryLevel(query: string): Level | undefined {
  const text = query.toLowerCase().replace(/[-–]/g," ");
  const aliases: [RegExp,Level][] = [
    [/\bi\s*gcse\b|\binternational gcse\b/,"igcse"],[/\bgcse\b/,"gcse"],
    [/\bas(?:\s+level)?\b/,"as-level"],[/\ba\s*level\b/,"a-level"],
    [/\bo\s*level\b/,"o-level"],[/\blevel\s*2\b/,"level-2"],[/\blevel\s*3\b/,"level-3"],
    [/\bnational\s*5\b|\bn5\b/,"national-5"],[/\badvanced\s+higher\b/,"advanced-higher"],[/^higher$|\b(?:sqa|scottish)\s+higher\b/,"higher"],
    [/\bib\b|\binternational baccalaureate\b/,"ib"],[/\bap\b|\badvanced placement\b/,"ap"],
  ];
  // “AS” on its own is unambiguous here; in general prose prefer “AS level”.
  return aliases.find(([pattern,level])=>pattern.test(text) &&
    (level!=="as-level" || /(?:^as$|^as\s|\bas\s+level\b|\sas$)/.test(text)))?.[1];
}

export function visiblePickerCourses(
  catalogue: readonly CoursePickerSubject[], query: string, level?: Level | "", exactPaths: readonly string[] = [],
) {
  const wantedLevel = level || pickerQueryLevel(query);
  const exact = new Set(exactPaths);
  const code = qualificationSearchCode(query);
  const results: {item:CoursePickerSubject;rank:number}[] = [];
  for (const item of catalogue) {
    if (wantedLevel && item.level !== wantedLevel) continue;
    const path = `/${item.level}/${item.slug}/`;
    const exactBoards = item.boards.filter(board=>exact.has(path+board.code) ||
      !!code && board.specifications.some(spec=>spec.code.toUpperCase()===code));
    const boards = exactBoards.length ? exactBoards : matchingPickerBoards(item,query);
    if (boards.length) results.push({item:{...item,boards},rank:exactBoards.length ? 0 : 1});
  }
  // Sort exact code hits first. The catalogue's normal ordering stays intact otherwise.
  return results.sort((a,b)=>a.rank-b.rank).map(row=>row.item);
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
