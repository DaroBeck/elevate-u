// Separate browse sections without changing existing course URLs or saved work.
export function appliedFamily(subject: string): "t-levels" | "btecs" | undefined {
  if (/^T Level\s*:/i.test(subject)) return "t-levels";
  if (/^BTEC\b/i.test(subject)) return "btecs";
}

export function isNonEnglishMedium(level: string, subjectSlug: string): boolean {
  if (["national-5", "higher", "advanced-higher"].includes(level)) {
    return subjectSlug === "gaidhlig";
  }
  return ["gcse", "as-level", "a-level"].includes(level) &&
    ["cymraeg-language-and-literature", "welsh-language", "welsh-literature"].includes(subjectSlug);
}

// Current catalogue scope only. The original qualification and resource records
// remain available to archive/specification lookups and can be re-enabled.
const level2Subjects = new Set([
  "Further Maths", "Additional Maths", "Extended Mathematics",
  "Functional Skills English", "Functional Skills Mathematics",
  "Engineering Design", "Engineering Manufacture", "Engineering (Technical Award)", "Engineering",
  "Sport Science", "Sport Studies", "Sports Studies (Technical Award)",
  "Sport and Coaching Principles", "Health and Fitness (Technical Award)",
  "BTEC Sport (Tech Award)", "BTEC Health and Social Care (Tech Award)",
]);

// Keep the order used by the Level 3 browse page and header.
const level3Subjects = [
  "Additional Maths", "Core Maths B (MEI)", "Criminology", "Extended Project",
  "Medical Science", "Sport", "Core Maths", "Health and Social Care",
  "Engineering", "Human Biology", "Applied Science", "Applied General Science", "AEA Mathematics",
  "BTEC Sport (National 2016)",
  "BTEC Health and Social Care (National AAQ)", "BTEC Health and Social Care (National 2016)",
  "BTEC Engineering (National AAQ)", "BTEC Engineering (National 2016)",
  "BTEC Applied Science (National AAQ)", "BTEC Applied Science (National 2016)",
] as const;

const level3Order = new Map<string, number>(level3Subjects.map((subject, index) => [subject, index]));

export function level3SubjectPriority(subject: string): number {
  return level3Order.get(subject) ?? level3Order.size;
}

// Seven largest pathways by 2025/26 DfE entrants, plus Science for
// ElevateU's STEM coverage. Retain older variants of these same pathways.
const tLevelSubjects = new Set([
  "T Level: Education and Early Years",
  "T Level: Health",
  "T Level: Design and Development for Engineering and Manufacturing",
  "T Level: Management and Administration",
  "T Level: Design, Surveying and Planning for Construction",
  "T Level: Digital Software Development",
  "T Level: Animal Care and Management",
  "T Level: Science",
  "T Level: Education and Early Years (legacy cohort)",
  "T Level: Health (legacy cohort)",
  "T Level: Design, Surveying and Planning for Construction (legacy cohort)",
  "T Level: Digital Production, Design and Development (legacy cohort)",
  "T Level: Science (legacy cohort)",
]);

export function isPausedQualification(level: string, subject: string, board: string): boolean {
  if (level !== "level-2" && level !== "level-3") return false;
  if (board === "ual") return true;
  if (appliedFamily(subject) === "t-levels") return !tLevelSubjects.has(subject);
  return level === "level-2" ? !level2Subjects.has(subject) : !level3Order.has(subject);
}
