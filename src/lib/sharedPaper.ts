import { pastPaperKey, type PastPaper } from "./pastPapers";

export const sharedPaperParam = "focusPaper";
const exactArchive = /^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\/past-papers\/?$/;

export function sharedPaperUrl(page: URL, paper: PastPaper): string | undefined {
  if (!exactArchive.test(page.pathname)) return;
  // Start from the canonical pathname. Do not copy filters, attempts, scores,
  // tracking IDs or fragments from the student's current page.
  const clean = new URL(page.pathname, page.origin);
  clean.searchParams.set(sharedPaperParam, pastPaperKey(paper));
  return clean.href;
}

export function findSharedPaper(papers: readonly PastPaper[], key: string | null) {
  if (!key || key.length > 1300) return;
  const matches = papers.filter(paper => pastPaperKey(paper) === key);
  return matches.length === 1 ? matches[0] : undefined;
}
