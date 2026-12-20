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
