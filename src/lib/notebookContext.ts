import { notebookPaperPage } from "./notebookReaderPosition";
import { studyTiers, studyFormats } from "./studySubjectDefaults";
import { studyLink } from "./studyWorkspace";

const noteIdPattern = /^[a-zA-Z0-9_-]{1,128}$/;
export const isNotebookId = (value: unknown): value is string => typeof value === "string" && noteIdPattern.test(value);

export function notebookHref(noteId?: string) {
  return "/hub?view=notebook" + (isNotebookId(noteId) ? "&noteId=" + encodeURIComponent(noteId) : "");
}

export function notebookSource(value: unknown, label: unknown) {
  let href = studyLink(value);
  if (!href || typeof value !== "string") return undefined;
  const cleaned = new URL(href, "https://notebook.invalid");
  const name = cleaned.pathname.endsWith("/learning-checklist") ? "topic" : cleaned.pathname.endsWith("/past-papers") ? "focusPaper" : undefined;
  if (name) {
    const exact = new URL(value, "https://notebook.invalid").searchParams.get(name);
    if (exact && exact.length <= (name === "focusPaper" ? 1300 : 250) && !/[\u0000-\u001f\u007f]/.test(exact)) {
      cleaned.searchParams.set(name, exact);
      if(name==="focusPaper"){
        const page=notebookPaperPage(new URL(value,"https://notebook.invalid").searchParams.get("paperPage"));
        if(page)cleaned.searchParams.set("paperPage",String(page));
      }
      href = cleaned.pathname + cleaned.search;
    }
  }
  if (cleaned.pathname.endsWith("/revision-notes")) {
    const original = new URL(value, "https://notebook.invalid");
    cleaned.search="";
    const tier=original.searchParams.get("tier"),format=original.searchParams.get("format"),item=original.searchParams.get("item"),page=original.searchParams.get("notePage");
    const validTier=studyTiers.find(value=>value.toLowerCase()===tier?.toLowerCase());
    const validFormat=studyFormats.find(value=>value===format);
    if(validTier)cleaned.searchParams.set("tier",validTier);
    if(validFormat)cleaned.searchParams.set("format",validFormat);
    if(item&&/^[\w-]{1,88}\/[\w-]{1,88}$/.test(item)){
      cleaned.searchParams.set("item",item);
      if(page&&/^[1-9]\d?$/.test(page))cleaned.searchParams.set("notePage",page);
    }
    href=cleaned.pathname+cleaned.search;
  }
  const title = typeof label === "string" ? label.trim().slice(0, 160) : "";
  return { href, title: title || "Subject resource" };
}

export function notebookCaptureHref(value: string, label: string) {
  const source = notebookSource(value, label);
  return source ? notebookHref() + "&" + new URLSearchParams({ source: source.href, label: source.title }).toString() : notebookHref();
}
