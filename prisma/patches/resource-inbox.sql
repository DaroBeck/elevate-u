-- ElevateU uses an existing Prisma schema with no tracked migration baseline.
-- Apply once per environment, using that environment's own database.
BEGIN;
CREATE TABLE IF NOT EXISTS "ResourceReportTriage" (
  "reportId" TEXT NOT NULL PRIMARY KEY REFERENCES "Suggestion"("id") ON DELETE CASCADE,
  "status" TEXT NOT NULL DEFAULT 'open' CHECK ("status" IN ('open','in-review','resolved','dismissed')),
  "note" TEXT NOT NULL DEFAULT '',
  "updatedBy" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE IF NOT EXISTS "PaperLinkOverride" (
  "level" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "board" TEXT NOT NULL,
  "paperHash" TEXT NOT NULL,
  "field" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "originalUrl" TEXT,
  "reportId" TEXT NOT NULL,
  "updatedBy" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("level", "subject", "board", "paperHash", "field")
);
COMMIT;
