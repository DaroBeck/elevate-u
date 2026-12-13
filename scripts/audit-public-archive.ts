import { allSubjectsForLevel, examBoardsFor, levelLabels, slugify, type Level } from "../src/lib/subjects";
import { getSpecificationDocs } from "../src/lib/specifications";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { archiveSittingKey, compareArchiveSittings, isExamSitting } from "../src/lib/paperPractice";
import type { PastPaper } from "../src/lib/pastPapers";

const out = [];
const exam = (p: PastPaper) => isExamSitting(archiveSittingKey(p));
for (const level of Object.keys(levelLabels) as Level[]) {
  for (const subject of allSubjectsForLevel(level)) {
    const slug = slugify(subject);
    if (slug === "other-subjects") continue;
    for (const board of examBoardsFor(level, subject)) {
      const archive = getExactPastPapers(level, slug, board.code);
      const spec = getSpecificationDocs(level, slug, board.code);
      const relatedSpec = level === "as-level" ? getSpecificationDocs("a-level", slug, board.code) : [];
      const papers = archive?.papers ?? [];
      const standard = papers.filter(p => !p.modified && p.questionPaper && !p.assessmentType);
      const sit = (p: PastPaper) => archiveSittingKey(p);
      const uniqueSittings = (p: PastPaper[]) => [...new Set(p.map(sit))].sort((a,b) => compareArchiveSittings(a,b,"oldest"));
      const assetGap = (p: PastPaper) => ({ session:sit(p), code:p.code, title:p.title, questionPaper:p.questionPaper, missing: [!p.markScheme ? "mark scheme" : "", !p.examinerReport && exam(p) ? "examiner report" : ""].filter(Boolean) });
      out.push({
        level, route: [level,slug,board.code].join("/"), subject, board:board.name, spec, relatedSpec,
        source:archive?.source?.url, legacySource:archive?.legacySource?.url, note:archive?.archiveNote,
        collections:archive?.collections ?? [],
        papers:papers.length, standard:standard.length,
        current:uniqueSittings(standard.filter(p=>!p.legacy&&exam(p))),
        legacy:uniqueSittings(standard.filter(p=>p.legacy&&exam(p))),
        samples:standard.filter(p=>!exam(p)).length,
        modified:papers.filter(p=>p.modified).length,
        limitedFormat:papers.filter(p=>p.assessmentType).length,
        supportingOnly:papers.filter(p=>!p.questionPaper).length,
        assets:standard.map(assetGap).filter(p=>p.missing.length),
        components:standard.filter(exam).map(p=>({session:sit(p), code:p.code, group:p.group, variant:p.variant, legacy:p.legacy??false})),
      });
    }
  }
}
console.log(JSON.stringify(out));
