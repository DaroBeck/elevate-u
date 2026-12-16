import { archiveSittingKey, isExamSitting } from "./paperPractice";
import { pastPaperKey, type PastPaper } from "./pastPapers";
import { exactReportTarget, reportedFileLabel } from "./resourceInboxPriority";
import { paperDocuments, parseReport } from "./resourceInbox";
import { resourceLink } from "./staffCoverage";

export type ReleasedComponent = { route: string; session: string; code: string; source: string };
export type BrokenCheck = { url: string; status: 404 | 410 };
type Report = { id: string; message: string; status?: string };
type GapCourse = { key: string; name: string; rank: number; papers: readonly PastPaper[]; source?: string };
export type ResourceGap = {
  key: string;
  route: string;
  name: string;
  rank: number;
  kind: "unlisted" | "missing" | "broken" | "reported";
  label: string;
  session: string;
  code?: string;
  source?: string;
  url?: string;
  httpStatus?: BrokenCheck["status"];
  reports: { id: string; status: string }[];
};

// The boards' public assessment listings explicitly include these components.
// A past exam date or a grade-boundary entry, on its own, is not evidence of release.
const ocrAssessment = "https://www.ocr.org.uk/qualifications/as-a-level-gce/";
const releaseGroups = [
  ["/a-level/biology/ocr-a", "biology-a-h020-h420-from-2015", ["H420/01", "H420/02", "H420/03"]],
  ["/a-level/mathematics/ocr-b", "mathematics-b-mei-h630-h640-from-2017", ["H640/01", "H640/02", "H640/03"]],
  ["/a-level/further-mathematics/ocr-b", "further-mathematics-b-mei-h635-h645-from-2017", ["Y420", "Y421", "Y422", "Y431", "Y432", "Y433", "Y434", "Y435", "Y436"]],
] as const;
export const verifiedStaffReleases: readonly ReleasedComponent[] = releaseGroups.flatMap(([route, boardPath, codes]) =>
  [2024, 2025].flatMap(year => codes.map(code => ({
    route, session: `June ${year}`, code, source: ocrAssessment + boardPath + "/assessment/",
  }))),
);

function componentCode(value: string) {
  return value.toUpperCase().replace(/\s+/g, "").replace(/^(?:H645[/-])?(Y\d{3})(?:[/-]01)?$/, "$1");
}
function liveSitting(paper: PastPaper) {
  return !paper.legacy && !paper.modified && !paper.assessmentType &&
    !/\b(?:answer book(?:let)?|insert|erratum|correction|formulae? booklet)\b/i.test(paper.title) &&
    isExamSitting(archiveSittingKey(paper));
}

export function collectResourceGaps(
  courses: readonly GapCourse[],
  releases: readonly ReleasedComponent[],
  brokenChecks: readonly BrokenCheck[],
  reports: readonly Report[],
  hash: (key: string) => string,
  year: number,
) {
  const result: ResourceGap[] = [];
  const broken = new Map(brokenChecks.map(row => [row.url, row.status]));
  const related = new Map<string, ResourceGap["reports"]>();
  for (const row of reports) {
    if (!/^[a-zA-Z0-9_-]{1,70}$/.test(row.id)) continue;
    const target = exactReportTarget(parseReport(row.message));
    if (!target) continue;
    const matches = related.get(target) ?? [];
    matches.push({ id: row.id, status: row.status ?? "open" });
    related.set(target, matches);
  }

  for (const course of courses) {
    const { key: route, name, rank, source } = course;
    const current = course.papers.filter(liveSitting);
    const declarations = releases.filter(item => item.route === route);
    const byComponent = new Map<string, PastPaper[]>();
    const exactPapers = new Map<string, PastPaper>();
    for (const paper of current) {
      const paperKey = pastPaperKey(paper);
      const previous = exactPapers.get(paperKey);
      exactPapers.set(paperKey, previous ? {
        ...previous,
        questionPaper: resourceLink(previous.questionPaper) ? previous.questionPaper : paper.questionPaper,
        markScheme: resourceLink(previous.markScheme) ? previous.markScheme : paper.markScheme,
      } : paper);
      if (paper.code) {
        const key = archiveSittingKey(paper) + "|" + componentCode(paper.code);
        const matches = byComponent.get(key) ?? [];
        matches.push(paper);
        byComponent.set(key, matches);
      }
    }
    const declared = new Map(declarations.map(row => [row.session + "|" + componentCode(row.code), row]));
    for (const [key, release] of declared) {
      if (byComponent.has(key)) continue;
      const wholeSittingMissing = !current.some(p => archiveSittingKey(p) === release.session && resourceLink(p.questionPaper));
      result.push({
        key: route + "|" + key, route, name, rank, kind: "unlisted", label: wholeSittingMissing ? "Released sitting not listed" : "Released component not listed",
        session: release.session, code: release.code, source: release.source, reports: [],
      });
    }

    for (const [paperKey, paper] of exactPapers) {
      if (paper.year < year - 2 || paper.year > year) continue;
      const session = archiveSittingKey(paper);
      const known = paper.code ? declared.get(session + "|" + componentCode(paper.code)) : undefined;
      // Where duplicate variants carry the same labels, only report a gap if
      // the exact identity is missing the file and no duplicate supplied it.
      for (const doc of paperDocuments(paper)) {
        const key = route + "|" + hash(paperKey) + "|" + doc.field;
        const trace = related.get(key) ?? [];
        const unresolved = trace.some(x => x.status === "open" || x.status === "in-review");
        const hasLink = resourceLink(doc.url);
        const httpStatus = doc.url ? broken.get(doc.url) : undefined;
        const required = doc.field === "questionPaper" ?
          Boolean(known || resourceLink(paper.markScheme)) :
          doc.field === "markScheme" && Boolean(known || resourceLink(paper.questionPaper));
        const kind = hasLink && httpStatus ? "broken" : !hasLink && required ? "missing" : unresolved ? "reported" : undefined;
        if (!kind) continue;
        result.push({
          key, route, name, rank, kind, label: doc.label || reportedFileLabel(doc.field),
          session, code: paper.code, source: known?.source ?? source, url: hasLink ? doc.url : undefined,
          httpStatus, reports: trace.slice(0, 5),
        });
      }
    }
  }

  const priorities = { broken: 0, missing: 1, unlisted: 2, reported: 3 };
  return result.sort((a, b) => a.rank - b.rank || priorities[a.kind] - priorities[b.kind] ||
    b.session.localeCompare(a.session, undefined, { numeric: true }) || (a.code ?? "").localeCompare(b.code ?? ""));
}
