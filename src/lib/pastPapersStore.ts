import { getPastPapers } from "@/lib/paperCatalog";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import {
  type GradeBoundary,
  type PaperResource,
  type PastPaper,
  type SubjectPastPapers,
} from "@/lib/pastPapers";

// What the public past-papers page shows. Once a database is connected, this
// returns the published papers staff have uploaded; until then it falls back
// to the static seed in paperCatalog.ts. (Server-only — it touches Prisma.)
export async function getDisplayPastPapers(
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
        return { variants: variants.length > 1 ? variants : undefined, papers };
      }
    } catch {
      // fall through to the static seed if the query fails
    }
  }
  return getPastPapers(level, subjectSlug, boardCode) ?? null;
}
