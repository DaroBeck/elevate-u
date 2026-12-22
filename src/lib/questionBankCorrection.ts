import type { BankImage, BankQuestionRef } from "./questionBankIndex";
import { bankDifficultyLabels, type BankDifficulty } from "./questionBankMarks";

export const correctionSchema = "elevateu-question-correction-v1" as const;
export const cropKinds = ["stem", "question", "scheme"] as const;
export type CropKind = typeof cropKinds[number];
export const bankSkillTags = ["practical", "calculation", "data-interpretation", "source-analysis", "proof", "modelling", "comprehension", "translation"] as const;
export type CorrectionFields = { codes: string[]; difficulty: BankDifficulty | null; skills: string[]; crops: Record<CropKind, string[]> };
export type QuestionCorrection = { schema: typeof correctionSchema; route: string; id: string; source: string; before: CorrectionFields; changes: CorrectionFields; reason: string };
export type CorrectionResult = { ok: true; patch: QuestionCorrection; question: BankQuestionRef } | { ok: false; message: string };
const fail = (message:string):CorrectionResult => ({ok:false,message});
const object = (v:unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const cropKey = /^[a-f0-9]{16}$/;
const routeKey = /^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/;
const idKey = /^[a-z0-9-]{1,240}$/;
const tagKey = /^[a-z0-9][a-z0-9._ :/+()~-]{0,150}$/i;
const same = (a:unknown,b:unknown) => JSON.stringify(a) === JSON.stringify(b);

export function correctionFields(q:BankQuestionRef):CorrectionFields {
  return { codes:q.codes.slice(), difficulty:q.difficulty ?? null, skills:q.skills.slice(), crops:{
    stem:q.images?.stem.map(image=>image[0]) ?? [], question:q.images?.question.map(image=>image[0]) ?? [], scheme:q.images?.scheme.map(image=>image[0]) ?? [],
  }};
}

/** Include the source edition, exact part and crop dimensions. An export cannot
 * be accidentally applied after the original question / page / crop changes. */
export function correctionSourceSignature(q:BankQuestionRef) {
  return JSON.stringify([q.id,q.sitting,q.paperCode,q.ref,q.marks,q.title,q.questionPdf,q.schemePdf,q.questionPage,q.contextPage,q.schemePage,q.tier,q.qualLevel,q.legacySpec,q.era,q.format,q.objective,q.boxes,q.images]);
}

function parseFields(raw:unknown):CorrectionFields | undefined {
  if (!object(raw) || Object.keys(raw).some(key=>!["codes","difficulty","skills","crops"].includes(key)) || !object(raw.crops) || Object.keys(raw.crops).some(key=>!cropKinds.includes(key as CropKind))) return;
  function list(v:unknown, valid:RegExp, max=100):string[] | undefined {
    return Array.isArray(v) && v.length<=max && v.every(x=>typeof x==="string" && valid.test(x)) ? v as string[] : undefined;
  }
  const codes=list(raw.codes,tagKey), skills=list(raw.skills,tagKey), stem=list(raw.crops.stem,cropKey), question=list(raw.crops.question,cropKey), scheme=list(raw.crops.scheme,cropKey);
  if (!codes||!skills||!stem||!question||!scheme || !(raw.difficulty===null || typeof raw.difficulty==="string" && Object.hasOwn(bankDifficultyLabels,raw.difficulty))) return;
  return {codes,difficulty:raw.difficulty as BankDifficulty|null,skills,crops:{stem,question,scheme}};
}

export function parseQuestionCorrection(raw:unknown):QuestionCorrection | undefined {
  if (!object(raw) || Object.keys(raw).some(key=>!["schema","route","id","source","before","changes","reason"].includes(key)) || raw.schema!==correctionSchema || typeof raw.route!=="string" || !routeKey.test(raw.route) || typeof raw.id!=="string" || !idKey.test(raw.id) || typeof raw.source!=="string" || raw.source.length>50_000 || typeof raw.reason!=="string" || raw.reason.trim().length<5 || raw.reason.length>500) return;
  const before=parseFields(raw.before),changes=parseFields(raw.changes);
  if (!before || !changes) return;
  return {schema:correctionSchema,route:raw.route,id:raw.id,source:raw.source,before,changes,reason:raw.reason.trim()};
}

/** Known tags are passed by the server/CLI from the exact course outline. The
 * deployed static file is already reviewed; still enforce structural checks. */
export function validateQuestionCorrection(route:string,q:BankQuestionRef,raw:unknown,knownCodes?:ReadonlySet<string>):CorrectionResult {
  const patch=parseQuestionCorrection(raw);
  if (!patch || patch.route!==route || patch.id!==q.id) return fail("Choose the exact indexed question first.");
  if(patch.source!==correctionSourceSignature(q) || !same(patch.before,correctionFields(q))) return fail("This indexed question changed. Reload and review a fresh draft.");
  const { changes }=patch;
  if(same(changes,patch.before)) return fail("Make at least one change before exporting a correction.");
  const distinct=(v:string[])=>new Set(v).size===v.length;
  if (!distinct(changes.codes)||!distinct(changes.skills)) return fail("Remove duplicate topic or skill tags.");
  if(changes.codes.some(code=>!q.codes.includes(code) && knownCodes && !knownCodes.has(code))) return fail("New topic codes must be in the exact course outline.");
  // Existing legacy/unmapped tags may be retained or removed; never introduce arbitrary tags.
  if(changes.skills.some(skill=>!q.skills.includes(skill) && !bankSkillTags.includes(skill as typeof bankSkillTags[number]))) return fail("Choose a recognised question style.");
  const images=q.images && {base:q.images.base,stem:[] as BankImage[],question:[] as BankImage[],scheme:[] as BankImage[]};
  for(const kind of cropKinds){
    const original=q.images?.[kind]??[], requested=changes.crops[kind];
    if(!distinct(requested) && !same(requested,patch.before.crops[kind])) return fail("Remove repeated crop keys when editing a crop list.");
    if(!requested.length && kind==="question" && original.length) return fail("Keep at least one question crop.");
    if(!requested.length && kind==="scheme" && original.length) return fail("Keep at least one existing mark-scheme crop; use the repair upload workflow for a missing replacement.");
    const verified:BankImage[]=[];
    for(const key of requested){
      const matching=original.filter(image=>image[0]===key);
      if(!matching.length || matching.some(image=>!same(image,matching[0]))) return fail("Only existing, exact-question crops with verified dimensions may be used. Upload replacement crops separately.");
      const image=matching[0];
      if(!Number.isSafeInteger(image[1])||image[1]<=0||!Number.isSafeInteger(image[2])||image[2]<=0) return fail("Crop dimensions are invalid; replace through the repair uploader.");
      verified.push(image);
    }
    if(images) images[kind]=verified;
  }
  if(q.boxes?.some(box=>!changes.crops.question.includes(box.image))) return fail("Keep crops with interactive answer boxes. A replacement needs re-indexed answer positions.");
  const question={...q,codes:changes.codes,difficulty:changes.difficulty ?? undefined,skills:changes.skills,...(images?{images}:{}),
    ...(q.cropQuality?{cropQuality:q.cropQuality.filter(flag=>!cropKinds.some(kind=>patch.before.crops[kind].some(key=>flag.startsWith(key+" ")&&!changes.crops[kind].includes(key))))}:{})};
  return {ok:true,patch,question};
}

/** Only patches bundled in a reviewed repository release affect students.
 * Stale patches fail closed: the current indexed data remains visible. */
export function applyPublishedQuestionCorrections(route:string,question:BankQuestionRef,patches:readonly unknown[]):BankQuestionRef {
  let q=question;
  for(const raw of patches){
    if(!object(raw)||raw.id!==q.id) continue;
    const result=validateQuestionCorrection(route,q,raw);
    if(!result.ok) continue;
    q=result.question;
  }
  return q;
}
