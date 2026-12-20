import { cleanSubjectDefaults, studyFormats, studyTiers, type StudySubjectDefaults, type SubjectDefaultOptions } from "./studySubjectDefaults";

export type NoteVariant = Pick<StudySubjectDefaults, "format" | "tier">;
type VariantLabel = {id: string; name: string};

export function noteVariantFromLabel(variant: VariantLabel): NoteVariant {
  const tokens=(variant.id+" "+variant.name).toLowerCase().split(/[^a-z]+/);
  const formats=studyFormats.filter(f=>tokens.includes(f));
  const tiers=studyTiers.filter(t=>tokens.includes(t.toLowerCase()));
  return {format:formats.length===1 ? formats[0] : undefined,tier:tiers.length===1 ? tiers[0] : undefined};
}

export function mergeCourseStudyOptions(options: SubjectDefaultOptions, variants: VariantLabel[]): SubjectDefaultOptions {
  const labels=variants.map(noteVariantFromLabel);
  const tiers=studyTiers.filter(tier=>options.tiers.includes(tier) || labels.some(v=>v.tier===tier));
  const formats=studyFormats.filter(format=>options.formats.includes(format) || labels.some(v=>v.format===format));
  return {tiers:tiers.length>1 ? tiers : [],formats:formats.length>1 ? formats : []};
}

export function readNoteVariant(input: unknown): NoteVariant | undefined {
  const value=cleanSubjectDefaults(input);
  return value?.format || value?.tier ? { ...(value.format && {format:value.format}), ...(value.tier && {tier:value.tier}) } : undefined;
}

export function noteBrowsingChoice(query: Pick<URLSearchParams,"get">, options: SubjectDefaultOptions, saved?: NoteVariant): NoteVariant {
  const {tiers,formats}=options;
  const queryTier=query.get("tier"), queryFormat=query.get("format");
  return {
    tier: tiers.find(t=>t.toLowerCase()===queryTier?.toLowerCase()) ?? (saved?.tier && tiers.includes(saved.tier) ? saved.tier : tiers.find(t=>t==="Higher"||t==="Extended") ?? tiers[0]),
    format: formats.find(f=>f===queryFormat) ?? (saved?.format && formats.includes(saved.format) ? saved.format : formats[0]),
  };
}

export function noteVariantKey(choice: NoteVariant) {
  return [choice.format ?? "",choice.tier ?? ""].join(":");
}

export function noteMatchesChoice(variant: NoteVariant | undefined, choice: NoteVariant) {
  return (!variant?.format || variant.format===choice.format) && (!variant?.tier || variant.tier===choice.tier);
}

export function noteChoiceParams(query: URLSearchParams, key: "tier" | "format", value: string) {
  const next=new URLSearchParams(query);
  for (const k of ["item","specCode","variant","topic","topicId","group","attempt","spec"]) next.delete(k);
  next.set(key,value);
  return next;
}
