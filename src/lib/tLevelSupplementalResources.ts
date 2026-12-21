import engineering from "./paperArchives/addons/t-level-engineering-dec22.json";
import pearson from "./paperArchives/addons/t-level-pearson-support-dec22.json";
import { allQualificationAdditions } from "./qualificationAdditions";
import { slugify } from "./subjects";
import type { PaperResource, PastPaper } from "./pastPapers";

const engineeringSlugs = [
  "t-level-maintenance-installation-and-repair-for-engineering-and-manufacturing",
  "t-level-engineering-manufacturing-processing-and-control",
] as const;
const paperLinks = (archive: { papers: readonly Pick<PastPaper, "session" | "title" | "questionPaper" | "markScheme" | "extras">[] }) => archive.papers.flatMap(paper => {
  const label = paper.session + " · " + paper.title;
  return [
    ...(paper.questionPaper ? [{ label: label + " question paper", url: paper.questionPaper }] : []),
    ...(paper.markScheme ? [{ label: label + " mark scheme", url: paper.markScheme }] : []),
    ...(paper.extras ?? []).map(doc => ({ ...doc, label: label + " · " + doc.label })),
  ];
});
const resources: { slug: string; docs: readonly PaperResource[] }[] = [
  ...Object.entries(pearson).map(([slug, docs]) => ({ slug: "t-level-" + slug, docs })),
  ...engineeringSlugs.map(slug => {
    const archive = engineering[`level-3/${slug}/city-and-guilds`];
    return { slug, docs: [...archive.collections, ...paperLinks(archive)] };
  }),
];

// These official links don't expand the curated navigation or imply
// ElevateU offers full course materials for each technical qualification.
export const tLevelSupplementalResources = resources.flatMap(({ slug, docs }) => {
  const course = allQualificationAdditions.find(item => item.level === "level-3" && slugify(item.subject) === slug);
  return course ? [{
    slug, title: course.subject.replace(/^T Level:\s*/, ""), board: course.board.name, code: course.syllabusCode,
    source: course.source,
    docs: [...new Map([...docs, ...course.docs].map(doc => [doc.url, doc])).values()],
  }] : [];
});
