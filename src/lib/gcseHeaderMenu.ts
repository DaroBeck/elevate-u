import { subjectsForLevel, examBoardsFor, internationalExamBoardRank, OTHER_SUBJECTS_LABEL, slugify } from "./subjects";

// One curated header subject list, with both qualifications' exact routes intact.
// Similar but differently named subjects stay separate rather than silently
// treating two distinct syllabuses as the same one.
export function gcseHeaderGroups() {
  const subjects = new Map<string, { label: string; entries: { label: string; directHref: string; links: [] }[] }>();
  for (const level of ["gcse", "igcse"] as const) {
    for (const subject of subjectsForLevel(level)) {
      if (subject === OTHER_SUBJECTS_LABEL) continue;
      const slug = slugify(subject);
      const group = subjects.get(slug) ?? { label: subject, entries: [] };
      for (const board of examBoardsFor(level, subject)) {
        // IGCSE-only routes with an unfamiliar board code still follow GCSE.
        // Known international boards already have explicit labels.
        const label = level === "igcse" && !internationalExamBoardRank(level, board.code)
          ? `International ${board.name}` : board.name;
        group.entries.push({ label, directHref: `/${level}/${slug}/${board.code}`, links: [] });
      }
      subjects.set(slug, group);
    }
  }
  return [...subjects].map(([key, group]) => ({ key, ...group }))
    .sort((a, b) => a.label.localeCompare(b.label));
}
