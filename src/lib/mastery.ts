// Subject Mastery (Seneca/Cognito-style): Topics → Subtopics → Pages → Questions.
// Questions come in three types (mcq / gap / short) and carry a membership
// `tier` — free questions for everyone, plus extra questions unlocked by
// Novice and (more again) Master. Answers are stripped before reaching the
// browser (see toPublicMastery); correctness is decided server-side.

import {
  makeBlock,
  parseBlocks,
  type Block,
  type BlockType,
} from "@/lib/contentOverview";
import { TIER_RANK, type MembershipTier } from "@/lib/membership";

export type QuestionTier = MembershipTier; // "free" | "novice" | "master"
export type QuestionType = "mcq" | "gap" | "short";

export type McqOption = { id: string; text: string; correct: boolean };

type BaseQ = { id: string; tier: QuestionTier; explanation?: string };
export type MasteryQuestion =
  | (BaseQ & { type: "mcq"; prompt: string; options: McqOption[] })
  | (BaseQ & { type: "gap"; prompt: string; answers: string[] })
  | (BaseQ & { type: "short"; prompt: string; answers: string[] });

// A page is an ordered list of items — each item is either a note (a rich
// content block) or a question — so notes and questions can be interleaved.
export type PageItem<Q> =
  | { kind: "note"; block: Block }
  | { kind: "question"; question: Q };
export type Page<Q> = {
  id: string;
  title: string;
  type: string;
  items: PageItem<Q>[];
};
export type Subtopic<Q> = { id: string; title: string; pages: Page<Q>[] };
export type Topic<Q> = { id: string; title: string; subtopics: Subtopic<Q>[] };
export type Tree<Q> = { topics: Topic<Q>[] };

export type Mastery = Tree<MasteryQuestion>;
export type MasteryTopic = Topic<MasteryQuestion>;
export type MasterySubtopicT = Subtopic<MasteryQuestion>;
export type MasteryPage = Page<MasteryQuestion>;

// Answer-free versions sent to the client.
export type PublicMcqOption = { id: string; text: string };
export type PublicQuestion =
  | { id: string; tier: QuestionTier; type: "mcq"; prompt: string; options: PublicMcqOption[] }
  | { id: string; tier: QuestionTier; type: "gap"; prompt: string }
  | { id: string; tier: QuestionTier; type: "short"; prompt: string };
export type PublicMastery = Tree<PublicQuestion>;

export const XP_PER_QUESTION = 10;
export const PAGE_TYPE_SUGGESTIONS = [
  "Learn",
  "Exam-style Questions",
  "Recap",
  "Challenge",
];
export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  mcq: "Multiple choice",
  gap: "Fill the gap",
  short: "Short answer",
};

let idCounter = 0;
function nextId(prefix: string) {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter}`;
}

export function makeMcqOption(correct = false): McqOption {
  return { id: nextId("o"), text: "", correct };
}
export function makeQuestion(type: QuestionType = "mcq"): MasteryQuestion {
  const id = nextId("q");
  if (type === "mcq") {
    return {
      id,
      tier: "free",
      type: "mcq",
      prompt: "",
      options: [makeMcqOption(true), makeMcqOption(), makeMcqOption(), makeMcqOption()],
    };
  }
  return { id, tier: "free", type, prompt: "", answers: [""] };
}
export function makeNoteItem(blockType: BlockType): PageItem<MasteryQuestion> {
  return { kind: "note", block: makeBlock(blockType) };
}
export function makeQuestionItem(type: QuestionType = "mcq"): PageItem<MasteryQuestion> {
  return { kind: "question", question: makeQuestion(type) };
}
export function makePage(type = "Learn"): Page<MasteryQuestion> {
  return { id: nextId("p"), title: "New page", type, items: [makeQuestionItem("mcq")] };
}
export function makeMasterySubtopic(title = "New subtopic"): Subtopic<MasteryQuestion> {
  return { id: nextId("ms"), title, pages: [makePage()] };
}
export function makeMasteryTopic(title = "New topic"): Topic<MasteryQuestion> {
  return { id: nextId("mt"), title, subtopics: [makeMasterySubtopic()] };
}

function toTier(v: unknown): QuestionTier {
  return v === "novice" || v === "master" ? v : "free";
}

function parseQuestion(raw: unknown): MasteryQuestion | null {
  if (!raw || typeof raw !== "object") return null;
  const q = raw as Record<string, unknown>;
  const id = typeof q.id === "string" ? q.id : nextId("q");
  const tier = toTier(q.tier);
  const explanation =
    typeof q.explanation === "string" && q.explanation ? { explanation: q.explanation } : {};
  if (q.type === "mcq") {
    const options: McqOption[] = [];
    if (Array.isArray(q.options)) {
      for (const rawO of q.options) {
        if (!rawO || typeof rawO !== "object") continue;
        const o = rawO as Record<string, unknown>;
        options.push({
          id: typeof o.id === "string" ? o.id : nextId("o"),
          text: String(o.text ?? ""),
          correct: o.correct === true,
        });
      }
    }
    return { id, tier, type: "mcq", prompt: String(q.prompt ?? ""), options, ...explanation };
  }
  if (q.type === "gap" || q.type === "short") {
    const answers = Array.isArray(q.answers)
      ? q.answers.map((a) => String(a)).filter((a) => a.trim())
      : [];
    return { id, tier, type: q.type, prompt: String(q.prompt ?? ""), answers, ...explanation };
  }
  return null;
}

function parsePageItems(p: Record<string, unknown>): PageItem<MasteryQuestion>[] {
  const items: PageItem<MasteryQuestion>[] = [];
  if (Array.isArray(p.items)) {
    for (const raw of p.items) {
      if (!raw || typeof raw !== "object") continue;
      const it = raw as Record<string, unknown>;
      if (it.kind === "note") {
        const block = parseBlocks([it.block])[0];
        if (block) items.push({ kind: "note", block });
      } else if (it.kind === "question") {
        const q = parseQuestion(it.question);
        if (q) items.push({ kind: "question", question: q });
      }
    }
    return items;
  }
  // Back-compat: an older page with separate blocks + questions arrays.
  for (const block of parseBlocks(p.blocks)) items.push({ kind: "note", block });
  if (Array.isArray(p.questions)) {
    for (const rawQ of p.questions) {
      const q = parseQuestion(rawQ);
      if (q) items.push({ kind: "question", question: q });
    }
  }
  return items;
}

export function parseMasteryTopics(value: unknown): Topic<MasteryQuestion>[] {
  if (!Array.isArray(value)) return [];
  const topics: Topic<MasteryQuestion>[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const t = raw as Record<string, unknown>;
    const subtopics: Subtopic<MasteryQuestion>[] = [];
    if (Array.isArray(t.subtopics)) {
      for (const rawSub of t.subtopics) {
        if (!rawSub || typeof rawSub !== "object") continue;
        const s = rawSub as Record<string, unknown>;
        const pages: Page<MasteryQuestion>[] = [];
        if (Array.isArray(s.pages)) {
          for (const rawP of s.pages) {
            if (!rawP || typeof rawP !== "object") continue;
            const p = rawP as Record<string, unknown>;
            pages.push({
              id: typeof p.id === "string" ? p.id : nextId("p"),
              title: String(p.title ?? ""),
              type: String(p.type ?? "Learn"),
              items: parsePageItems(p),
            });
          }
        }
        subtopics.push({
          id: typeof s.id === "string" ? s.id : nextId("ms"),
          title: String(s.title ?? ""),
          pages,
        });
      }
    }
    topics.push({
      id: typeof t.id === "string" ? t.id : nextId("mt"),
      title: String(t.title ?? ""),
      subtopics,
    });
  }
  return topics;
}

export function flattenPages<Q>(tree: Tree<Q>) {
  const flat: {
    topic: Topic<Q>;
    subtopic: Subtopic<Q>;
    page: Page<Q>;
    globalIndex: number;
  }[] = [];
  let i = 0;
  for (const topic of tree.topics)
    for (const subtopic of topic.subtopics)
      for (const page of subtopic.pages) {
        flat.push({ topic, subtopic, page, globalIndex: i });
        i += 1;
      }
  return flat;
}

export function subtopicQuestionIds<Q extends { id: string }>(
  subtopic: Subtopic<Q>,
): string[] {
  const ids: string[] = [];
  for (const p of subtopic.pages)
    for (const it of p.items)
      if (it.kind === "question") ids.push(it.question.id);
  return ids;
}

export function findQuestion(
  mastery: Mastery,
  questionId: string,
): MasteryQuestion | null {
  for (const t of mastery.topics)
    for (const s of t.subtopics)
      for (const p of s.pages)
        for (const it of p.items)
          if (it.kind === "question" && it.question.id === questionId)
            return it.question;
  return null;
}

function normalize(s: string) {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ");
}

// Server-side correctness check. `response` is an optionId (mcq) or text.
export function isAnswerCorrect(q: MasteryQuestion, response: string): boolean {
  if (q.type === "mcq") {
    return q.options.find((o) => o.id === response)?.correct === true;
  }
  const r = normalize(response);
  return Boolean(r) && q.answers.some((a) => normalize(a) === r);
}

// The accepted answer to show as feedback (text types) / correct option (mcq).
export function feedbackFor(q: MasteryQuestion): {
  correctOptionId: string | null;
  acceptedAnswer: string | null;
} {
  if (q.type === "mcq") {
    return { correctOptionId: q.options.find((o) => o.correct)?.id ?? null, acceptedAnswer: null };
  }
  return { correctOptionId: null, acceptedAnswer: q.answers[0] ?? null };
}

function toPublicQuestion(q: MasteryQuestion): PublicQuestion {
  if (q.type === "mcq") {
    return {
      id: q.id,
      tier: q.tier,
      type: "mcq",
      prompt: q.prompt,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
    };
  }
  return { id: q.id, tier: q.tier, type: q.type, prompt: q.prompt };
}

const RANK_TO_TIER: QuestionTier[] = ["free", "novice", "master"];

// Filter to the questions a tier can see and strip their answers. Also reports
// how many are locked above the user's tier and the next tier that unlocks them.
export function toPublicMastery(
  mastery: Mastery,
  userTier: MembershipTier,
): { mastery: PublicMastery; lockedCount: number; nextTier: QuestionTier | null } {
  const rank = TIER_RANK[userTier];
  let lockedCount = 0;
  let nextRank = Infinity;
  const topics = mastery.topics.map((t) => ({
    ...t,
    subtopics: t.subtopics.map((s) => ({
      ...s,
      pages: s.pages.map((p) => {
        const items: PageItem<PublicQuestion>[] = [];
        for (const it of p.items) {
          if (it.kind === "note") {
            items.push({ kind: "note", block: it.block });
          } else if (TIER_RANK[it.question.tier] <= rank) {
            items.push({ kind: "question", question: toPublicQuestion(it.question) });
          } else {
            lockedCount += 1;
            nextRank = Math.min(nextRank, TIER_RANK[it.question.tier]);
          }
        }
        return { ...p, items };
      }),
    })),
  }));
  const nextTier = nextRank === Infinity ? null : RANK_TO_TIER[nextRank] ?? null;
  return { mastery: { topics }, lockedCount, nextTier };
}

export type OutlineNode = { title: string; subtopics: { title: string }[] };

export function mergeMasteryOutline(
  topics: Topic<MasteryQuestion>[],
  outline: OutlineNode[],
): Topic<MasteryQuestion>[] {
  const next = topics.map((t) => ({ ...t, subtopics: [...t.subtopics] }));
  for (const src of outline) {
    let topic = next.find((t) => t.title.trim() === src.title.trim());
    if (!topic) {
      topic = { id: nextId("mt"), title: src.title, subtopics: [] };
      next.push(topic);
    }
    for (const srcSub of src.subtopics) {
      const exists = topic.subtopics.some(
        (s) => s.title.trim() === srcSub.title.trim(),
      );
      if (!exists) {
        topic.subtopics.push({ id: nextId("ms"), title: srcSub.title, pages: [] });
      }
    }
  }
  return next;
}
