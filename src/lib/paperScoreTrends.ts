import type { SavedPaperScore } from "./paperChecklist";
import { paperModes, type PaperScoreAttempt, type PaperScoreHistory } from "./paperScoreHistory";
import catalogue from "./paperScoreTrendsBoundaries.json";

type Boundary = {max:number; kind:string; source:string; thresholds:(string|number)[][]};
type Index = Record<string, Record<string, Boundary>>;
const verified: Index = catalogue;
type NamedTier = "Foundation" | "Intermediate" | "Higher";
export type ScoreTier = NamedTier | `${NamedTier} · other editions` | "Other editions / tier not identified" | "Untiered / not identified";

function keyParts(score:SavedPaperScore) {
  const [year,sitting,group,title,code,variant,modified,...edition]=score.key.split("|");
  return {year,sitting,group,title,code,variant,modified,edition};
}
export function scoreTier(score:SavedPaperScore):ScoreTier {
  const {title,variant,modified,edition} = keyParts(score);
  // Prefer explicit tier text, not the code suffix: in international
  // archives that suffix can instead name a regional variant.
  const named=(value:string|undefined):NamedTier|undefined=>{
    const found=(value??"").match(/\b(Foundation|Intermediate|Higher)\b/i)?.[1].toLowerCase();
    return (["Foundation","Intermediate","Higher"] as const).find(t=>t.toLowerCase()===found);
  };
  const tier=named(variant)??named(title);
  const other=modified||edition.length||/\b(?:legacy|specimen|sample|practice|modified)\b/i.test(title??"");
  if(other)return tier?`${tier} · other editions`:"Other editions / tier not identified";
  return tier??"Untiered / not identified";
}

function exactVerifiedBoundary(archive:string, score:SavedPaperScore) {
  if(!Object.hasOwn(verified,archive))return;
  const rows=verified[archive];
  if(!Object.hasOwn(rows,score.key))return;
  const entry=rows[score.key];
  const { kind } = entry;
  const mark=validMark(score);
  if(mark===undefined||mark>entry.max||score.max!==entry.max)return;
  if(kind!=="notional"&&kind!=="qualification")return;
  const ordered=entry.thresholds.flatMap((row):[string,number][]=>
    row.length===2&&typeof row[0]==="string"&&typeof row[1]==="number"?[[row[0],row[1]]]:[]).sort((a,b)=>a[1]-b[1]);
  if(ordered.length!==entry.thresholds.length)return;
  if(!ordered.length||ordered.some(([grade,min],i)=>!grade||!Number.isInteger(min)||min<1||min>entry.max||
      (i>0&&ordered[i-1][1]===min)||ordered.filter(x=>x[0]===grade).length!==1))return;
  return {kind, source:entry.source, ordered, mark} as const;
}

export function attainedVerifiedBoundary(archive:string, score:SavedPaperScore) {
  const verified = exactVerifiedBoundary(archive,score);
  if (!verified) return;
  const {kind,source,ordered,mark} = verified;
  return {kind,source,mark,grades:ordered.map(([grade])=>grade),grade:ordered.findLast(([,min])=>min<=mark)?.[0] ?? "U"} as const;
}

export function nextVerifiedBoundary(archive:string, score:SavedPaperScore) {
  const verified = exactVerifiedBoundary(archive,score);
  if (!verified) return;
  const {kind,source,ordered,mark} = verified;
  const next=ordered.find(([,min])=>min>mark);
  return {kind,source, grade:next?.[0], gap:next?Math.round((next[1]-mark)*1000)/1000:undefined};
}
function validMark(score:SavedPaperScore) {
  const n=Number(score.value);
  if(score.value.trim()&&Number.isFinite(n)&&n>=0&&(!score.max||n<=score.max))return n;
}
export function paperScorePercent(score:SavedPaperScore) {
  const mark=validMark(score);
  return mark!==undefined&&score.max&&score.max>0?Math.round(100*mark/score.max):undefined;
}
export function paperScoreGroups(scores:readonly SavedPaperScore[]) {
  const groups=new Map<ScoreTier,SavedPaperScore[]>();
  for(const score of scores){
    const tier=scoreTier(score);
    groups.set(tier,[...(groups.get(tier)??[]),score]);
  }
  return [...groups].sort(([a],[b])=>a.localeCompare(b));
}

export function scoresByAttemptMode(scores: readonly SavedPaperScore[], history: PaperScoreHistory) {
  return scores.flatMap(score => {
    const attempts = Object.hasOwn(history, score.key) ? history[score.key] : [];
    const latest = new Map<PaperScoreAttempt["mode"], PaperScoreAttempt>();
    for (const attempt of attempts) latest.set(attempt.mode, attempt);
    return latest.size ? [...latest.values()].map(attempt => ({
      ...score, value: attempt.value, mode: attempt.mode, at: attempt.at || score.at,
    })) : [score];
  }).sort((a,b) => (b.at ?? 0) - (a.at ?? 0) || a.label.localeCompare(b.label));
}

export function paperModeLabel(mode: SavedPaperScore["mode"]) {
  return mode ? paperModes[mode] : "Unlabelled earlier attempts";
}

export function paperBoundaryLabel(kind: "notional" | "qualification") {
  return kind === "notional" ? "Notional component boundary" : "Single-paper qualification boundary";
}

export function paperBoundaryExplanation(kind: "notional" | "qualification") {
  return kind === "notional"
    ? "This is a guide for this component, not the overall grade. Awarding uses the combined qualification result."
    : "This qualification was assessed by this paper alone. These are the published cut-offs for this sitting, not a predicted grade.";
}
