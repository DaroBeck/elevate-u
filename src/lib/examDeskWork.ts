import { choices, isExamExtraPercent, maxExamExtraPercent, readyClock, type ExamClock, type ExamEdition, type ExamQuestion } from "./examDesk";
import type { ExamMark } from "../components/pastpapers/ExamMarkup";

export type ExamResponse = { answer: string; marks: ExamMark[] };
export type ExamWork = { clock: ExamClock; active: number; responses: Record<string, ExamResponse> };
export const emptyResponse: ExamResponse = {answer:"",marks:[]};

export function newExamWork(exam: ExamEdition): ExamWork {
  return {clock:readyClock(exam.minutes),active:0,responses:{}};
}
export function hasExamResponse(response?: ExamResponse) {
  return Boolean(response && (response.answer.trim() || response.marks.length));
}

export function isExamQuestionAnswered(question: ExamQuestion, response?: ExamResponse) {
  return question.kind === "choice" ? choices.some((choice) => choice === response?.answer) : hasExamResponse(response);
}

function isNumberWithin(x: unknown, bound: number): x is number {
  return typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= bound;
}

export function cleanExamMarks(input:unknown):ExamMark[] {
  if(!Array.isArray(input))return [];
  return input.slice(0,1600).flatMap((m:ExamMark):ExamMark[]=>{
    if (!m || typeof m !== "object" || typeof m.id !== "string" || m.id.length > 70 || !/^#[0-9a-f]{6}$/i.test(m.color)) return [];
    const common={id:m.id,color:m.color};
    if ("points" in m) {
      if (!(m.kind==="ink"||m.kind==="line") || !isNumberWithin(m.width,120) || !isNumberWithin(m.opacity,1) ||
          !Array.isArray(m.points) || m.points.length>1000 || !m.points.every(p=>p&&isNumberWithin(p.x,1000)&&isNumberWithin(p.y,680)&&isNumberWithin(p.p,1)))return [];
      return [{...common,kind:m.kind,width:m.width,opacity:m.opacity,points:m.points.map(({x,y,p})=>({x,y,p}))}];
    }
    if (!(m.kind==="math"||m.kind==="text") || !isNumberWithin(m.x,1000)||!isNumberWithin(m.y,680) ||
        typeof m.text!=="string"||m.text.length>1000)return [];
    return [{...common,kind:m.kind,x:m.x,y:m.y,text:m.text}];
  });
}

export function parseExamWork(raw: string | null, exam: ExamEdition): ExamWork {
  const fresh = newExamWork(exam);
  if (!raw || raw.length > 4_000_000) return fresh;
  try {
    const value = JSON.parse(raw);
    const clock = value?.clock;
    if (clock && ["ready","running","paused","finished"].includes(clock.status) &&
      isNumberWithin(clock.total, readyClock(exam.minutes, maxExamExtraPercent).total) && clock.total >= exam.minutes * 60 &&
      isNumberWithin(clock.remaining, clock.total) &&
      (clock.extraPercent === undefined || (isExamExtraPercent(clock.extraPercent) && readyClock(exam.minutes, clock.extraPercent).total === clock.total)) &&
      (clock.status === "running" ? isNumberWithin(clock.deadline, 9e15) : clock.deadline === null)) fresh.clock = clock;
    fresh.active = exam.questions.some(q => q.number === value?.active) ? value.active : 0;
    for (const q of exam.questions) {
      const row = value?.responses?.[q.number];
      if (!row || typeof row.answer !== "string" || !Array.isArray(row.marks)) continue;
      const answer = q.kind === "choice" ? choices.find(x=>x===row.answer) ?? "" : row.answer.slice(0,9000);
      const marks = cleanExamMarks(row.marks);
      fresh.responses[q.number] = {answer,marks};
    }
  } catch { return fresh; }
  return fresh;
}
