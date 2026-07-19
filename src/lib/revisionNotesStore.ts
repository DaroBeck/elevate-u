import "server-only";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { parseRevisionTopics, type RevisionNotes } from "@/lib/revisionNotes";

// The authored revision notes for a subject/board (empty until staff add them).
export async function getDisplayRevisionNotes(
  level: string,
  subjectSlug: string,
  boardCode: string,
): Promise<RevisionNotes> {
  if (!isDatabaseConfigured) return { topics: [] };
  try {
    const row = await prisma.revisionNoteSet.findUnique({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
    });
    return {
      examCode: row?.examCode ?? undefined,
      topics: parseRevisionTopics(row?.topics),
    };
  } catch {
    return { topics: [] };
  }
}
