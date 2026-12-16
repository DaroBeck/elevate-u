-- Optional. Apply on the preview database only; do not run against production.
CREATE TABLE IF NOT EXISTS "ContentOverviewHistory" (
  id bigserial PRIMARY KEY,
  level text NOT NULL,
  "subjectSlug" text NOT NULL,
  "boardCode" text NOT NULL,
  "beforeBlocks" jsonb NOT NULL,
  "afterBlocks" jsonb NOT NULL,
  operation text NOT NULL CHECK (operation IN ('publish', 'restore')),
  "restoredRevision" bigint REFERENCES "ContentOverviewHistory"(id),
  "changedBy" text NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "ContentOverviewHistory_course_idx"
  ON "ContentOverviewHistory" (level, "subjectSlug", "boardCode", id DESC);
