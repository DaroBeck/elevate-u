import { Level, PrismaClient } from "@prisma/client";
import { examBoardsByLevel, type Level as LevelKey } from "../src/lib/subjects";
import { slugify } from "../src/lib/subjects";

const prisma = new PrismaClient();

// Scottish levels have no database enum value yet (the schema is unchanged),
// so they are left out of the seed.
const levelKeyToEnum: Partial<Record<LevelKey, Level>> = {
  gcse: Level.GCSE,
  igcse: Level.IGCSE,
  "o-level": Level.O_LEVEL,
  "as-level": Level.AS_LEVEL,
  "a-level": Level.A_LEVEL,
  ib: Level.IB,
  ap: Level.AP,
  "level-2": Level.LEVEL_2,
  "level-3": Level.LEVEL_3,
};

// A small curated subset of subjects seeded across every level, so the
// catalog has real cross-level data to browse without seeding all ~50
// GCSE-only subjects at every level.
const coreSubjects = [
  "Biology",
  "Chemistry",
  "Physics",
  "Mathematics",
  "English Language",
  "Computer Science",
];

async function main() {
  const examBoardCodes = new Map<string, string>();
  for (const boards of Object.values(examBoardsByLevel)) {
    for (const board of boards) {
      examBoardCodes.set(board.code, board.name);
    }
  }

  const examBoardsByCode = new Map<string, { id: string }>();
  for (const [code, name] of examBoardCodes) {
    const board = await prisma.examBoard.upsert({
      where: { code },
      update: { name },
      create: { code, name },
    });
    examBoardsByCode.set(code, board);
  }

  const subjectsByName = new Map<string, { id: string }>();
  for (const name of coreSubjects) {
    const subject = await prisma.subject.upsert({
      where: { slug: slugify(name) },
      update: { name },
      create: { slug: slugify(name), name },
    });
    subjectsByName.set(name, subject);
  }

  for (const [levelKey, boards] of Object.entries(examBoardsByLevel) as [
    LevelKey,
    { code: string }[],
  ][]) {
    const level = levelKeyToEnum[levelKey];
    if (!level) continue;
    for (const subjectName of coreSubjects) {
      const subject = subjectsByName.get(subjectName)!;
      for (const board of boards) {
        const examBoard = examBoardsByCode.get(board.code)!;
        await prisma.subjectOffering.upsert({
          where: {
            level_subjectId_examBoardId: {
              level,
              subjectId: subject.id,
              examBoardId: examBoard.id,
            },
          },
          update: {},
          create: {
            level,
            subjectId: subject.id,
            examBoardId: examBoard.id,
          },
        });
      }
    }
  }

  // Flesh out one offering (GCSE Biology, AQA) with topics, content and a
  // sample course so the schema can be exercised end to end.
  const biology = subjectsByName.get("Biology")!;
  const aqa = examBoardsByCode.get("aqa")!;
  const gcseBiologyAqa = await prisma.subjectOffering.findUniqueOrThrow({
    where: {
      level_subjectId_examBoardId: {
        level: Level.GCSE,
        subjectId: biology.id,
        examBoardId: aqa.id,
      },
    },
  });

  const cellBiology = await prisma.topic.upsert({
    where: { id: "seed-topic-cell-biology" },
    update: {},
    create: {
      id: "seed-topic-cell-biology",
      name: "Cell Biology",
      order: 1,
      subjectOfferingId: gcseBiologyAqa.id,
    },
  });

  await prisma.content.upsert({
    where: { id: "seed-content-cell-structure-notes" },
    update: {},
    create: {
      id: "seed-content-cell-structure-notes",
      title: "Cell Structure — Revision Notes",
      type: "NOTES",
      isPremium: false,
      topicId: cellBiology.id,
    },
  });

  await prisma.content.upsert({
    where: { id: "seed-content-cell-biology-past-paper" },
    update: {},
    create: {
      id: "seed-content-cell-biology-past-paper",
      title: "2023 Paper 1 — Cell Biology Questions",
      type: "PAST_PAPER",
      isPremium: true,
      topicId: cellBiology.id,
    },
  });

  const course = await prisma.course.upsert({
    where: { id: "seed-course-gcse-biology-foundations" },
    update: {},
    create: {
      id: "seed-course-gcse-biology-foundations",
      title: "GCSE Biology Foundations",
      description:
        "A short course covering the core ideas in cell biology before diving into past papers.",
      isPremium: false,
      subjectOfferingId: gcseBiologyAqa.id,
    },
  });

  await prisma.lesson.upsert({
    where: { id: "seed-lesson-what-is-a-cell" },
    update: {},
    create: {
      id: "seed-lesson-what-is-a-cell",
      title: "What is a cell?",
      order: 1,
      courseId: course.id,
    },
  });

  console.log(
    `Seeded ${examBoardsByCode.size} exam boards, ${subjectsByName.size} subjects, and sample GCSE Biology (AQA) content.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
