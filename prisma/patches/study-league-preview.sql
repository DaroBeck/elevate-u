-- Optional, additive schema for the private opt-in Study League. Never enables it.
-- Only apply to an explicitly authorised database; no local quest XP is uploaded.
BEGIN;
CREATE TABLE IF NOT EXISTS "StudyLeagueProfile" (
  "userId" text PRIMARY KEY,
  "alias" text NOT NULL UNIQUE CHECK (length("alias") BETWEEN 8 AND 24),
  "joinedAt" timestamptz NOT NULL DEFAULT now()
);
COMMIT;
