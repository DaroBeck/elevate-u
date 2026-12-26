-- Optional isolated Revision Arcade test database. No production activation.
BEGIN;
CREATE TABLE IF NOT EXISTS "RevisionDuel" (
  "id" uuid PRIMARY KEY,
  "ownerId" text NOT NULL,
  "coursePath" text NOT NULL CHECK (length("coursePath") BETWEEN 5 AND 210),
  "mode" text NOT NULL CHECK ("mode" IN ('duel','cooperative')),
  "difficulty" text NOT NULL CHECK ("difficulty" IN ('mixed','warmup','stretch')),
  "questions" jsonb NOT NULL CHECK (jsonb_typeof("questions")='array' AND jsonb_array_length("questions") BETWEEN 3 AND 5),
  "inviteHash" text NOT NULL UNIQUE,
  "canopyRoomId" uuid,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "expiresAt" timestamptz NOT NULL,
  "closed" boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS "RevisionDuel_owner_idx" ON "RevisionDuel" ("ownerId","expiresAt");
CREATE TABLE IF NOT EXISTS "RevisionDuelPlayer" (
  "duelId" uuid NOT NULL REFERENCES "RevisionDuel"("id") ON DELETE CASCADE,
  "userId" text NOT NULL,
  "seat" integer NOT NULL CHECK ("seat" IN (1,2)),
  "answers" jsonb CHECK ("answers" IS NULL OR jsonb_typeof("answers")='array'),
  "submittedAt" timestamptz,
  CHECK (("answers" IS NULL) = ("submittedAt" IS NULL)),
  PRIMARY KEY ("duelId","userId"),
  UNIQUE ("duelId","seat")
);
CREATE INDEX IF NOT EXISTS "RevisionDuelPlayer_user_idx" ON "RevisionDuelPlayer"("userId");
COMMIT;
