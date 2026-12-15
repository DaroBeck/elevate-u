-- Preview test database only. Apply after canopy-preview.sql.
BEGIN;
CREATE TABLE IF NOT EXISTS "CanopyRoomPlan" (
  "roomId" uuid PRIMARY KEY REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "agenda" text NOT NULL CHECK (length("agenda") <= 160)
);
CREATE TABLE IF NOT EXISTS "CanopyRoomTask" (
  "id" uuid PRIMARY KEY,
  "roomId" uuid NOT NULL REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "authorId" text NOT NULL,
  "title" text NOT NULL CHECK (length("title") BETWEEN 2 AND 120),
  "done" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "CanopyRoomTask_roomId_idx" ON "CanopyRoomTask" ("roomId");
CREATE TABLE IF NOT EXISTS "CanopyRoomBlock" (
  "roomId" uuid NOT NULL REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "userId" text NOT NULL,
  PRIMARY KEY ("roomId", "userId")
);
CREATE TABLE IF NOT EXISTS "CanopyRoomReport" (
  "roomId" uuid NOT NULL REFERENCES "CanopyRoom"("id") ON DELETE CASCADE,
  "userId" text NOT NULL,
  "reason" text NOT NULL CHECK ("reason" IN ('personal-details','harassment','unsafe-content','other')),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("roomId", "userId")
);
COMMIT;
