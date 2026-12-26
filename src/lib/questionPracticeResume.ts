import { parseExactResume, type ExactResume } from "./exactStudyResume";
import { parsePracticeSession, practiceModeLabel, type PracticeSession, type PracticeStorage } from "./questionPracticeSessions";
import { bankStorageKey } from "./questionBankStorage";

export const practiceResumeChanged = "elevateu:practice-resume";
const course = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
const attempt = /^try-[a-z0-9-]{1,80}$/i;
export function resumeAttemptId(params: URLSearchParams): string | undefined {
  const id = params.get("resumeSession");
  return id && params.getAll("resumeSession").length === 1 && attempt.test(id) ? id : undefined;
}
export function getPracticeResume(storage: PracticeStorage, owner: string, path: string, id: string): PracticeSession | undefined {
  if (!course.test(path) || !attempt.test(id)) return;
  const session = parsePracticeSession(storage.getItem(bankStorageKey(owner,"practice-session",path+":"+id)));
  return session?.attemptId === id ? session : undefined;
}

export type PracticeResume = ExactResume & { kind: "practice"; path: string; at: number; startedAt: number; deadline?: number; question: number; count: number; flags: number };
export function practiceCourseLabel(path: string) {
  const [level, subject, board] = path.split("/").slice(1);
  const title = (value: string) => value.split("-").map(word => word[0].toUpperCase()+word.slice(1)).join(" ");
  const levels: Record<string,string> = {gcse:"GCSE",igcse:"IGCSE","o-level":"O Level","as-level":"AS Level","a-level":"A Level",ib:"IB",ap:"AP","level-2":"Level 2","level-3":"Level 3","national-5":"National 5",higher:"Higher","advanced-higher":"Advanced Higher"};
  const boards: Record<string,string> = {aqa:"AQA",ocr:"OCR","ocr-a":"OCR A","ocr-b":"OCR B",wjec:"WJEC",ccea:"CCEA",sqa:"SQA",edexcel:"Edexcel",cambridge:"Cambridge","oxford-aqa":"Oxford AQA"};
  return [levels[level] ?? title(level),title(subject),boards[board] ?? title(board)].join(" · ");
}
export function readPracticeResumes(storage: PracticeStorage, owner: string): PracticeResume[] {
  const prefix = bankStorageKey(owner,"practice-session") + ":";
  const result: PracticeResume[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const suffix = key.slice(prefix.length), separator = suffix.lastIndexOf(":");
    const path = suffix.slice(0,separator), id = suffix.slice(separator+1);
    if (!course.test(path) || !attempt.test(id)) continue;
    const session = getPracticeResume(storage,owner,path,id);
    if (!session || session.submittedAt !== undefined) continue;
    const label = `${practiceModeLabel(session.mode)} · Question ${session.at+1}/${session.ids.length}`;
    const parsed = parseExactResume(JSON.stringify({ kind:"practice",href:path+"/question-bank?"+new URLSearchParams({resumeSession:id}),label }));
    if (!parsed || parsed.kind !== "practice") continue;
    result.push({...parsed,kind:"practice",path,at:session.savedAt,startedAt:session.startedAt,deadline:session.deadline,question:session.at+1,count:session.ids.length,flags:session.flagged?.length ?? 0});
  }
  return result.sort((a,b)=>b.at-a.at || a.href.localeCompare(b.href));
}
