-- Apply only to the isolated Canopy preview database after canopy-world-preview.sql.
-- These optional tables are NOT activated by app code or a schema generation.
BEGIN;
CREATE TABLE IF NOT EXISTS "CanopyLeagueOptIn" (
  "roomId" uuid NOT NULL,
  "userId" text NOT NULL,
  "optedAt" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("roomId","userId"),
  FOREIGN KEY ("roomId","userId") REFERENCES "CanopyMember"("roomId","userId") ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "CanopyScheduledStudy_id_roomId_unique" ON "CanopyScheduledStudy" ("id","roomId");
CREATE TABLE IF NOT EXISTS "CanopySessionRSVP" (
  "sessionId" uuid NOT NULL,
  "roomId" uuid NOT NULL,
  "userId" text NOT NULL,
  PRIMARY KEY ("sessionId","userId"),
  FOREIGN KEY ("sessionId","roomId") REFERENCES "CanopyScheduledStudy"("id","roomId") ON DELETE CASCADE,
  FOREIGN KEY ("roomId","userId") REFERENCES "CanopyMember"("roomId","userId") ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "CanopyGardenGoal" (
  "roomId" uuid PRIMARY KEY REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "target" integer NOT NULL CHECK ("target" IN (3,5,8,12,20))
);
COMMIT;
