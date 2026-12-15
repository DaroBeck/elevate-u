-- Preview only. The main site's database is never touched by this patch.
BEGIN;
CREATE TABLE IF NOT EXISTS "CanopySubject" (
  "userId" text NOT NULL,
  "key" text NOT NULL,
  "label" text NOT NULL CHECK (char_length("label") BETWEEN 1 AND 60),
  PRIMARY KEY ("userId", "key")
);
CREATE TABLE IF NOT EXISTS "CanopyStudyLog" (
  "id" uuid PRIMARY KEY,
  "roomId" uuid NOT NULL,
  "userId" text NOT NULL,
  "subject" text NOT NULL CHECK (char_length("subject") BETWEEN 1 AND 100),
  "activity" text NOT NULL CHECK ("activity" IN ('questions','papers','flashcards','notes','homework','reading','lesson','coursework','practice','other')),
  "detail" text NOT NULL DEFAULT '' CHECK (char_length("detail") <= 160),
  "shared" boolean NOT NULL DEFAULT false,
  "source" text NOT NULL CHECK ("source" IN ('timer','manual')),
  "startedAt" timestamptz NOT NULL DEFAULT now(),
  "runningAt" timestamptz,
  "completedAt" timestamptz,
  "seconds" integer NOT NULL DEFAULT 0 CHECK ("seconds" BETWEEN 0 AND 43200),
  FOREIGN KEY ("roomId", "userId") REFERENCES "CanopyMember"("roomId","userId") ON DELETE CASCADE,
  CHECK ("completedAt" IS NULL OR "runningAt" IS NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS "CanopyStudyLog_oneActive" ON "CanopyStudyLog" ("userId") WHERE "completedAt" IS NULL;
CREATE INDEX IF NOT EXISTS "CanopyStudyLog_roomHistory" ON "CanopyStudyLog" ("roomId", "completedAt" DESC);
CREATE TABLE IF NOT EXISTS "CanopyKudos" (
  "logId" uuid NOT NULL REFERENCES "CanopyStudyLog"("id") ON DELETE CASCADE,
  "userId" text NOT NULL,
  PRIMARY KEY ("logId","userId")
);
CREATE TABLE IF NOT EXISTS "CanopyStudyGoal" (
  "roomId" uuid PRIMARY KEY REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "subject" text NOT NULL DEFAULT '' CHECK (char_length("subject") <= 100),
  "sessions" integer NOT NULL CHECK ("sessions" BETWEEN 1 AND 100)
);
CREATE TABLE IF NOT EXISTS "CanopyPublicGroup" (
  "roomId" uuid PRIMARY KEY REFERENCES "CanopyRoom"("id") ON DELETE CASCADE
);
COMMIT;
