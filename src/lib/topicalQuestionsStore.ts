import "server-only";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import {
  parseTopicalTopics,
  type TopicalQuestions,
} from "@/lib/topicalQuestions";

// The authored topical questions for a subject/board (empty until staff add).
export async function getDisplayTopicalQuestions(
  level: string,
  subjectSlug: string,
  boardCode: string,
): Promise<TopicalQuestions> {
  if (!isDatabaseConfigured) return { topics: [] };
  try {
    const row = await prisma.topicalQuestionSet.findUnique({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
    });
    return { topics: parseTopicalTopics(row?.topics) };
  } catch {
    return { topics: [] };
  }
}
