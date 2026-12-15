// The courses with an indexed question bank (src/lib/questionBankIndexed.ts),
// without its data, for pages such as the Student Hub that only link to them.
// tests/questionBankRoutes.test.ts keeps the two lists in step.
export const questionBankRoutes = [
  { path: "/a-level/biology/ocr-a", name: "Biology A", level: "A Level", board: "OCR" },
  { path: "/as-level/biology/ocr-a", name: "Biology A", level: "AS Level", board: "OCR" },
  { path: "/a-level/chemistry/edexcel", name: "Chemistry", level: "A Level", board: "Pearson Edexcel" },
  { path: "/as-level/chemistry/edexcel", name: "Chemistry", level: "AS Level", board: "Pearson Edexcel" },
  { path: "/a-level/mathematics/ocr-b", name: "Mathematics B (MEI)", level: "A Level", board: "OCR" },
  { path: "/as-level/mathematics/ocr-b", name: "Mathematics B (MEI)", level: "AS Level", board: "OCR" },
  { path: "/a-level/further-mathematics/ocr-b", name: "Further Mathematics B (MEI)", level: "A Level", board: "OCR" },
  { path: "/as-level/further-mathematics/ocr-b", name: "Further Mathematics B (MEI)", level: "AS Level", board: "OCR" },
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
