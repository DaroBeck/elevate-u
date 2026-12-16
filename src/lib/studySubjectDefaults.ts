// Learner choices, not qualification access rules. Only an archive that
// offers a matching filter should apply a saved choice.
export const studyTiers = ["Foundation", "Intermediate", "Higher", "Core", "Extended"] as const;
export const studyFormats = ["linear", "modular"] as const;
export type StudyTier = typeof studyTiers[number];
export type StudyFormat = typeof studyFormats[number];
export type StudySubjectDefaults = { tier?: StudyTier; format?: StudyFormat; specCode?: string };
export type SubjectDefaultOptions = { tiers: StudyTier[]; formats: StudyFormat[] };
export const emptySubjectDefaultOptions: SubjectDefaultOptions = { tiers: [], formats: [] };
export const studyFormatLabels: Record<StudyFormat, string> = { linear: "Linear", modular: "Modular" };

export function cleanSubjectDefaults(value: unknown): StudySubjectDefaults | undefined {
  if (!value || typeof value !== "object") return;
  const { tier, format, specCode } = value as Record<string, unknown>;
  const cleanTier = studyTiers.find(item => item === tier);
  const cleanFormat = studyFormats.find(item => item === format);
  const cleanCode = typeof specCode === "string" && /^[A-Z0-9][A-Z0-9 .()\/-]{0,29}$/i.test(specCode) ? specCode : undefined;
  if (cleanTier || cleanFormat || cleanCode) return { ...(cleanCode && { specCode: cleanCode }), ...(cleanTier && { tier: cleanTier }), ...(cleanFormat && { format: cleanFormat }) };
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

export type SetupSpecification = { code: string; name: string };
export function exactSetupSpecification(specs: readonly SetupSpecification[], explicit: string | undefined, format?: StudyFormat, tier?: StudyTier) {
  if (explicit !== undefined) return specs.find(spec => spec.code === explicit);
  if (specs.length === 1) return specs[0];
  let matching = [...specs];
  for (const option of [format, tier]) {
    if (!option) continue;
    const narrowed = matching.filter(spec => new RegExp("\\b" + option + "\\b", "i").test(spec.name));
    if (narrowed.length) matching = narrowed;
  }
  return matching.length === 1 ? matching[0] : undefined;
}

export function courseContextHref(href: string, params: Pick<URLSearchParams, "get">) {
  const hashAt = href.indexOf("#");
  const hash = hashAt === -1 ? "" : href.slice(hashAt);
  const [path, query = ""] = (hashAt === -1 ? href : href.slice(0, hashAt)).split("?", 2);
  const out = new URLSearchParams(query);
  const tier = params.get("tier"), format = params.get("format"), specCode = params.get("specCode");
  const choices = {
    tier: tier && (tier === "all" || studyTiers.some(t => t.toLowerCase() === tier.toLowerCase())) ? tier : null,
    format: format && studyFormats.some(f => f === format) ? format : null,
    specCode: specCode ? cleanSubjectDefaults({ specCode })?.specCode : null,
  };
  let incompatible = false;
  for (const [key, value] of Object.entries(choices)) {
    if (!value) continue;
    const old = out.get(key);
    if (old && old.toLowerCase() !== value.toLowerCase()) incompatible = true;
    out.set(key, value);
  }
  if (incompatible && path.endsWith("/past-papers")) {
    for (const key of ["paper", "session", "q"]) out.delete(key);
  }
  return path + (out.size ? "?" + out : "") + hash;
}
