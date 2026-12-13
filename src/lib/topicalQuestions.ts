// Topical Questions share the same Topics → Subtopics tree as revision notes.
// Each subtopic holds one or more "sets" (rows), each with a question paper,
// mark scheme, model answers and a video walkthrough.

export type TqSet = {
  id: string;
  name: string;
  questionPaper?: string;
  markScheme?: string;
  modelAnswers?: string;
  videoUrl?: string;
  // Old/legacy specification — shown under a separate heading on the page.
  legacy?: boolean;
  // Unknown older sets stay in staff storage until their origin is confirmed.
  sourceKind?: "past-paper" | "original";
};
export type TqSubtopic = { id: string; title: string; sets: TqSet[] };
export type TqTopic = { id: string; title: string; subtopics: TqSubtopic[] };
export type TopicalQuestions = { topics: TqTopic[] };

let idCounter = 0;
function nextId(prefix: string) {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter}`;
}

export function makeSet(): TqSet {
  return { id: nextId("q"), name: "Question Set 1" };
}
export function makeTqSubtopic(title = "New subtopic"): TqSubtopic {
  return { id: nextId("ts"), title, sets: [makeSet()] };
}
export function makeTqTopic(title = "New topic"): TqTopic {
  return { id: nextId("tt"), title, subtopics: [makeTqSubtopic()] };
}

const OPTIONAL_URLS = [
  "questionPaper",
  "markScheme",
  "modelAnswers",
  "videoUrl",
] as const;

export function parseTopicalTopics(value: unknown): TqTopic[] {
  if (!Array.isArray(value)) return [];
  const topics: TqTopic[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const t = raw as Record<string, unknown>;
    const subtopics: TqSubtopic[] = [];
    if (Array.isArray(t.subtopics)) {
      for (const rawSub of t.subtopics) {
        if (!rawSub || typeof rawSub !== "object") continue;
        const s = rawSub as Record<string, unknown>;
        const sets: TqSet[] = [];
        if (Array.isArray(s.sets)) {
          for (const rawSet of s.sets) {
            if (!rawSet || typeof rawSet !== "object") continue;
            const q = rawSet as Record<string, unknown>;
            const set: TqSet = {
              id: typeof q.id === "string" ? q.id : nextId("q"),
              name: String(q.name ?? ""),
            };
            for (const key of OPTIONAL_URLS) {
              if (typeof q[key] === "string" && q[key]) {
                set[key] = q[key] as string;
              }
            }
            if (q.legacy === true) set.legacy = true;
            if (q.sourceKind === "past-paper" || q.sourceKind === "original") set.sourceKind = q.sourceKind;
            sets.push(set);
          }
        }
        subtopics.push({
          id: typeof s.id === "string" ? s.id : nextId("ts"),
          title: String(s.title ?? ""),
          sets,
        });
      }
    }
    topics.push({
      id: typeof t.id === "string" ? t.id : nextId("tt"),
      title: String(t.title ?? ""),
      subtopics,
    });
  }
  return topics;
}

export function flattenTqSubtopics(tq: TopicalQuestions) {
  const flat: { topic: TqTopic; sub: TqSubtopic; globalIndex: number }[] = [];
  let i = 0;
  for (const topic of tq.topics) {
    for (const sub of topic.subtopics) {
      flat.push({ topic, sub, globalIndex: i });
      i += 1;
    }
  }
  return flat;
}

// The topic/subtopic titles used to sync the outline from revision notes.
export type OutlineNode = { title: string; subtopics: { title: string }[] };

// Merge a revision-notes outline into the topical-questions topics: adds any
// topic/subtopic (matched by title) that isn't already present, keeping every
// existing set. Never deletes existing topical content.
export function mergeOutline(
  topics: TqTopic[],
  outline: OutlineNode[],
): TqTopic[] {
  const next = topics.map((t) => ({ ...t, subtopics: [...t.subtopics] }));
  for (const src of outline) {
    let topic = next.find((t) => t.title.trim() === src.title.trim());
    if (!topic) {
      topic = { id: nextId("tt"), title: src.title, subtopics: [] };
      next.push(topic);
    }
    for (const srcSub of src.subtopics) {
      const exists = topic.subtopics.some(
        (s) => s.title.trim() === srcSub.title.trim(),
      );
      if (!exists) {
        topic.subtopics.push({
          id: nextId("ts"),
          title: srcSub.title,
          sets: [],
        });
      }
    }
  }
  return next;
}

export function onlyTopicalSource(data: TopicalQuestions, sourceKind: NonNullable<TqSet["sourceKind"]>): TopicalQuestions {
  return {
    topics: data.topics.map(topic => ({
      ...topic,
      subtopics: topic.subtopics.map(sub => ({
        ...sub,
        sets: sub.sets.filter(set => set.sourceKind === sourceKind && Boolean(set.questionPaper?.trim())),
      })).filter(sub => sub.sets.length > 0),
    })).filter(topic => topic.subtopics.length > 0),
  };
}
