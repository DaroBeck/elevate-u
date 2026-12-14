export type ExamQuestion = { number: number; page: number; endPage: number; top: number; marks: number; kind: "choice" | "written" };
export type ExamEdition = {
  id: string; title: string; code: string; minutes: number; marks: number; pages: number;
  source: string; markScheme?: string; sha256: string; questions: ExamQuestion[];
};

export const pilotArchive = "/igcse/biology/cambridge/past-papers?session=June+2024&format=a-star-g";
const base = "https://www.cambridgeinternational.org/Images/";
const choicePages = [2,2,2,2,3,3,3,3,4,4,5,5,6,6,7,7,7,7,8,8,8,9,9,9,9,10,10,10,10,11,12,12,13,14,14,15,15,16,16,16];
// Heading offsets in PDF points from the top of each exact public PDF page.
const choiceTop = [64,221,351,550,64,298,428,624,64,302,64,377,64,262,64,284,414,545,64,220,519,64,194,362,519,64,245,375,505,64,64,485,64,64,585,64,613,64,194,387];
const writtenPages = [[1,2,5,17],[2,6,8,10],[3,9,11,11],[4,12,13,11],[5,14,15,8],[6,16,17,14],[7,18,18,9]];

// Only question structure, physical page positions and printed marks are stored.
// Both source documents are publicly released by Cambridge; no answer key is used.
const pilotEditions: ExamEdition[] = [
  {id:"cambridge-biology-0610-21-june-2024", title:"Paper 2 · Multiple Choice (Extended)", code:"0610/21", minutes:45, marks:40, pages:16,
    source:base+"520442-june-2024-question-paper-21.pdf", markScheme:base+"520430-june-2024-mark-scheme-paper-21.pdf", sha256:"3cf62648a2d315d22ac652051ce5c16ac082328e92eea267ee942895880e53eb",
    questions:choicePages.map((page,i)=>({number:i+1,page,endPage:page,top:choiceTop[i],marks:1,kind:"choice"}))},
  {id:"cambridge-biology-0610-41-june-2024", title:"Paper 4 · Theory (Extended)", code:"0610/41", minutes:75, marks:80, pages:20,
    source:base+"649822-june-2024-question-paper-41.pdf", markScheme:base+"649816-june-2024-mark-scheme-paper-41.pdf", sha256:"eb485797e1cb553149a322327435d0adf7bfe5c637ffa9f2f134db0358e9acac",
    questions:writtenPages.map(([number,page,endPage,marks])=>({number,page,endPage,top:62,marks,kind:"written"}))},
];

export function getExamEdition(id: string) { return pilotEditions.find((exam) => exam.id === id); }

export function examDeskEditionForPaper(storageKey: string, questionUrl?: string) {
  if (storageKey !== "igcse/biology/cambridge" || !questionUrl) return undefined;
  return pilotEditions.find((entry) => entry.source === questionUrl);
}

export function examDeskHref(storageKey: string, questionUrl?: string) {
  const exam = examDeskEditionForPaper(storageKey, questionUrl);
  return exam ? "/exam-desk/" + exam.id : undefined;
}

export function examDocumentHref(exam: ExamEdition, page: number, question?: ExamQuestion) {
  // Browsers that honor FitH scroll inside the page. Others still receive the page fragment.
  const offset = question && question.page === page ? Math.max(0, Math.floor((question.top-50)*4/3)) : null;
  return exam.source + "#page=" + page + (offset === null ? "" : "&view=FitH," + offset);
}

export const choices = ["A", "B", "C", "D"] as const;
export const maxExamExtraPercent = 200;
export function isExamExtraPercent(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= maxExamExtraPercent;
}
export type ExamClock = { status: "ready" | "running" | "paused" | "finished"; total: number; remaining: number; deadline: number | null; extraPercent?: number };
export function readyClock(minutes: number, extra = 0): ExamClock {
  const extraPercent = isExamExtraPercent(extra) ? extra : 0;
  const total = Math.round(minutes * 60 * (1 + extraPercent / 100));
  return {status:"ready",total,remaining:total,deadline:null,extraPercent};
}
export function clockLeft(clock: ExamClock, now: number) {
  return clock.status === "running" && clock.deadline !== null ? Math.min(clock.total,Math.max(0, Math.ceil((clock.deadline-now)/1000))) : clock.remaining;
}
export function advanceClock(clock: ExamClock, action: "start" | "pause" | "finish", now: number): ExamClock {
  const remaining = clockLeft(clock, now);
  if (clock.status === "finished") return clock;
  if (action === "finish" || remaining === 0) return {...clock,status:"finished",remaining,deadline:null};
  if (action === "start" && (clock.status === "ready" || clock.status === "paused")) {
    return {...clock,status:"running",remaining,deadline:now+remaining*1000};
  }
  if (action === "pause" && clock.status === "running") return {...clock,status:"paused",remaining,deadline:null};
  return clock;
}
