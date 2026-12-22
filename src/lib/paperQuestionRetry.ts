import { pdfViewport } from "./pdfViewport";
import { studyLink, type Mistake } from "./studyWorkspace";

type PaperIdentity = Pick<Mistake, "href" | "question">;
const publicPath = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+\/past-papers$/;
const safeId = /^[a-zA-Z0-9-]{1,80}$/;
export const retryAnswerLimit = 5000;

export function paperQuestionRef(value: string) {
  const text = value.normalize("NFKC").trim().toLowerCase().replace(/^q(?:uestion)?\.?\s*(?=\d)/u, "");
  if (!text || text.length > 40 || /[\u0000-\u001f\u007f]/u.test(text)) return;
  const form = /^0*(\d+)([a-z](?![a-z])|[a-z]?(?:\s*\([a-z\d]+\))*)$/u.exec(text);
  return form ? form[1] + form[2].replace(/[()\s]/gu, "") : text.replace(/\s+/gu, " ");
}

export function paperQuestionTarget(mistake: PaperIdentity) {
  const href = studyLink(mistake.href);
  const question = paperQuestionRef(mistake.question);
  if (!href || !mistake.href || !question) return;
  const url = new URL(href, "https://elevateu.invalid");
  if (!publicPath.test(url.pathname)) return;
  const keys = new URL(mistake.href, "https://elevateu.invalid").searchParams.getAll("retryPaper");
  if (keys.length !== 1 || !keys[0] || keys[0].length > 1300 || /[\u0000-\u001f\u007f]/u.test(keys[0])) return;
  const paperKey = keys[0];
  return {
    key: "archive-paper:" + JSON.stringify([url.pathname, paperKey, question]),
    course: url.pathname.slice(0, -"/past-papers".length),
    source: url.pathname + "?" + new URLSearchParams({focusPaper: paperKey}),
  };
}

export function mistakeReviewHref(id: unknown) {
  return typeof id === "string" && safeId.test(id) ? "/hub?view=mistakes&review=" + id : undefined;
}

export function parseMistakeReviewHref(href: unknown) {
  return typeof href === "string" && /^\/hub\?view=mistakes&review=[a-zA-Z0-9-]{1,80}$/u.test(href) ? href : undefined;
}

export function retryPageHref(href: string, page?: number) {
  return page && /\.pdf(?:$|[?#])/i.test(href) ? pdfViewport(href, page) : href;
}

type RetryDraft = { answer: string; completed: boolean; onPaper: boolean; rated?: true };
const emptyDraft: RetryDraft = {answer: "", completed: false, onPaper: false};
const maxAttempts = 25;
type RetryStorage = Pick<Storage, "getItem" | "setItem">;
function retryStorageKey(owner: string) { return "elevateu:paper-question-retries:v1:" + owner; }
function loadDrafts(owner: string, storage: RetryStorage) {
  const rows = new Map<string, RetryDraft>();
  try {
    const raw = storage.getItem(retryStorageKey(owner));
    if (!raw || raw.length > 1_000_000) return rows;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return rows;
    for (const row of parsed.slice(0, maxAttempts)) {
      if (!Array.isArray(row) || typeof row[0] !== "string" || !safeId.test(row[0]) || typeof row[1]?.answer !== "string" ||
          row[1].answer.length > retryAnswerLimit || typeof row[1]?.completed !== "boolean" || typeof row[1].onPaper !== "boolean") continue;
      const {answer, completed, onPaper, rated} = row[1];
      const done = completed && (answer.trim().length > 0 || onPaper);
      rows.set(row[0], {answer, completed: done, onPaper, ...(done && rated === true && {rated: true as const})});
    }
  } catch { /* No saved draft is available. */ }
  return rows;
}
export function readRetryDraft(owner: string, id: string, storage: RetryStorage) {
  return loadDrafts(owner, storage).get(id) ?? emptyDraft;
}
export function writeRetryDraft(owner: string, id: string, draft: RetryDraft, storage: RetryStorage) {
  if (!owner || !safeId.test(id) || draft.answer.length > retryAnswerLimit ||
      (draft.completed && !draft.answer.trim() && !draft.onPaper)) return false;
  try {
    const rows = loadDrafts(owner, storage);
    rows.delete(id);
    if (draft.answer || draft.completed || draft.onPaper) rows.set(id, draft);
    storage.setItem(retryStorageKey(owner), JSON.stringify([...rows].reverse().slice(0, maxAttempts).reverse()));
    return true;
  } catch { return false; }
}
