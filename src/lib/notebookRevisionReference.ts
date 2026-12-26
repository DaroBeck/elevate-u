import { isNotebookId } from "./notebookContext";
import type { NoteVariant } from "./noteVariants";
import { noteUploadMaxPages } from "./revisionNoteAssets";
import { studyFormats, studyTiers } from "./studySubjectDefaults";

const courseShape = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9][a-z0-9-]{0,159}\/[a-z0-9][a-z0-9-]{0,47}$/;
const itemShape = /^[a-zA-Z0-9_-]{1,88}\/[a-zA-Z0-9_-]{1,88}$/;

export function notebookRevisionCoursePath(value: unknown): string | undefined {
  return typeof value === "string" && value === value.trim() && courseShape.test(value) ? value : undefined;
}
export function notebookRevisionItemId(value: unknown): string | undefined {
  return typeof value === "string" && value === value.trim() && itemShape.test(value) ? value : undefined;
}
export function notebookRevisionPage(value: unknown): number | undefined {
  const page = typeof value === "string" && value === value.trim() && /^[1-9]\d?$/.test(value) ? Number(value) : value;
  return typeof page === "number" && Number.isInteger(page) && page >= 1 && page <= noteUploadMaxPages ? page : undefined;
}

type RevisionReference = {
  coursePath: string; variant?: NoteVariant; itemId?: string; page?: number;
};

function choiceParams(reference: RevisionReference) {
  const query = new URLSearchParams();
  const { variant } = reference;
  if (variant?.tier && studyTiers.includes(variant.tier)) query.set("tier", variant.tier);
  if (variant?.format && studyFormats.includes(variant.format)) query.set("format", variant.format);
  const item = notebookRevisionItemId(reference.itemId);
  if (item) {
    query.set("item", item);
    const page = notebookRevisionPage(reference.page);
    if (page) query.set("notePage", String(page));
  }
  return query;
}

/** Link only to the ordinary course reading page, never to an asset or original. */
export function revisionNotesReferenceHref(reference: RevisionReference): string | undefined {
  const canonical = notebookRevisionCoursePath(reference.coursePath);
  if (!canonical) return;
  const query = choiceParams(reference);
  return canonical + "/revision-notes" + (query.size ? "?" + query.toString() : "");
}

/** The caller supplies route metadata only. Authorization always lives on the server. */
export function notebookRevisionHref(reference: RevisionReference & { noteId?: string; sourceLabel?: string }) {
  const query = new URLSearchParams({ view: "notebook" });
  if (isNotebookId(reference.noteId)) query.set("noteId", reference.noteId);
  const canonical = notebookRevisionCoursePath(reference.coursePath);
  if (!canonical) return "/hub?" + query.toString();
  query.set("revisionCourse", canonical);
  for (const [key, value] of choiceParams(reference)) query.set(key, value);
  if (reference.sourceLabel) {
    const title = reference.sourceLabel.trim().replace(/\s+/g, " ").slice(0, 145);
    if (title) {
      query.set("source", revisionNotesReferenceHref(reference)!);
      query.set("label", title);
    }
  }
  return "/hub?" + query.toString();
}
