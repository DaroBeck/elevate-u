// Learner choices, not qualification access rules. Only an archive that
// offers a matching filter should apply a saved choice.
export const studyTiers = ["Foundation", "Intermediate", "Higher", "Core", "Extended"] as const;
export const studyFormats = ["linear", "modular"] as const;
export type StudyTier = typeof studyTiers[number];
export type StudyFormat = typeof studyFormats[number];
export type StudySubjectDefaults = { tier?: StudyTier; format?: StudyFormat };
export type SubjectDefaultOptions = { tiers: StudyTier[]; formats: StudyFormat[] };
export const emptySubjectDefaultOptions: SubjectDefaultOptions = { tiers: [], formats: [] };
export const studyFormatLabels: Record<StudyFormat, string> = { linear: "Linear", modular: "Modular" };

export function cleanSubjectDefaults(value: unknown): StudySubjectDefaults | undefined {
  if (!value || typeof value !== "object") return;
  const { tier, format } = value as Record<string, unknown>;
  const cleanTier = studyTiers.find(item => item === tier);
  const cleanFormat = studyFormats.find(item => item === format);
  if (cleanTier || cleanFormat) return { ...(cleanTier && { tier: cleanTier }), ...(cleanFormat && { format: cleanFormat }) };
}

export function hasSubjectDefaultOptions(options?: SubjectDefaultOptions) {
  return Boolean(options && (options.tiers.length || options.formats.length));
}

export function canHaveSubjectDefaults(path: string) {
  return /^\/(?:gcse|igcse|o-level)\//.test(path);
}

export function questionBankDefaultTier(params: URLSearchParams, available: readonly string[], saved?: StudyTier) {
  const requested = params.has("tier") ? params.get("tier") : saved;
  return available.find(id => id.toLowerCase() === requested?.toLowerCase()) ?? "all";
}

/** Apply format only where the bank exposes both matching specification outlines. */
export function questionBankDefaultFormat(params: URLSearchParams, outlineIds: readonly string[], saved?: StudyFormat) {
  if (params.has("topicId") || params.has("topic") || params.has("item") || !studyFormats.every(format => outlineIds.includes(format))) return;
  const picked = params.has("format") ? params.get("format") : saved;
  return studyFormats.find(format => format === picked);
}
