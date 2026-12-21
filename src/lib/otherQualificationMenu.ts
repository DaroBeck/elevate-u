import { appliedFamily } from "./qualificationFamilies";
import { level2MenuSubjects, level3MenuSubjects, slugify } from "./subjects";

type MenuCourse = { label: string; href: string };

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
    if (!entries.some(entry => entry.href === href)) entries.push({ href, label });
  }
}

export const otherQualificationMenus: Readonly<Record<string, readonly MenuCourse[] | undefined>> = menus;
