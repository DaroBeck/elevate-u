BEGIN;
CREATE TABLE IF NOT EXISTS "CanopyAccountProgress" (
  "userId" text NOT NULL,
  "kind" text NOT NULL CHECK ("kind" IN ('subject','mistake','completion')),
  "itemKey" text NOT NULL,
  "revision" integer NOT NULL DEFAULT 1 CHECK ("revision">0),
  "value" jsonb,
  PRIMARY KEY ("userId","kind","itemKey")
);
COMMIT;
