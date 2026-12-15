// The home page's "try a real question": one short, self-contained past-paper
// question from an A level bank, a different one each day.
import { getIndexedQuestionRefs } from "@/lib/questionBankIndexed";
import { questionBankRoutes, type QuestionBankRoute } from "@/lib/questionBankRoutes";
import type { BankQuestionRef } from "@/lib/questionBankIndex";

export type SampleQuestion = { route: QuestionBankRoute; question: BankQuestionRef };

/** Short questions that stand alone: one crop, no shared stem, a mark scheme of
 *  one or two crops, not multiple choice. */
export function sampleCandidates(): SampleQuestion[] {
  return questionBankRoutes.filter(route => route.path.startsWith("/a-level/")).flatMap(route => {
    const [level, subject, board] = route.path.slice(1).split("/");
    return getIndexedQuestionRefs(level, subject, board)
      .filter(q => q.images && !q.images.stem.length && q.images.question.length === 1 &&
        q.images.question[0][2] >= 120 && q.images.question[0][2] <= 600 && q.images.scheme.length >= 1 && q.images.scheme.length <= 2 &&
        q.marks >= 2 && q.marks <= 4 && q.format !== "multiple-choice" && q.codes.length > 0)
      .map(question => ({ route, question }));
  });
}

/** Today's question: the banks take turns, each day a different question. */
export function sampleQuestion(day: number): SampleQuestion | undefined {
  const all = sampleCandidates();
  // Only banks with a good spread of such questions.
  const routes = [...new Set(all.map(c => c.route.path))].filter(path => all.filter(c => c.route.path === path).length >= 20);
  if (!routes.length) return;
  const path = routes[day % routes.length];
  const pool = all.filter(c => c.route.path === path);
  // A stride coprime with most pool sizes spreads consecutive days across papers.
  return pool[(Math.floor(day / routes.length) * 7919) % pool.length];
}
