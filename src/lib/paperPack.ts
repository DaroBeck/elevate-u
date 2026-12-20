import { legacyFsmqPdfOrigin, legacyFsmqPdfPath } from "./legacyFsmqPdf";
import mirrorBase from "./paperArchives/mirror/base.json";
import { archiveSittingKey, isExamSitting, isSpoilerDocument } from "./paperPractice";
import { pastPaperKey, type PastPaper } from "./pastPapers";
import { paperDocuments, publicReplacement } from "./resourceInbox";

export type PackScope = "paper" | "sitting" | "year" | "archive";
export type PackMode = "full" | "questions";
export type PackFile = { name: string; label: string; url: string; hosted: boolean };
const safeCourse = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){2}$/;
export function paperPackRequest(params: URLSearchParams) {
  const course = params.get("course") ?? "", scope = params.get("scope"), value = params.get("value") ?? "";
  if (course.length > 300 || !safeCourse.test(course)) return;
  if (scope !== "paper" && scope !== "sitting" && scope !== "year" && scope !== "archive") return;
  if (scope !== "archive" && (!value || value.length > 950)) return;
  if (scope === "year" && !/^\d{4}$/.test(value)) return;
  const mode = params.get("mode") ?? "full";
  if (mode !== "full" && mode !== "questions") return;
  return { course, scope: scope as PackScope, value, mode: mode as PackMode, list: params.get("type") === "list" };
}

export function packPapers(papers: readonly PastPaper[], scope: PackScope, value: string) {
  return papers.filter(paper => scope === "archive" ||
    (scope === "paper" && pastPaperKey(paper) === value) ||
    (scope === "sitting" && archiveSittingKey(paper) === value) ||
    (scope === "year" && String(paper.year) === value && isExamSitting(archiveSittingKey(paper))));
}

export function safePackName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 75) || "resource";
}

export function downloadableHostedPdf(value: string): string | undefined {
  try {
    const url = new URL(value), bucket = new URL(mirrorBase.base);
    if (url.origin === legacyFsmqPdfOrigin && !url.username && !url.password && !url.search && !url.hash
        && legacyFsmqPdfPath(url.pathname)) return url.href;
    if (url.origin !== bucket.origin || url.username || url.password || url.search || !/^\/papers\/(?:[a-z0-9._%-]+\/)*[a-z0-9._%-]+\.pdf$/i.test(url.pathname)) return;
    const key = decodeURIComponent(url.pathname);
    if (key.includes("\\") || key.split("/").some(segment => segment === ".." || segment === ".")) return;
    url.hash = "";
    return url.href;
  } catch { /* Unknown source or malformed catalogue link. */ }
}

function packDocumentUrl(value: unknown) {
  const local = legacyFsmqPdfPath(value);
  return local ? legacyFsmqPdfOrigin + local : publicReplacement(value);
}

// Questions-only excludes auxiliary files and ambiguous containers rather
// than assuming a label or a page fragment can hide answers inside a PDF.
function solutionIdentity(value: string) {
  const url = new URL(value);
  return url.origin + url.pathname;
}

function solutionLike(value: string) {
  try {
    const words = decodeURIComponent(value).replace(/([a-z])([A-Z])/g,"$1 $2").replace(/[_/.-]+/g," ");
    return isSpoilerDocument(words) || /\b(?:qp\s+(?:and\s+)?ms|(?:ms|er)\s*(?:[0-9t]|pdf)\b|with\s+(?:answers|solutions)|combined\s+booklet|(?:paper|question)\s+(?:and|with)\s+(?:mark|scoring))\b/i.test(words);
  } catch { return true; }
}

export function paperPackFiles(papers: readonly PastPaper[], mode: PackMode = "full", catalogue: readonly PastPaper[] = papers): PackFile[] {
  const excluded = new Set<string>();
  if (mode === "questions") for (const paper of catalogue) for (const doc of paperDocuments(paper)) {
    const url = packDocumentUrl(doc.url);
    if (url && (doc.field === "markScheme" || doc.field === "examinerReport" || solutionLike(doc.label) || solutionLike(url)))
      excluded.add(solutionIdentity(url));
  }
  const seen = new Set<string>(), used = new Set<string>();
  const files: PackFile[] = [];
  for (const paper of papers) for (const doc of paperDocuments(paper)) {
    const url = packDocumentUrl(doc.url);
    if (!url) continue;
    if (mode === "questions" && (
      doc.field !== "questionPaper" || excluded.has(solutionIdentity(url)) ||
      !/\.pdf$/i.test(new URL(url).pathname) || solutionLike(url) ||
      solutionLike(paper.questionPaperLabel ?? "") || solutionLike(paper.title) || paper.assessmentType === "coursework"
    )) continue;
    const hosted = downloadableHostedPdf(url);
    if (seen.has(hosted ?? url)) continue;
    seen.add(hosted ?? url);
    const folder = safePackName(archiveSittingKey(paper)) + "/" +
      safePackName([paper.title, paper.code, paper.variant, paper.modificationLabel].filter(Boolean).join("-"));
    let name = folder + "/" + safePackName(doc.label) + ".pdf";
    let i = 2;
    while(used.has(name)) name = folder + "/" + safePackName(doc.label) + "-" + (i++) + ".pdf";
    used.add(name);
    files.push({ name, label: [paper.session, paper.title, doc.label].join(" · "), url: hosted ?? url, hosted: Boolean(hosted) });
  }
  return files;
}

export function paperPackHref(course: string, scope: PackScope, value = "", fileList = false, mode: PackMode = "full") {
  const query = new URLSearchParams({course, scope});
  if (value) query.set("value",value);
  if (mode === "questions") query.set("mode","questions");
  if (fileList) query.set("type","list");
  return "/api/papers/bundle?" + query;
}
