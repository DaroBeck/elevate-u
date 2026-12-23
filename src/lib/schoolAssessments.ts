import { dateKey, dayAt } from "./studyPlanner";
import { planCoursePattern } from "./planResourceLinks";

export const assessmentTypes = {
  "class-test": "Class test",
  mock: "School mock",
  homework: "Homework",
  project: "Project",
  coursework: "Coursework (school assessment)",
  other: "Other school assessment",
} as const;
export type AssessmentType = keyof typeof assessmentTypes;
export const assessmentModes = { timed: "Timed", untimed: "Untimed", "open-book": "Open book", unspecified: "Not specified" } as const;
export type AssessmentMode = keyof typeof assessmentModes;
export type SchoolAssessment = {
  id: string; title: string; coursePath?: string; subject: string; type: AssessmentType; date: string; mode: AssessmentMode; dueDate?: string;
  marks?: { earned: number; available: number }; teacherGrade?: string;
  comparisonGroup?: string; feedback: string; strengths: string; revisit: string; nextStep: string; createdAt: number; updatedAt: number;
};
export type AssessmentDraft = Omit<SchoolAssessment, "id"|"createdAt"|"updatedAt">;
const str = (x: unknown, max: number) => typeof x === "string" ? x.trim().slice(0,max) : "";
const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 10000;
const timestamp = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
export const validAssessmentDate = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(+dayAt(x)) && dateKey(dayAt(x)) === x;
const isType = (x: unknown): x is AssessmentType => typeof x === "string" && Object.hasOwn(assessmentTypes,x);
const isMode = (x: unknown): x is AssessmentMode => typeof x === "string" && Object.hasOwn(assessmentModes,x);

export function cleanAssessment(value: unknown): SchoolAssessment | undefined {
  if (!value || typeof value !== "object") return;
  const x = value as Record<string, unknown>;
  const id = str(x.id, 128), title = str(x.title, 120), subject = str(x.subject,120);
  if(!/^[\w-]{1,128}$/.test(id) || !title || !subject || !isType(x.type) || !validAssessmentDate(x.date) || !isMode(x.mode)
    || !timestamp(x.createdAt) || !timestamp(x.updatedAt) || x.updatedAt < x.createdAt) return;
  const coursePath = typeof x.coursePath === "string" && x.coursePath.length <= 210 && planCoursePattern.test(x.coursePath) ? x.coursePath : undefined;
  const marks = x.marks && typeof x.marks === "object" ? x.marks as Record<string,unknown> : undefined;
  if (marks && (!num(marks.earned) || !num(marks.available) || marks.available === 0 || marks.earned > marks.available)) return;
  const teacherGrade = str(x.teacherGrade, 40), comparisonGroup = str(x.comparisonGroup, 80);
  return {id,title,subject,type:x.type,date:x.date,mode:x.mode,createdAt:x.createdAt,updatedAt:x.updatedAt,
    ...(coursePath ? {coursePath} : {}), ...(validAssessmentDate(x.dueDate)?{dueDate:x.dueDate}:{}), ...(marks ? {marks:{earned:marks.earned as number,available:marks.available as number}} : {}),
    ...(teacherGrade ? {teacherGrade} : {}), ...(comparisonGroup ? {comparisonGroup} : {}),
    feedback:str(x.feedback, 2500),strengths:str(x.strengths,1000),revisit:str(x.revisit,1000),nextStep:str(x.nextStep,500)};
}

export const emptyAssessmentDraft = (date: string): AssessmentDraft => ({title:"",subject:"",type:"class-test",date,mode:"unspecified",feedback:"",strengths:"",revisit:"",nextStep:""});
export const assessmentScore = (row: SchoolAssessment) => row.marks ? row.marks.earned / row.marks.available * 100 : undefined;
const normalise = (s: string) => s.normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ");
export function assessmentGroupKey(row: SchoolAssessment) {
  // Scores are comparable only when the student explicitly identifies a repeated series.
  // No inferred grade, approximate matching of courses, or mixing open book & timed work.
  if (!row.comparisonGroup || row.mode === "unspecified" || !row.marks) return;
  return JSON.stringify([row.coursePath || "custom:"+normalise(row.subject), row.type, row.mode, normalise(row.comparisonGroup)]);
}
export function assessmentSeries(rows: readonly SchoolAssessment[]) {
  const groups = new Map<string,SchoolAssessment[]>();
  for (const row of rows) {
    const key = assessmentGroupKey(row);
    if (key) groups.set(key, [...(groups.get(key) ?? []),row]);
  }
  return [...groups.entries()].map(([key,group])=>{
    const chronological = [...group].sort((a,b)=> a.date.localeCompare(b.date) || a.createdAt - b.createdAt || a.id.localeCompare(b.id));
    const first = chronological[0], last = chronological.at(-1)!;
    const distinctDays = new Set(chronological.map(a=>a.date)).size;
    const previous = chronological.length>=2 ? chronological.slice(0,-1) : [];
    const distinct = distinctDays >= 2;
    const change = distinct ? assessmentScore(last)! - assessmentScore(first)! : undefined;
    return {key,label:last.comparisonGroup!,subject:last.subject,coursePath:last.coursePath,type:last.type,mode:last.mode,chronological,distinctDays,latest:assessmentScore(last)!,
      change,previousAverage:previous.length ? previous.reduce((n,a)=>n+assessmentScore(a)!,0)/previous.length : undefined};
  }).sort((a,b)=>b.chronological.at(-1)!.date.localeCompare(a.chronological.at(-1)!.date));
}
export function parseSchoolAssessments(raw: string | null): SchoolAssessment[] {
  if (!raw || raw.length > 5_000_000) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    return value.slice(0,1000).flatMap((item): SchoolAssessment[] => {
      const row=cleanAssessment(item); if (!row || seen.has(row.id)) return [];
      seen.add(row.id); return [row];
    }).sort((a,b)=>b.date.localeCompare(a.date) || b.createdAt-a.createdAt || a.id.localeCompare(b.id));
  } catch { return []; }
}
export function revisionPrompt(row: SchoolAssessment) {
  if (row.nextStep) return row.nextStep;
  if (row.revisit) return "Revisit "+row.revisit.slice(0,160)+". Then explain the corrected method from memory.";
  if (row.feedback) return "Read your teacher’s feedback and turn one correction into an active-recall question.";
  if (row.marks && row.marks.earned < row.marks.available) return "Review where marks were lost and identify one skill to practise next.";
  return "Check what went well and identify one topic to revisit later.";
}
