import { masteredReview } from "./mistakeReview";
import { paperQuestionTarget } from "./paperQuestionRetry";
import { allSubjectsForLevel, examBoardsFor, levelLabels, slugify, type Level } from "./subjects";
import { studyLink, type Mistake } from "./studyWorkspace";

export type RevisionStatus = "saved" | "retry" | "retried" | "mastered";
type Score = { awarded: number; max: number; at?: number };
type Course = { path: string; label: string };
type Row = { key: string; title: string; subject: string; href?: string; bookmark?: string; mistakes: Mistake[]; state: RevisionStatus; suggestedByScore?: true; score?: Score; notes: string[] };

let routes: Map<string, Course> | undefined;
function courseForId(id: string) {
  routes ??= new Map(Object.keys(levelLabels).flatMap(key => {
    const level = key as Level;
    return allSubjectsForLevel(level).flatMap(name => examBoardsFor(level, name).map(board => {
      const path = "/" + [level,slugify(name),board.code].join("/");
      return [path.slice(1).replaceAll("/", "-"), { path, label: [name,levelLabels[level],board.name].join(" · ") }] as const;
    }));
  }));
  if (/^aqa-8461-(?:2022|2023)-[FH]-/i.test(id)) return routes.get("gcse-biology-aqa");
  return routes.get(/^(.+?)-20\d{2}-/.exec(id)?.[1] ?? "");
}

export function exactBankItem(href?: string) {
  const safe = studyLink(href);
  if (!safe) return;
  const url = new URL(safe, "https://study.local");
  const id = url.searchParams.get("item");
  if (url.pathname.endsWith("/question-bank") && id && /^[a-z0-9_.:-]{1,150}$/i.test(id)) return id;
}

export function exactMistakeKey(m: Pick<Mistake, "href" | "paperUrl" | "question">) {
  const item = exactBankItem(m.href);
  if (item) return "bank:" + item;
  const archive = paperQuestionTarget(m);
  if (archive) return archive.key;
  if (m.paperUrl && m.question) return "paper:" + m.paperUrl.split("#")[0] + "#" + m.question.toLowerCase().replace(/\s+/g, "");
}

export function buildSavedRevision(bookmarks: readonly string[], scores: Readonly<Record<string, Score>>, mistakes: readonly Mistake[], now: number) {
  const grouped = new Map<string, Row>();
  function bankRow(id: string) {
    const key = "bank:" + id;
    const existing = grouped.get(key);
    if (existing) return existing;
    const course = courseForId(id);
    // The portion after the route is a stable paper/question reference, not reconstituted question text.
    const ref = course && (id.startsWith("aqa-8461-") ? id.slice(9) : id.slice(course.path.length));
    const row: Row = {
      key, title: ref ? "Question reference: " + ref : "Bookmarked question", subject: course?.label ?? "",
      href: course ? course.path + "/question-bank?item=" + encodeURIComponent(id) : undefined,
      mistakes: [], notes: [], state: "saved", score: scores[id],
    };
    grouped.set(key, row);
    return row;
  }
  for (const id of bookmarks) bankRow(id).bookmark = id;
  for (const [id, score] of Object.entries(scores)) {
    if (score.awarded < score.max && courseForId(id)) {
      const row = bankRow(id);
      row.state = "retry";
      row.suggestedByScore = true;
    }
  }
  for (const mistake of mistakes) {
    const item = exactBankItem(mistake.href);
    const key = exactMistakeKey(mistake) ?? "note:" + mistake.id;
    const row: Row = item ? bankRow(item) : grouped.get(key) ?? { key, title: mistake.title, subject: mistake.subject, href: mistake.href, mistakes: [], notes: [], state: "saved" };
    if (!row.mistakes.length || mistake.createdAt > row.mistakes[0].createdAt) {
      row.title = mistake.title;
      row.subject = mistake.subject;
      row.href = mistake.href ?? row.href;
      row.mistakes.unshift(mistake);
    } else row.mistakes.push(mistake);
    if (mistake.notes && !row.notes.includes(mistake.notes)) row.notes.push(mistake.notes);
    grouped.set(key, row);
  }
  for (const row of grouped.values()) {
    const latest = row.mistakes[0];
    if (latest) row.state = masteredReview(latest.guidedReview) ? "mastered" : latest.reviewedAt != null && latest.reviewOutcome !== "not-yet" && latest.dueAt > now ? "retried" : "retry";
  }
  return [...grouped.values()].sort((a,b) => (b.mistakes[0]?.createdAt ?? b.score?.at ?? 0) - (a.mistakes[0]?.createdAt ?? a.score?.at ?? 0));
}
