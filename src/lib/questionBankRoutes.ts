// The courses with an indexed question bank (src/lib/questionBankIndexed.ts),
// without its data, for pages such as the Student Hub that only link to them.
// tests/questionBankRoutes.test.ts keeps the two lists in step.
export const questionBankRoutes = [
  { path: "/a-level/biology/ocr-a", name: "Biology A", level: "A Level", board: "OCR" },
  { path: "/as-level/biology/ocr-a", name: "Biology A", level: "AS Level", board: "OCR" },
  { path: "/a-level/biology/aqa", name: "Biology", level: "A Level", board: "AQA" },
  { path: "/as-level/biology/aqa", name: "Biology", level: "AS Level", board: "AQA" },
  { path: "/a-level/biology/edexcel-a", name: "Biology A (Salters-Nuffield)", level: "A Level", board: "Pearson Edexcel" },
  { path: "/as-level/biology/edexcel-a", name: "Biology A (Salters-Nuffield)", level: "AS Level", board: "Pearson Edexcel" },
  { path: "/a-level/biology/edexcel-b", name: "Biology B", level: "A Level", board: "Pearson Edexcel" },
  { path: "/as-level/biology/edexcel-b", name: "Biology B", level: "AS Level", board: "Pearson Edexcel" },
  { path: "/a-level/biology/ocr-b", name: "Biology B (Advancing Biology)", level: "A Level", board: "OCR" },
  { path: "/as-level/biology/ocr-b", name: "Biology B (Advancing Biology)", level: "AS Level", board: "OCR" },
  { path: "/a-level/biology/wjec", name: "Biology", level: "A Level", board: "WJEC" },
  { path: "/as-level/biology/wjec", name: "Biology", level: "AS Level", board: "WJEC" },
  { path: "/a-level/biology/eduqas", name: "Biology", level: "A Level", board: "Eduqas" },
  { path: "/as-level/biology/eduqas", name: "Biology", level: "AS Level", board: "Eduqas" },
  { path: "/a-level/biology/edexcel-ial", name: "Biology", level: "A Level", board: "Pearson Edexcel International" },
  { path: "/as-level/biology/edexcel-ial", name: "Biology", level: "AS Level", board: "Pearson Edexcel International" },
  { path: "/a-level/biology/cambridge", name: "Biology", level: "A Level", board: "Cambridge International" },
  { path: "/as-level/biology/cambridge", name: "Biology", level: "AS Level", board: "Cambridge International" },
  { path: "/a-level/chemistry/edexcel", name: "Chemistry", level: "A Level", board: "Pearson Edexcel" },
  { path: "/as-level/chemistry/edexcel", name: "Chemistry", level: "AS Level", board: "Pearson Edexcel" },
  { path: "/a-level/mathematics/edexcel", name: "Mathematics", level: "A Level", board: "Pearson Edexcel" },
  { path: "/a-level/mathematics/ocr-b", name: "Mathematics B (MEI)", level: "A Level", board: "OCR" },
  { path: "/as-level/mathematics/ocr-b", name: "Mathematics B (MEI)", level: "AS Level", board: "OCR" },
  { path: "/a-level/further-mathematics/ocr-b", name: "Further Mathematics B (MEI)", level: "A Level", board: "OCR" },
  { path: "/as-level/further-mathematics/ocr-b", name: "Further Mathematics B (MEI)", level: "AS Level", board: "OCR" },
  { path: "/gcse/mathematics/aqa", name: "Mathematics", level: "GCSE", board: "AQA" },
  { path: "/gcse/mathematics/ccea", name: "Mathematics", level: "GCSE", board: "CCEA" },
  { path: "/gcse/biology/aqa", name: "Biology", level: "GCSE", board: "AQA" },
  { path: "/gcse/biology/edexcel", name: "Biology", level: "GCSE", board: "Pearson Edexcel" },
  { path: "/gcse/biology/ocr-a", name: "Biology A (Gateway)", level: "GCSE", board: "OCR" },
  { path: "/gcse/biology/ocr-b", name: "Biology B (Twenty First Century)", level: "GCSE", board: "OCR" },
  { path: "/gcse/biology/wjec", name: "Biology", level: "GCSE", board: "WJEC" },
  { path: "/gcse/chemistry/aqa", name: "Chemistry", level: "GCSE", board: "AQA" },
  { path: "/gcse/chemistry/edexcel", name: "Chemistry", level: "GCSE", board: "Pearson Edexcel" },
  { path: "/gcse/chemistry/ocr-a", name: "Chemistry A (Gateway)", level: "GCSE", board: "OCR" },
  { path: "/gcse/chemistry/ocr-b", name: "Chemistry B (Twenty First Century)", level: "GCSE", board: "OCR" },
  { path: "/gcse/chemistry/wjec", name: "Chemistry", level: "GCSE", board: "WJEC" },
  { path: "/gcse/physics/aqa", name: "Physics", level: "GCSE", board: "AQA" },
  { path: "/gcse/geography/aqa", name: "Geography", level: "GCSE", board: "AQA" },
  { path: "/gcse/history/aqa", name: "History", level: "GCSE", board: "AQA" },
  { path: "/gcse/english-language/aqa", name: "English Language", level: "GCSE", board: "AQA" },
  { path: "/gcse/english-literature/aqa", name: "English Literature", level: "GCSE", board: "AQA" },
  { path: "/gcse/french/aqa", name: "French", level: "GCSE", board: "AQA" },
] as const;
export type QuestionBankRoute = (typeof questionBankRoutes)[number];

/** Question ids start with their course's route, slugged ("a-level-biology-ocr-a-2021-…"). */
export const questionIdPrefix = (path: string) => path.slice(1).toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-";

export type BankSummary = { route: QuestionBankRoute; marked: number; awarded: number; max: number; retry: number; week: number; last: number };

/** The student's question-bank marking per course, most recently practised first. */
export function summariseBankScores(scores: Readonly<Record<string, { awarded: number; max: number; at?: number }>>, now: number): BankSummary[] {
  const weekAgo = now - 7 * 864e5;
  // Longest prefix first, so a course is never mistaken for one whose route starts the same way.
  const routes = [...questionBankRoutes].sort((a, b) => b.path.length - a.path.length).map(route => ({ route, prefix: questionIdPrefix(route.path) }));
  const out = new Map<string, BankSummary>();
  for (const [id, s] of Object.entries(scores)) {
    const match = routes.find(r => id.startsWith(r.prefix));
    if (!match) continue;
    const sum = out.get(match.route.path) ?? { route: match.route, marked: 0, awarded: 0, max: 0, retry: 0, week: 0, last: 0 };
    sum.marked++; sum.awarded += s.awarded; sum.max += s.max;
    if (s.awarded < s.max) sum.retry++;
    if (s.at && s.at >= weekAgo) sum.week++;
    sum.last = Math.max(sum.last, s.at ?? 0);
    out.set(match.route.path, sum);
  }
  return [...out.values()].sort((a, b) => b.last - a.last || b.marked - a.marked);
}

export type BankTopicData = { codes: Readonly<Record<string, readonly string[]>>; titles: Readonly<Record<string, string>>; elsewhere?: Readonly<Record<string, string>> };
export type TopicScore = { code: string; title: string; questions: number; awarded: number; max: number; retry: number };
/** Fewest marked questions before a topic is judged. */
export const TOPIC_MIN_QUESTIONS = 2;

/** The student's marks in one course, per topic tag (a question tagged with two
 *  topics counts in both). Weakest first: lowest share of marks, then most marks at stake. */
export function topicScores(path: string, scores: Readonly<Record<string, { awarded: number; max: number }>>, data: BankTopicData): TopicScore[] {
  const prefix = questionIdPrefix(path);
  const out = new Map<string, TopicScore>();
  for (const [id, s] of Object.entries(scores)) {
    if (!id.startsWith(prefix)) continue;
    for (const code of new Set(data.codes[id] ?? [])) {
      const t = out.get(code) ?? { code, title: data.titles[code] ?? code, questions: 0, awarded: 0, max: 0, retry: 0 };
      t.questions++; t.awarded += s.awarded; t.max += s.max;
      if (s.awarded < s.max) t.retry++;
      out.set(code, t);
    }
  }
  return [...out.values()].sort((a, b) => a.awarded / a.max - b.awarded / b.max || b.max - a.max || a.code.localeCompare(b.code, undefined, { numeric: true }));
}

/** Topics worth revising: enough questions marked, and marks dropped. */
export const weakTopics = (topics: readonly TopicScore[]) => topics.filter(t => t.questions >= TOPIC_MIN_QUESTIONS && t.awarded < t.max);

/** The bank, opened on one topic (and, optionally, only the questions to retry there).
 *  A topic this course's list lacks opens the bank that lists it (`data.elsewhere`). */
export const topicHref = (path: string, code: string, retry = false, data?: Pick<BankTopicData, "elsewhere">) =>
  `${data?.elsewhere?.[code] ?? path}/question-bank?topic=${encodeURIComponent(code)}${retry ? "&progress=retry" : ""}`;

/** Start with the question that dropped the most marks, then use up to two
 * questions with no recorded mark. IDs come from the verified course bank. */
export function topicRecoveryIds(code: string, data: BankTopicData, scores: Readonly<Record<string, { awarded: number; max: number; at?: number }>>) {
  const candidates = Object.keys(data.codes).filter(id => data.codes[id].includes(code));
  const missed = (id: string) => scores[id].max - scores[id].awarded;
  const repeat = candidates.filter(id => scores[id] && missed(id) > 0)
    .sort((a, b) => missed(b) - missed(a) || (scores[b].at ?? 0) - (scores[a].at ?? 0) || a.localeCompare(b))[0];
  const fresh = candidates.filter(id => !Object.hasOwn(scores, id)).slice(0, 2);
  return { repeat, fresh };
}

export function topicRecoveryHref(path: string, ids: readonly string[]) {
  const params = new URLSearchParams();
  ids.forEach(id => params.append("refocus", id));
  return `${path}/question-bank?${params}`;
}

export function readTopicRecoveryIds(params: URLSearchParams, knownIds: ReadonlySet<string>) {
  return [...new Set(params.getAll("refocus").slice(0, 3))].filter(id => knownIds.has(id));
}
