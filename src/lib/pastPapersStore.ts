import { combineALevelArchives, getExactPastPapers, supportsAsArchive, tagPaperQualification } from "@/lib/paperCatalog";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { applyPaperLinkOverrides } from "@/lib/paperLinkOverrides";
import { withMirroredFiles } from "@/lib/paperMirror";
import {
  type GradeBoundary,
  type PaperResource,
  type PastPaper,
  type SubjectPastPapers,
} from "@/lib/pastPapers";

// What the public past-papers page shows. Once a database is connected, this
// returns the published papers staff have uploaded; until then it falls back
// to the static seed in paperCatalog.ts. (Server-only — it touches Prisma.)
async function getDisplayExactPastPapers(
  level: string,
  subjectSlug: string,
  boardCode: string,
): Promise<SubjectPastPapers | null> {
  if (isDatabaseConfigured) {
    try {
      const rows = await prisma.pastPaper.findMany({
        where: { level, subjectSlug, boardCode, isPublished: true },
        orderBy: [{ year: "desc" }, { group: "asc" }],
      });
      if (rows.length > 0) {
        const papers: PastPaper[] = rows.map((row) => ({
          year: row.year,
          session: row.session,
          group: row.group,
          title: row.title,
          code: row.code ?? undefined,
          maxMarks: row.maxMarks ?? undefined,
          questionPaper: row.questionPaper ?? undefined,
          markScheme: row.markScheme ?? undefined,
          examinerReport: row.examinerReport ?? undefined,
          extras: Array.isArray(row.extras)
            ? (row.extras as unknown as PaperResource[])
            : undefined,
          gradeBoundaries: Array.isArray(row.gradeBoundaries)
            ? (row.gradeBoundaries as unknown as GradeBoundary[])
            : undefined,
          variant: row.variant ?? undefined,
          modified: row.modified,
          legacy: row.legacy,
        }));
        const variants = [
          ...new Set(papers.map((p) => p.variant).filter(Boolean)),
        ] as string[];
        return tagPaperQualification({ variants: variants.length > 1 ? variants : undefined, papers }, level) ?? null;
      }
    } catch {
      // fall through to the static seed if the query fails
    }
  }
  return getExactPastPapers(level, subjectSlug, boardCode) ?? null;
}

export async function getDisplayPastPapers(level: string, subjectSlug: string, boardCode: string): Promise<SubjectPastPapers | null> {
  return applyPaperLinkOverrides(await getOriginalDisplayPastPapers(level, subjectSlug, boardCode), level, subjectSlug, boardCode);
}

export async function getOriginalDisplayPastPapers(level: string, subjectSlug: string, boardCode: string) {
  return withMirroredFiles(await getDisplayArchive(level, subjectSlug, boardCode));
}

async function getDisplayArchive(level: string, subjectSlug: string, boardCode: string): Promise<SubjectPastPapers | null> {
  if (level !== "a-level" || !supportsAsArchive(subjectSlug, boardCode)) {
    return getDisplayExactPastPapers(level, subjectSlug, boardCode);
  }
  const [full, as] = await Promise.all([
    getDisplayExactPastPapers("a-level", subjectSlug, boardCode),
    getDisplayExactPastPapers("as-level", subjectSlug, boardCode),
  ]);
  return combineALevelArchives(full ?? undefined, as ?? undefined) ?? null;
}
