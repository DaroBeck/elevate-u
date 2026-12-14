import { readFile } from "node:fs/promises";

// No automatic migrations on production, other previews, or local builds.
if (process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "dot/subject-resource-availability" &&
    process.env.CANOPY_PREPARE_TEST_DB === "1") {
  if (!process.env.DATABASE_URL) throw new Error("Canopy test connection is missing.");
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const patches = await Promise.all(["canopy-preview.sql", "canopy-study-preview.sql", "canopy-account-progress-preview.sql", "resource-inbox-preview-baseline.sql", "resource-inbox.sql"].map(name =>
      readFile(new URL("../../prisma/patches/" + name, import.meta.url), "utf8")));
    const statements = patches.join("\n").split(";").map(sql => sql.replace(/^--[^\n]*\n/gm, "").trim())
      .filter(sql => sql && sql !== "BEGIN" && sql !== "COMMIT");
    const allowedTables = ['CanopyRoom','CanopyMember','CanopySubject','CanopyStudyLog','CanopyKudos','CanopyStudyGoal',
      'CanopyAccountProgress','CanopyPublicGroup','Suggestion','ResourceReportTriage','PaperLinkOverride'];
    const allowedIndexes = ['CanopyMember_userId','CanopyStudyLog_oneActive','CanopyStudyLog_roomHistory'];
    if (statements.length !== 14 || statements.some(sql => {
      const match = /^CREATE (TABLE|(?:UNIQUE )?INDEX) IF NOT EXISTS "([a-zA-Z0-9_]+)"/.exec(sql);
      return !match || !(match[1] === "TABLE" ? allowedTables : allowedIndexes).includes(match[2]);
    })) {
      throw new Error("Unexpected Canopy schema patch.");
    }
    await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT true AS locked FROM pg_advisory_xact_lock(391001548)`;
      const tables = await tx.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname=current_schema()`;
      if (tables.some(row => !allowedTables.includes(row.tablename)) ||
          (tables.length && !tables.some(row => row.tablename === "CanopyRoom"))) {
        throw new Error("Refusing to initialise a database that is not the isolated Canopy preview.");
      }
      // All SQL was read from the fixed, verified migration in the repository.
      for (const sql of statements) await tx.$executeRawUnsafe(sql);
    });
    console.log("Canopy preview schema verified.");
  } catch {
    console.error("Could not initialise the isolated Canopy test schema.");
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
