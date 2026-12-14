-- Apply only to the isolated Canopy test database. No pre-existing tables required.
BEGIN;
CREATE TABLE IF NOT EXISTS "CanopyRoom" (
  "id" uuid PRIMARY KEY,
  "ownerId" text NOT NULL,
  "name" text NOT NULL CHECK (char_length("name") BETWEEN 2 AND 48),
  "inviteHash" text NOT NULL UNIQUE,
  "expiresAt" timestamptz NOT NULL,
  "durationMs" integer NOT NULL CHECK ("durationMs" IN (900000,1500000,2700000)),
  "remainingMs" integer NOT NULL CHECK ("remainingMs" BETWEEN 0 AND "durationMs"),
  "status" text NOT NULL CHECK ("status" IN ('ready','running','paused','finished')),
  "deadline" timestamptz,
  CHECK (("status" = 'running') = ("deadline" IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS "CanopyMember" (
  "roomId" uuid NOT NULL REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "userId" text NOT NULL,
  "seat" integer NOT NULL CHECK ("seat" BETWEEN 1 AND 8),
  PRIMARY KEY ("roomId", "userId"),
  UNIQUE ("roomId", "seat")
);
CREATE INDEX IF NOT EXISTS "CanopyMember_userId" ON "CanopyMember"("userId");
COMMIT;
