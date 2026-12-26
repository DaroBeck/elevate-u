import { appliedBrowseGroup, appliedCourseLabel, appliedGroupOrder, type AppliedFamily } from "./qualificationBrowseGroups";
import { appliedFamily } from "./qualificationFamilies";
import { level2MenuSubjects, level3MenuSubjects, slugify } from "./subjects";

export type MenuCourse = { label: string; href: string; group?: string; displayLabel?: string };

const levels = [
  ["/level-2", level2MenuSubjects],
  ["/level-3", level3MenuSubjects],
] as const;

const menus: Record<string, MenuCourse[]> = {
  "/level-2": [],
  "/level-3": [],
  "/btecs": [],
  "/t-levels": [],
};

for (const [levelHref, courses] of levels) {
  for (const course of courses) {
    const family = appliedFamily(course.subject);
    if (family === "t-levels" && course.subject.endsWith(" (legacy cohort)")) continue;
    const href = `${levelHref}/${slugify(course.subject)}/${course.boardCode}`;
    const label = family === "btecs"
      ? course.subject.replace(/^BTEC /, "") + (levelHref === "/level-2" ? " · Level 2" : " · Level 3")
      : family === "t-levels" ? course.subject.replace(/^T Level:\s*/, "") : course.label;
    const entries = menus[family ? `/${family}` : levelHref];
    if (!entries.some(entry => entry.href === href)) entries.push({ href, label, ...(family ? { group: appliedBrowseGroup(family, course.subject, levelHref.slice(1)), displayLabel: appliedCourseLabel(family, course.subject) } : {}) });
  }
}

export const otherQualificationMenus: Readonly<Record<string, readonly MenuCourse[] | undefined>> = menus;

// Keep level 2/3 menus unchanged; applied qualifications have separate
// headings and exact links (no new course routes or hidden subjects).
export function groupedOtherCourses(href: string, courses: readonly MenuCourse[]) {
  const groups = new Map<string, MenuCourse[]>();
  for (const course of courses) {
    const key = course.group ?? "";
    const list = groups.get(key) ?? [];
    list.push(course); groups.set(key, list);
  }
  const family = href.slice(1) as AppliedFamily;
  return [...groups].map(([label, entries]) => ({ label, entries: label ? entries.slice().sort((a,b) => (a.displayLabel ?? a.label).localeCompare(b.displayLabel ?? b.label, "en-GB")) : entries })).sort((a,b) =>
    appliedGroupOrder(family, a.label) - appliedGroupOrder(family, b.label));
}
