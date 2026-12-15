-- Apply on a preview database first. Existing link overrides remain valid.
CREATE TABLE IF NOT EXISTS "ResourceLinkHistory" (
  "id" bigserial PRIMARY KEY,
  "level" text NOT NULL,
  "subject" text NOT NULL,
  "board" text NOT NULL,
  "paperHash" text NOT NULL,
  "field" text NOT NULL,
  "beforeUrl" text,
  "afterUrl" text,
  "operation" text NOT NULL CHECK ("operation" IN ('publish','restore','undo')),
  "reportId" text NOT NULL,
  "changedBy" text NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "ResourceLinkHistory_target_id_idx"
  ON "ResourceLinkHistory" ("level","subject","board","paperHash","field","id" DESC);
