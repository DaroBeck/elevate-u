import type { GradeBoundaryScale, GradeBoundarySeries } from "./gradeBoundaryModel";
import type { SavedPaperScore } from "./paperChecklist";
import { attainedVerifiedBoundary } from "./paperScoreTrends";
import type { StudySubject } from "./studyWorkspace";

export type GradeRow = {
  id: string; sitting: string; code: string; tier?: string; option?: string; entryCode?: string;
  max: number; scale: GradeBoundaryScale; source: string; thresholds: [string, number][];
};
export type GradeEvidence = { grade: string; kind: "component" | "qualification"; label: string; source: string; mark: number; max: number; scale: GradeBoundaryScale };
export type DeskGrades = { target?: string; current?: { kind: "school"; grade: string } | { kind: "paper"; key: string } | { kind: "total"; result: GradeEvidence } };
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
  const [,, , ,code,tier] = score.key.split("|");
  if (subject.defaults?.tier && subject.defaults.tier !== tier) return;
  if (subject.defaults?.format || (subject.defaults?.specCode && code?.split("/")[0] !== subject.defaults.specCode)) return;
  const found = attainedVerifiedBoundary(subject.path.slice(1),score);
  const source = officialGradeSource(found?.source);
  if (!found || !source) return;
  return { grade:found.grade,kind:found.kind==="notional"?"component":"qualification",label:score.label,source,mark:found.mark,max:score.max,scale:"raw" };
}

export function gradeFromCompleteSet(subject: StudySubject, row: GradeRow, scores: readonly SavedPaperScore[]) {
  // These published qualifications use the unweighted sum of these exact raw papers.
  // Other subjects must provide a qualification total in the scale the board published.
  const syllabus = subject.path === "/gcse/biology/aqa" && row.code === "8461" ? ["8461",2,100] as const
    : subject.path === "/gcse/mathematics/edexcel" && row.code === "1MA1" ? ["1MA1",3,80] as const : undefined;
  if (!syllabus || row.scale !== "raw" || row.option || row.entryCode || subject.defaults?.format
      || (subject.defaults?.specCode && subject.defaults.specCode !== syllabus[0]) || (row.tier !== "Higher" && row.tier !== "Foundation")
      || (subject.defaults?.tier && subject.defaults.tier !== row.tier) || row.max !== syllabus[1]*syllabus[2]) return;
  const year = row.sitting.match(/\b(20\d{2})$/)?.[1];
  if (!year) return;
  const letter = row.tier === "Higher" ? "H" : "F";
  let total = 0;
  for (let i=1;i<=syllabus[1];i++) {
    const candidates = scores.filter(score=>{
      const [y,sitting,group,title,code,variant,modified,...edition] = score.key.split("|");
      return score.mode==="timed" && score.max===syllabus[2] && y===year && sitting===row.sitting && group===`Paper ${i}` &&
        code===`${syllabus[0]}/${i}${letter}` && variant===row.tier && !modified && edition.length===0 &&
        !/\b(?:legacy|specimen|sample|practice|modified)\b/i.test(title??"");
    });
    if (candidates.length !== 1 || !/^\d{1,3}$/.test(candidates[0].value.trim())) return;
    const mark = Number(candidates[0].value);
    if (mark>syllabus[2]) return;
    total += mark;
  }
  return gradeFromTotal(row,String(total));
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
    const key=input?.current?.key, result=input?.current?.result;
    let current: DeskGrades["current"];
    if (input?.current?.kind==="school" && school) current={kind:"school",grade:school};
    if (input?.current?.kind==="paper" && typeof key==="string" && key.length<=400 && key.length>0) current={kind:"paper",key};
    if (input?.current?.kind==="total" && result?.kind==="qualification" && gradeLabel(result.grade) && typeof result.label==="string" &&
      result.label.length<=350 && officialGradeSource(result.source) && Object.hasOwn(gradeScales,result.scale) &&
      Number.isSafeInteger(result.mark) && Number.isSafeInteger(result.max) && result.mark>=0 && result.max>0 && result.mark<=result.max) {
      current={kind:"total",result:{grade:result.grade,kind:"qualification",label:result.label,source:result.source,mark:result.mark,max:result.max,scale:result.scale}};
    }
    return {target,current};
  } catch { return {}; }
}
