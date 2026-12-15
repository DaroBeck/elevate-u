// Used by src/app/api/question-bank/topics (server only: it loads the banks' data).
import { getCourseOverview } from "@/lib/courseOverview";
import { buildBankOutline, type BankTopic } from "@/lib/questionBank";
import { getIndexedQuestionRefs } from "@/lib/questionBankIndexed";
import { questionBankRoutes } from "@/lib/questionBankRoutes";
import { getBankSpecificationDetails } from "@/lib/questionBankSpecDetails";

/** `elsewhere`: tags this course's topic list doesn't have (OCR's withdrawn AS Further
 *  Maths papers Y415/Y416 examine A level topics), and the bank whose list does. */
export type BankTopicMap = { codes: Record<string, string[]>; titles: Record<string, string>; elsewhere?: Record<string, string> };
const cache = new Map<string, Promise<BankTopicMap>>();

/** For one course's bank: each question's topic tags, and each tag's title
 *  as the bank's topic picker shows it. Course data only, nothing per student. */
export function bankTopicMap(path: string): Promise<BankTopicMap> | undefined {
  if (!questionBankRoutes.some(r => r.path === path)) return;
  if (!cache.has(path)) cache.set(path, build(path));
  return cache.get(path);
}

async function outlineTitles(level: string, subject: string, board: string) {
  const titles: Record<string, string> = {};
  const outlines = buildBankOutline(getCourseOverview(level, subject, board), level, subject, board, await getBankSpecificationDetails(level, subject, board));
  const visit = (t: BankTopic) => {
    if (t.displayNumber && !titles[t.displayNumber]) titles[t.displayNumber] = t.title;
    t.children?.forEach(visit);
  };
  for (const outline of outlines) for (const group of outline.groups) group.topics.forEach(visit);
  return titles;
}

async function build(path: string): Promise<BankTopicMap> {
  const [level, subject, board] = path.slice(1).split("/");
  const codes: Record<string, string[]> = {};
  for (const q of getIndexedQuestionRefs(level, subject, board)) codes[q.id] = q.codes;
  const titles = await outlineTitles(level, subject, board);
  const missing = [...new Set(Object.values(codes).flat())].filter(code => !titles[code]);
  // The A level bank also lists its AS questions, under the A level's topics.
  const aLevel = `/a-level/${subject}/${board}`;
  if (!missing.length || level !== "as-level" || !questionBankRoutes.some(r => r.path === aLevel)) return { codes, titles };
  const wider = await outlineTitles("a-level", subject, board);
  const elsewhere: Record<string, string> = {};
  for (const code of missing) if (wider[code]) { titles[code] = wider[code]; elsewhere[code] = aLevel; }
  return { codes, titles, elsewhere };
}
