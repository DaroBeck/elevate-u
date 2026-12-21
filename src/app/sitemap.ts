import type { MetadataRoute } from "next";
import { archivedQualifications, qualificationArchivePath } from "@/lib/qualificationArchive";
import { archiveDirectoryEntries, archiveResourcePath } from "@/lib/withdrawnQualificationResources";
import { getCourseOverview } from "@/lib/courseOverview";
import { getPastPapers } from "@/lib/paperCatalog";
import { hasIndexedQuestions } from "@/lib/questionBankIndexed";
import { getQuestionBankPilot } from "@/lib/questionBankPilot";
import { getRolloutQuestionRefs } from "@/lib/questionBankRollout";
import { isPreviewDeployment, publicSiteOrigin } from "@/lib/siteDiscovery";
import { allSubjectsForLevel, examBoardsFor, levelLabels, slugify, type Level } from "@/lib/subjects";

import { updatesPublic } from "@/lib/updatesLaunch";

export default function sitemap(): MetadataRoute.Sitemap {
  if (isPreviewDeployment()) return [];
  const paths = new Set(["/", "/t-levels", "/btecs", "/library", "/about", "/contact", "/faq", "/support", "/memberships", qualificationArchivePath, ...archivedQualifications.map(item => item.href)]);
  if (updatesPublic()) paths.add("/updates");
  for (const category of archiveDirectoryEntries()) {
    for (const record of category.records) {
      if (record.hasMaterials) paths.add(archiveResourcePath(category.id, record.subject));
    }
  }
  for (const level of Object.keys(levelLabels) as Level[]) {
    for (const name of allSubjectsForLevel(level)) {
      const subject = slugify(name);
      for (const { code: board } of examBoardsFor(level, name)) {
        const route = `/${level}/${subject}/${board}`;
        const archive = getPastPapers(level, subject, board);
        // A landing link or list of locked sittings is not a paper archive.
        const papers = archive?.papers.some(p => Boolean(p.questionPaper || p.markScheme || p.examinerReport)) ?? false;
        const hasBank = (qual: string) => hasIndexedQuestions(qual, subject, board) ||
          getQuestionBankPilot(qual, subject, board).length > 0 ||
          getRolloutQuestionRefs(qual, subject, board).length > 0;
        const bank = hasBank(level) || (level === "a-level" &&
          examBoardsFor("as-level", name).some(b => b.code === board) && hasBank("as-level"));
        // Include guides before the first sitting only if they describe actual
        // assessment and content, not just a holding page.
        const overview = getCourseOverview(level, subject, board)?.some(v =>
          v.assessments.length && (v.topics?.length || v.options?.length));
        if (!papers && !bank && !overview) continue;

        paths.add(`/${level}`);
        paths.add(route);
        if (papers) paths.add(`${route}/past-papers`);
        if (bank) paths.add(`${route}/question-bank`);
      }
    }
  }
  return [...paths].sort().map(path => ({ url: new URL(path, publicSiteOrigin).href }));
}
