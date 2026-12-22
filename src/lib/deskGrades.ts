import type { GradeBoundaryScale, GradeBoundarySeries } from "./gradeBoundaryModel";
import type { SavedPaperScore } from "./paperChecklist";
import { attainedVerifiedBoundary } from "./paperScoreTrends";
import type { StudySubject } from "./studyWorkspace";
import { completeGradeRecipes } from "./deskGradeRecipes";
import { pastPaperKey, type PastPaper } from "./pastPapers";
type BoundCompleteSet = {
  path: string; qualificationCode: string; source: string; format?: "linear";
  components: { key: string; code: string; max: number; factor: number }[];
};

export type GradeRow = {
  id: string; sitting: string; code: string; tier?: string; option?: string; entryCode?: string;
  max: number; scale: GradeBoundaryScale; source: string; thresholds: [string, number][]; completeSet?: BoundCompleteSet;
};
export type GradeEvidence = { grade: string; kind: "component" | "qualification"; label: string; source: string; mark: number; max: number; scale: GradeBoundaryScale; aggregationSource?: string };
export type DeskGrades = { target?: string; current?: { kind: "school"; grade: string } | { kind: "paper" } | { kind: "total"; result: GradeEvidence } };
export const gradeScales: Record<GradeBoundaryScale,string> = {raw:"raw marks",ums:"UMS",scaled:"scaled marks",points:"points"};

export function gradeLabel(value: unknown) {
  if (typeof value !== "string") return;
  const grade = value.trim();
  if (grade && grade.length <= 22 && /^[a-z0-9][a-z0-9 *+./-]*$/i.test(grade))
    return grade.length <= 3 ? grade.toUpperCase() : grade;
}

export function officialGradeSource(value: unknown) {
  if (typeof value !== "string" || value.length > 850) return;
  try {
    const url = new URL(value);
    const boards = ["aqa.org.uk","ocr.org.uk","pearson.com","cambridgeinternational.org","ccea.org.uk","wjec.co.uk","cbac.co.uk","eduqas.co.uk","oxfordaqa.com","ncfe.org.uk","arts.ac.uk","ibo.org","collegeboard.org","healthandcarelearning.wales"];
    if (url.protocol === "https:" && !url.username && !url.password && boards.some(domain=>url.hostname===domain||url.hostname.endsWith("."+domain))) return url.href;
  } catch { /* Ignore malformed source values. */ }
}

// Round-trip the selected published row (not a guessed sitting or nearest match).
export function gradeRows(series?: GradeBoundarySeries): GradeRow[] {
  if (!series || series.scope === "unit") return [];
  const rows = series.sittings.flatMap((row): GradeRow[] => {
    if (!("marks" in row) || row.maxMarkUnavailable) return [];
    const max = row.maxMark ?? series.maxMark;
    const grades = row.grades ?? series.grades;
    const source = officialGradeSource(row.source);
    if (!source || !Number.isSafeInteger(max) || max <= 0 || grades.length !== row.marks.length) return [];
    const thresholds: [string,number][] = [];
    for (let i=0;i<grades.length;i++) {
      const mark = row.marks[i], grade = gradeLabel(grades[i]);
      if (mark === null) continue;
      if (!grade || !Number.isSafeInteger(mark) || mark<0 || mark>max || (mark===0 && grade!=="U")) return [];
      if (thresholds.some(([label,min])=>label===grade||min===mark)) return [];
      thresholds.push([grade,mark]);
    }
    if (!thresholds.some(([label])=>label!=="U")) return [];
    thresholds.sort((a,b)=>b[1]-a[1]);
    const scale = row.scale ?? series.scale ?? "raw", code = series.code;
    const id = JSON.stringify([row.sitting,row.tier??"",row.option??"",row.entryCode??"",scale,max]);
    return [{ id, sitting:row.sitting, code, tier:row.tier, option:row.option, entryCode:row.entryCode,max, scale,source,thresholds }];
  });
  // If metadata cannot uniquely identify a grade row, don't select one arbitrarily.
  return rows.filter(row=>rows.filter(other=>other.id===row.id).length===1);
}

export const gradeRowLabel = (row: GradeRow) => [row.sitting,row.tier,row.option,row.entryCode&&"entry "+row.entryCode,gradeScales[row.scale]].filter(Boolean).join(" · ");

export function gradeFromTotal(row: GradeRow, raw: string): GradeEvidence | undefined {
  if (!/^(?:0|[1-9]\d{0,5})$/.test(raw.trim())) return;
  const mark = Number(raw);
  if (mark > row.max) return;
  return {grade:row.thresholds.find(([,required])=>mark>=required)?.[0]??"U",kind:"qualification",label:gradeRowLabel(row),source:row.source,mark,max:row.max,scale:row.scale};
}

export function gradeFromPaper(subject: StudySubject, score: SavedPaperScore): GradeEvidence | undefined {
  if (score.mode !== "timed" || !score.max) return;
  const [,,,,code,tier] = score.key.split("|");
  if (subject.defaults?.tier && subject.defaults.tier !== tier) return;
  if (subject.defaults?.format || (subject.defaults?.specCode && code?.split("/")[0] !== subject.defaults.specCode)) return;
  const found = attainedVerifiedBoundary(subject.path.slice(1),score);
  const source = officialGradeSource(found?.source);
  if (!found || !source) return;
  return { grade:found.grade,kind:found.kind==="notional"?"component":"qualification",label:score.label,source,mark:found.mark,max:score.max,scale:"raw" };
}

export const supportsCompletePracticeSets = (path: string) =>
  completeGradeRecipes.some(recipe=>recipe.path===path);

// Bind only a unique, complete published exam set to the actual catalogue keys.
// A code on its own could also identify an answer booklet or a modified edition.
const canonicalCode = (code?: string) => code?.toUpperCase().replace(/\s/g,"").replace(/\/0([1-9])(?=[A-Z]*$)/,"/$1");
export function gradeRowsForCourse(path: string, series: GradeBoundarySeries | undefined, papers: readonly PastPaper[] = []): GradeRow[] {
  return gradeRows(series).map(row=>{
    const year = Number(row.sitting.match(/\b(20\d{2})$/)?.[1]);
    if (!year || (year===2022 && path.endsWith("/english-literature/aqa")) || row.entryCode || (row.scale!=="raw" && row.scale!=="scaled")) return row;
    const matching = completeGradeRecipes.filter(recipe=>recipe.path===path && recipe.seriesCode===row.code &&
      recipe.tier===row.tier && recipe.option===row.option && year>=recipe.firstYear &&
      Math.floor((recipe.components.reduce((sum,c)=>sum+c.max*c.factor,0)+5000)/10000)===row.max);
    if (matching.length!==1) return row;
    const recipe=matching[0], source=officialGradeSource(recipe.source);
    if (!source) return row;
    const weighted=recipe.components.some(c=>c.factor!==10000);
    if (row.scale==="scaled" && !weighted) return row;
    const publishedRow: GradeRow = weighted ? {...row,scale:"scaled",id:JSON.stringify([row.sitting,row.tier??"",row.option??"",row.entryCode??"","scaled",row.max])} : row;
    const components: BoundCompleteSet["components"] = [];
    for (const c of recipe.components) {
      const candidates = papers.filter(p=>p.year===year && p.session===row.sitting && canonicalCode(p.code)===canonicalCode(c.code) &&
        (!p.kind || p.kind==="past") && !p.legacy && !p.modified && !p.modificationLabel && !p.assessmentType &&
        p.questionPaper && p.markScheme && (p.maxMarks===undefined || p.maxMarks===c.max) &&
        // H640/03 can be offered as the pure-only 60-mark section. A complete 75-mark
        // component requires the comprehension section too, even when a catalogue
        // entry has omitted the raw maximum.
        (c.code!=="H640/03" || /\bcomprehension\b/i.test(p.title) && !/\b(?:pure only|comprehension only|section [ab])\b/i.test(p.title)) &&
        !/\b(?:answer book|answer booklet|insert|formulae? (?:sheet|booklet)|data (?:sheet|booklet)|specimen|sample|practice|modified|legacy)\b/i.test(p.title));
      if (candidates.length!==1) return publishedRow;
      const key=pastPaperKey(candidates[0]);
      if (components.some(other=>other.key===key)) return publishedRow;
      components.push({...c,key});
    }
    return {...publishedRow,completeSet:{path,qualificationCode:recipe.code,source,format:recipe.format,components}};
  });
}

function completeSetEvidence(subject: StudySubject, row: GradeRow, scores: readonly SavedPaperScore[]) {
  const set=row.completeSet;
  if (!set || set.path!==subject.path || (subject.defaults?.tier && subject.defaults.tier!==row.tier)
      || (subject.defaults?.format && subject.defaults.format!==set.format)
      || (subject.defaults?.specCode && subject.defaults.specCode!==set.qualificationCode)
      || row.scale!==(set.components.some(c=>c.factor!==10000)?"scaled":"raw")) return;
  let weighted=0, at=0;
  for (const component of set.components) {
    const candidates=scores.filter(score=>score.key===component.key && score.mode==="timed");
    if (candidates.length!==1) return;
    const score=candidates[0];
    if ((score.max!==undefined && score.max!==component.max) || !/^\d{1,3}$/.test(score.value.trim())) return;
    const mark=Number(score.value);
    if (mark>component.max) return;
    weighted+=mark*component.factor;
    at=Math.max(at,score.at??0);
  }
  const total=Math.floor((weighted+5000)/10000);
  const result=gradeFromTotal(row,String(total));
  if (result) return {result:{...result,aggregationSource:set.source},at};
}

export function gradeFromCompleteSet(subject: StudySubject, row: GradeRow, scores: readonly SavedPaperScore[]) {
  return completeSetEvidence(subject,row,scores)?.result;
}

type PracticeEntry = { result: GradeEvidence; at: number; comparable: string; grades: string[] };
export type RollingPracticeGrade = { grade: string; kind: GradeEvidence["kind"]; entries: GradeEvidence[] };
export const recentPracticeLimit = 3;

export function rollingPracticeGrade(subject: StudySubject, scores: readonly SavedPaperScore[], rows: readonly GradeRow[] = []): RollingPracticeGrade | undefined {
  const entries: PracticeEntry[] = [];
  // Count a distinct paper only once, using its newest timed attempt. A later open-book attempt
  // neither replaces a timed mark nor enters the calculation.
  const latest = new Map<string, SavedPaperScore>();
  for (const score of scores) {
    if (score.mode !== "timed") continue;
    const existing = latest.get(score.key);
    if (!existing || (score.at ?? 0) > (existing.at ?? 0)) latest.set(score.key,score);
  }
  const timedScores = [...latest.values()];
  for (const score of timedScores) {
    const result = gradeFromPaper(subject,score);
    const boundary = result && attainedVerifiedBoundary(subject.path.slice(1),score);
    if (!result || !boundary) continue;
    const [,,group,,code,tier,modified,...edition] = score.key.split("|");
    const grades = ["U",...boundary.grades.filter(grade=>grade!=="U")];
    entries.push({result,at:score.at??0,grades,comparable:JSON.stringify([result.kind,result.scale,group,code,tier,modified,edition,grades])});
  }
  for (const row of rows) {
    const completed = completeSetEvidence(subject,row,timedScores);
    if (!completed) continue;
    const grades = ["U",...row.thresholds.map(([grade])=>grade).filter(grade=>grade!=="U").reverse()];
    entries.push({...completed,grades,comparable:JSON.stringify(["complete",row.code,row.tier,row.option,row.entryCode,row.scale,grades])});
  }
  // Prefer whole-qualification results. Where a tier hasn't been chosen, the most
  // recent qualifying result picks the comparison group without mixing tiers or components.
  entries.sort((a,b)=>Number(b.result.kind==="qualification")-Number(a.result.kind==="qualification") ||
    b.at-a.at || b.result.label.localeCompare(a.result.label));
  const newest = entries[0];
  if (!newest) return;
  const recent = entries.filter(entry=>entry.comparable===newest.comparable).slice(0,recentPracticeLimit);
  const isNumeric = newest.grades.every(grade=>grade==="U" || /^[1-9]$/.test(grade));
  const valueForGrade = (grade: string) => isNumeric ? grade==="U" ? 0 : Number(grade) : newest.grades.indexOf(grade);
  const levels = recent.map(entry=>valueForGrade(entry.result.grade));
  if (levels.some(level=>!Number.isFinite(level) || level<0)) return;
  // Normalise via each sitting's own official boundaries; averaging raw marks from
  // different sittings would treat papers with different cut-offs as equivalent.
  const average = levels.reduce((total,rank)=>total+rank,0)/levels.length;
  const grade = newest.grades.findLast(value=>valueForGrade(value)<=average) ?? "U";
  return {grade,kind:newest.result.kind,entries:recent.map(entry=>entry.result)};
}

export function suggestedGrades(path: string) {
  if (path.startsWith("/ib/")) return ["7","6","5","4","3","2","1"];
  if (path.startsWith("/ap/")) return ["5","4","3","2","1"];
  if (path.startsWith("/a-level/")) return ["A*","A","B","C","D","E","U"];
  if (path.startsWith("/as-level/")) return ["A","B","C","D","E","U"];
  return [];
}

export function decodeDeskGrades(raw: string | null): DeskGrades {
  if (!raw || raw.length > 2600) return {};
  try {
    const input=JSON.parse(raw);
    const target=gradeLabel(input?.target), school=gradeLabel(input?.current?.grade);
    const result=input?.current?.result;
    let current: DeskGrades["current"];
    if (input?.current?.kind==="school" && school) current={kind:"school",grade:school};
    if (input?.current?.kind==="paper") current={kind:"paper"};
    if (input?.current?.kind==="total" && result?.kind==="qualification" && gradeLabel(result.grade) && typeof result.label==="string" &&
      result.label.length<=350 && officialGradeSource(result.source) && Object.hasOwn(gradeScales,result.scale) &&
      Number.isSafeInteger(result.mark) && Number.isSafeInteger(result.max) && result.mark>=0 && result.max>0 && result.mark<=result.max) {
      current={kind:"total",result:{grade:result.grade,kind:"qualification",label:result.label,source:result.source,mark:result.mark,max:result.max,scale:result.scale}};
    }
    return {target,current};
  } catch { return {}; }
}
