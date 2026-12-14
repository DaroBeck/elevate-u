-- Only the report backing table on the isolated preview database.
-- Production uses its existing Prisma baseline and the separate inbox patch.
BEGIN;
CREATE TABLE IF NOT EXISTS "Suggestion" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT,
  "email" TEXT,
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
COMMIT;
