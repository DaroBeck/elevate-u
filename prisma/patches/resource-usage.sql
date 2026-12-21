-- Optional first-party counts for Admin View's repair ranking: no IP, account,
-- query string, referrer, or student answers are stored.
CREATE TABLE IF NOT EXISTS "ResourceUsageDaily" (
  "path" varchar(200) NOT NULL,
  "day" date NOT NULL,
  "views" bigint NOT NULL DEFAULT 0 CHECK ("views" >= 0),
  PRIMARY KEY ("path", "day")
);
CREATE INDEX IF NOT EXISTS "ResourceUsageDaily_day_idx" ON "ResourceUsageDaily" ("day");
-- Prune old aggregate data during routine maintenance:
-- DELETE FROM "ResourceUsageDaily" WHERE "day" < CURRENT_DATE - 45;
