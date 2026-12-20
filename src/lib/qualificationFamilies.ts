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

// Paused from the current catalogue, not deleted from the source archives.
// The exact board matters: this must not hide GCSE Business or BTEC Business.
const pausedLevel2 = new Set([
  "Event Operations", "Global Business Communication (French)",
  "Global Business Communication (German)", "Global Business Communication (Spanish)",
  "Creative Design and Production (Technical Award)", "Graphic Design (Technical Award)",
  "Interactive Media (Technical Award)", "Music Technology (Technical Award)",
  "Tourism (Vocational Award)", "Retail Business", "Sport and Coaching Principles",
  "Engineering Programmable Systems",
  "Working with Children in Early Years and Primary Settings",
]);
const pausedLevel3 = new Set([
  "Applied General Business", "Applied General Science", "Tourism", "Art and Design",
  "Mental Health: Individuals and Society",
]);

export function isPausedQualification(level: string, subject: string, board: string): boolean {
  if (level !== "level-2" && level !== "level-3") return false;
  if (board === "ual") return true;
  if (appliedFamily(subject)) return false;
  if (board === "ocr" && /\(Cambridge Technicals\)$/.test(subject)) return true;
  if (level === "level-2") return pausedLevel2.has(subject);
  return pausedLevel3.has(subject) || (board === "wjec" && subject === "Business");
}
