import { noteMatchesChoice, readNoteVariant, type NoteVariant } from "./noteVariants";
import { canViewSubtopic, type MembershipTier } from "./membership";
import { legacyNotesLink, parseNoteBundle, type NoteBundle } from "./revisionNoteAssets";

// Revision notes are organised as Topics → Subtopics, each subtopic holding
// rich HTML content. Shown in a two-pane reader (notes on the left, topics on the right) and authored by staff at /staff/revision-notes.

export type RnSubtopic = {
  id: string;
  title: string;
  // The typed (on-page) notes as rich HTML.
  html: string;
  // The downloadable PDF version (R2 / external link).
  pdfUrl?: string;
  bundle?: NoteBundle;
  variant?: NoteVariant;
};
export type RnTopic = { id: string; title: string; subtopics: RnSubtopic[] };
export type RevisionNotes = {
  examCode?: string;
  topics: RnTopic[];
};

let idCounter = 0;
function nextId(prefix: string) {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter}`;
}

export function makeSubtopic(): RnSubtopic {
  return { id: nextId("s"), title: "New subtopic", html: "" };
}

export function makeTopic(): RnTopic {
  return { id: nextId("t"), title: "New topic", subtopics: [makeSubtopic()] };
}

// Safely coerce stored JSON into RnTopic[] (drops anything malformed).
export function parseRevisionTopics(value: unknown): RnTopic[] {
  if (!Array.isArray(value)) return [];
  const topics: RnTopic[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const t = raw as Record<string, unknown>;
    const subs: RnSubtopic[] = [];
    if (Array.isArray(t.subtopics)) {
      for (const rawSub of t.subtopics) {
        if (!rawSub || typeof rawSub !== "object") continue;
        const s = rawSub as Record<string, unknown>;
        const bundle = parseNoteBundle(s.bundle);
        const variant=readNoteVariant(s.variant);
        subs.push({
          id: typeof s.id === "string" ? s.id : nextId("s"),
          title: String(s.title ?? ""),
          ...(bundle ? {bundle} : {}),
          ...(variant ? {variant} : {}),
          html: String(s.html ?? ""),
          ...(typeof s.pdfUrl === "string" && s.pdfUrl
            ? { pdfUrl: s.pdfUrl }
            : {}),
        });
      }
    }
    topics.push({
      id: typeof t.id === "string" ? t.id : nextId("t"),
      title: String(t.title ?? ""),
      subtopics: subs,
    });
  }
  return topics;
}

export type OutlineNode = { title: string; subtopics: { title: string }[] };

// Merge a scheme-of-work outline into revision notes: add any missing topics /
// subtopics (matched by title) while keeping existing notes (html) intact.
export function mergeRevisionOutline(
  topics: RnTopic[],
  outline: OutlineNode[],
): RnTopic[] {
  const next = topics.map((t) => ({ ...t, subtopics: [...t.subtopics] }));
  for (const src of outline) {
    let topic = next.find((t) => t.title.trim() === src.title.trim());
    if (!topic) {
      topic = { id: nextId("t"), title: src.title, subtopics: [] };
      next.push(topic);
    }
    for (const srcSub of src.subtopics) {
      const exists = topic.subtopics.some(
        (s) => s.title.trim() === srcSub.title.trim(),
      );
      if (!exists) {
        topic.subtopics.push({ id: nextId("s"), title: srcSub.title, html: "" });
      }
    }
  }
  return next;
}

// Flattened subtopics with a global index (index 0 is the free one).
export function flattenSubtopics(notes: RevisionNotes) {
  const flat: { topic: RnTopic; sub: RnSubtopic; globalIndex: number }[] = [];
  let i = 0;
  for (const topic of notes.topics) {
    for (const sub of topic.subtopics) {
      flat.push({ topic, sub, globalIndex: i });
      i += 1;
    }
  }
  return flat;
}

// What a student may receive: subtopics their plan can't open lose their
// content, and PDF links are only sent to plans that can download them, so
// neither reaches the browser for a locked student or a Gold trial.
export function notesForMember(notes: RevisionNotes, canView: (globalIndex: number) => boolean, canDownload: boolean): RevisionNotes {
  let index = 0;
  return {
    ...notes,
    topics: notes.topics.map(topic => ({
      ...topic,
      subtopics: topic.subtopics.map(sub => {
        const open = canView(index++);
        const { pdfUrl, bundle: _privateBundle, ...rest } = sub;
        void _privateBundle;
        return open ? { ...rest, ...(canDownload && pdfUrl ? { pdfUrl } : {}) } : { ...rest, html: "" };
      }),
    })),
  };
}

export function canReadNote(sub: RnSubtopic | undefined, index: number, tier: MembershipTier) {
  // A whole-course PDF must not accidentally become the free first-subtopic taster.
  return sub?.bundle?.courseReader ? tier !== "free" : canViewSubtopic(index,tier);
}

/** Information needed for the viewer, without any bucket keys or source links. */
export function revisionReaderData(notes: RevisionNotes, tier: MembershipTier) {
  return flattenSubtopics(notes).map(({sub, globalIndex}) => {
    const allowed=canReadNote(sub,globalIndex,tier);
    return ({
    title: sub.title,
    html: allowed ? sub.html : "",
    pages: allowed ? sub.bundle?.pages ?? 0 : 0,
    hasDownload: allowed && Boolean(sub.bundle || legacyNotesLink(sub.pdfUrl)),
    available:allowed,
    courseReader:sub.bundle?.courseReader === true,
    navigation:allowed ? sub.bundle?.navigation : undefined,
  }); });
}


/** Shared notes apply to every view; an exact note replaces the shared version
 * of the same topic/subtopic, without changing the permanent PDF asset index. */
export function noteIndicesForChoice(notes: RevisionNotes, choice: NoteVariant) {
  const key=(topic:string,sub:string,course:boolean)=>course?"whole-course":
    JSON.stringify([topic.trim().toLowerCase(),sub.trim().toLowerCase()]);
  const eligible=flattenSubtopics(notes).filter(({sub})=>noteMatchesChoice(sub.variant,choice));
  const specificity=(sub:RnSubtopic)=>Number(Boolean(sub.variant?.tier))+Number(Boolean(sub.variant?.format));
  const greatest=new Map<string,number>();
  for(const {topic,sub} of eligible) {
    const k=key(topic.title,sub.title,Boolean(sub.bundle?.courseReader));
    greatest.set(k,Math.max(greatest.get(k) ?? 0,specificity(sub)));
  }
  return eligible.filter(({topic,sub})=>specificity(sub)===greatest.get(key(topic.title,sub.title,Boolean(sub.bundle?.courseReader))))
    .map(({globalIndex})=>globalIndex);
}
