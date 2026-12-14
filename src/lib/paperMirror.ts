import mirrorBase from "./paperArchives/mirror/base.json";
import mirroredFiles from "./paperArchives/mirror/files.json";
import type { PaperResource, PastPaper, SubjectPastPapers } from "./pastPapers";

// ElevateU keeps its own copy of each exam-board PDF in Cloudflare R2, so
// papers stay available (and can be shown inside the exam desk) even when a
// board moves or removes a file. `scripts/mirror-papers.ts` downloads each
// official file, uploads it and records official URL -> bucket key here. A
// URL without a hosted copy is left as the official link.
export type PaperMirror = { base: string; files: Record<string, string> };

const hosted: PaperMirror = { base: (mirrorBase as { base: string }).base, files: mirroredFiles as Record<string, string> };

function mirroredUrl(mirror: PaperMirror, url: string | undefined): string | undefined {
  const base = mirror.base.replace(/\/+$/, "");
  const key = url && base ? mirror.files[url] : undefined;
  if (!key) return url;
  // Keep a page jump (#page=12) that the official link carries.
  const hash = !key.includes("#") && url!.includes("#") ? url!.slice(url!.indexOf("#")) : "";
  // Hand-uploaded files keep their original names, which can contain spaces.
  return `${base}/${encodeURI(key)}${hash}`;
}

function mirrorPaper(paper: PastPaper, mirror: PaperMirror): PastPaper {
  const questionPaper = mirroredUrl(mirror, paper.questionPaper);
  const hostedQuestion = Boolean(questionPaper && questionPaper !== paper.questionPaper);
  return {
    ...paper,
    questionPaper,
    markScheme: mirroredUrl(mirror, paper.markScheme),
    examinerReport: mirroredUrl(mirror, paper.examinerReport),
    ...(paper.extras ? { extras: paper.extras.map((item) => resource(item, mirror)) } : {}),
    // Boards that refuse to be framed forced an outbound link; our copy can be shown inline.
    ...(hostedQuestion ? { questionPaperOutboundOnly: undefined } : {}),
  };
}

export const hostedCopyNote =
  "Question papers, mark schemes and reports are reproduced from the exam board's official releases and remain © the awarding body.";

const resource = (item: PaperResource, mirror: PaperMirror): PaperResource => ({ ...item, url: mirroredUrl(mirror, item.url)! });

export function withMirroredFiles(archive: SubjectPastPapers | null, mirror: PaperMirror = hosted): SubjectPastPapers | null {
  if (!archive || !mirror.base) return archive;
  const papers = archive.papers.map((paper) => mirrorPaper(paper, mirror));
  const collections = archive.collections?.map((item) => resource(item, mirror));
  const changed = papers.some((paper, i) => paper.questionPaper !== archive.papers[i].questionPaper
    || paper.markScheme !== archive.papers[i].markScheme || paper.examinerReport !== archive.papers[i].examinerReport)
    || collections?.some((item, i) => item.url !== archive.collections![i].url);
  if (!changed) return archive;
  return { ...archive, papers, ...(collections ? { collections } : {}), hostedCopyNote };
}
