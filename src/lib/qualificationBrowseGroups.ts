// Presentation grouping only: the catalogue remains the source of every exact
// qualification route and available level. Do not infer additional offerings.
import { apCategories, ibGroups, ibLevelsFor, slugify } from "./subjects";

export const apBrowseGroups = [
  { name: "Mathematics", subjects: apCategories.find(g => g.name === "Math and Computer Science")!.subjects.filter(s => !s.includes("Computer Science")) },
  { name: "Computing & technology", subjects: apCategories.find(g => g.name === "Math and Computer Science")!.subjects.filter(s => s.includes("Computer Science")) },
  { name: "Sciences", subjects: apCategories.find(g => g.name === "Sciences")!.subjects },
  { name: "English", subjects: apCategories.find(g => g.name === "English")!.subjects },
  { name: "History", subjects: apCategories.find(g => g.name === "History and Social Sciences")!.subjects.filter(s => /History|African American Studies/.test(s)) },
  { name: "Government & politics", subjects: apCategories.find(g => g.name === "History and Social Sciences")!.subjects.filter(s => /Government/.test(s)) },
  { name: "Economics & social sciences", subjects: apCategories.find(g => g.name === "History and Social Sciences")!.subjects.filter(s => /economics|Psychology|Human Geography/i.test(s)) },
  { name: "World languages & cultures", subjects: apCategories.find(g => g.name === "AP World Languages and Cultures")!.subjects },
  { name: "Arts & design", subjects: apCategories.find(g => g.name === "Arts")!.subjects },
  { name: "AP Capstone", subjects: apCategories.find(g => g.name === "AP Capstone Diploma Program")!.subjects },
  { name: "Career Kickstart", subjects: apCategories.find(g => g.name === "AP Career Kickstart")!.subjects },
];

// The sixth official subject group is Arts; DP Core is not a seventh group.
const ibGroupLabels = [
  "1 · Language & Literature", "2 · Language Acquisition", "3 · Individuals & Societies",
  "4 · Sciences", "5 · Mathematics", "6 · The Arts", "DP Core",
];
export type IbBrowseSection = { label?: string; subjects: string[] };
export type IbBrowseGroup = { key: string; name: string; sections: IbBrowseSection[] };

export function ibBrowseGroups(): IbBrowseGroup[] {
  const named = ibGroups.filter(group => group.name.startsWith("Named languages:"));
  const used = new Set<string>();
  const names = (subjects: { name: string }[]) => subjects.flatMap(({name}) => {
    if (used.has(name) || !ibLevelsFor(name).length) return [];
    used.add(name); return [name];
  });
  const groups = ibGroups.slice(0, 7).map((group, i) => ({
    key: slugify(group.name), name: ibGroupLabels[i],
    sections: [{ subjects: names(group.subjects) }] as IbBrowseSection[],
  }));
  for (const group of named) {
    const parent = group.name.includes("Language A") ? groups[0] : groups[1];
    const label = group.name.replace("Named languages: ", "");
    parent.sections.push({ label, subjects: names(group.subjects) });
  }
  const limited = ibGroups.slice(7).filter(group => !group.name.startsWith("Named languages:"));
  groups.push({ key: "specialist-ib", name: "Specialist & school-based courses",
    sections: limited.map(group => ({ label: group.name.startsWith("Other") ? "Limited availability" : "School-based, pilot & upcoming", subjects: names(group.subjects) })) });
  return groups.map(group => ({ ...group, sections: group.sections.filter(section => section.subjects.length) })).filter(group => group.sections.length);
}

export type AppliedFamily = "t-levels" | "btecs";
export function appliedBrowseGroup(family: AppliedFamily, subject: string, level: string): string {
  if (family === "btecs") {
    if (level === "level-2") return "Level 2 · Tech Awards";
    if (/\bAAQ\b/i.test(subject)) return "Level 3 · Nationals (AAQ)";
    if (/\b2016\b/.test(subject)) return "Level 3 · Nationals (2016)";
    return "Level 3 · Other Nationals";
  }
  if (/Education|Early Years/.test(subject)) return "Education & Early Years";
  if (/Health|Science|Animal Care/.test(subject)) return "Health, Science & Animal Care";
  if (/Engineering|Manufacturing|Construction/.test(subject)) return "Engineering & Construction";
  if (/Digital/.test(subject)) return "Digital & Computing";
  if (/Management|Administration/.test(subject)) return "Business & Administration";
  return "Other pathways";
}
export function appliedGroupOrder(family: AppliedFamily, group: string) {
  const order = family === "btecs" ? ["Level 2 · Tech Awards", "Level 3 · Nationals (AAQ)", "Level 3 · Nationals (2016)", "Level 3 · Other Nationals"]
    : ["Health, Science & Animal Care", "Engineering & Construction", "Digital & Computing", "Business & Administration", "Education & Early Years", "Other pathways"];
  return order.indexOf(group) < 0 ? order.length : order.indexOf(group);
}
export function appliedCourseLabel(family: AppliedFamily, subject: string) {
  return family === "btecs" ? subject.replace(/^BTEC /, "").replace(/ \((?:Tech Award|National AAQ|National 2016)\)$/, "")
    : subject.replace(/^T Level:\s*/, "").replace(/ \(legacy cohort\)$/, "");
}
