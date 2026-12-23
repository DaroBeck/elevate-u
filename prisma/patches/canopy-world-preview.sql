-- Isolated Canopy preview database only. Apply after canopy-study-preview.sql.
-- Additive optional tables; absence leaves existing Canopy intact.
BEGIN;
CREATE TABLE IF NOT EXISTS "CanopyRoomSpace" (
  "roomId" uuid PRIMARY KEY REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "mode" text NOT NULL CHECK ("mode" IN ('quiet','pomodoro','subject')),
  "subject" text NOT NULL DEFAULT '' CHECK (length("subject") <= 60),
  CHECK (("mode" = 'subject' AND length("subject") > 0) OR ("mode" <> 'subject' AND "subject" = ''))
);
CREATE TABLE IF NOT EXISTS "CanopyScheduledStudy" (
  "id" uuid PRIMARY KEY,
  "roomId" uuid NOT NULL REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "title" text NOT NULL CHECK (length("title") BETWEEN 2 AND 80),
  "startsAt" timestamptz NOT NULL,
  "minutes" integer NOT NULL CHECK ("minutes" IN (15,25,45))
);
CREATE INDEX IF NOT EXISTS "CanopyScheduledStudy_room_start_idx" ON "CanopyScheduledStudy" ("roomId","startsAt");
CREATE TABLE IF NOT EXISTS "CanopyStudyReflection" (
  "logId" uuid PRIMARY KEY REFERENCES "CanopyStudyLog"("id") ON DELETE CASCADE,
  "outcome" text NOT NULL CHECK (length("outcome") <= 160)
);
COMMIT;
