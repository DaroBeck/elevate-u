import "server-only";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export type GradeBoundaryDoc = { id: string; url: string; createdAt: Date };

// The grade boundary files uploaded for a subject/board (most recent first).
// Returns [] when no database is configured or none have been added yet.
export async function getGradeBoundaryDocs(
  level: string,
  subjectSlug: string,
  boardCode: string,
): Promise<GradeBoundaryDoc[]> {
  if (!isDatabaseConfigured) return [];
  try {
    const rows = await prisma.gradeBoundaryDoc.findMany({
      where: { level, subjectSlug, boardCode },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => ({ id: r.id, url: r.url, createdAt: r.createdAt }));
  } catch {
    return [];
  }
}
