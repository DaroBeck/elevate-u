import "server-only";
import { parseCourseTopics, type Course } from "@/lib/course";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

// The authored course for a subject/board (empty until staff add it).
export async function getDisplayCourse(
  level: string,
  subjectSlug: string,
  boardCode: string,
): Promise<Course> {
  if (!isDatabaseConfigured) return { topics: [] };
  try {
    const row = await prisma.courseSet.findUnique({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
    });
    return { topics: parseCourseTopics(row?.topics) };
  } catch {
    return { topics: [] };
  }
}
