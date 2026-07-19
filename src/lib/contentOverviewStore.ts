import "server-only";
import { parseBlocks, type Block } from "@/lib/contentOverview";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

// The authored Content Overview blocks for a subject/board (empty if none
// exists yet or no database is configured).
export async function getContentOverviewBlocks(
  level: string,
  subjectSlug: string,
  boardCode: string,
): Promise<Block[]> {
  if (!isDatabaseConfigured) return [];
  try {
    const row = await prisma.contentOverview.findUnique({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
    });
    return parseBlocks(row?.blocks);
  } catch {
    return [];
  }
}
