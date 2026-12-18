-- Isolated Canopy preview database only. Apply after canopy-study-preview.sql and canopy-collaboration-preview.sql.
BEGIN;
CREATE TABLE IF NOT EXISTS "CanopyPrivateBoardOptIn" (
  "roomId" uuid NOT NULL,
  "userId" text NOT NULL,
  "joinedAt" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("roomId", "userId"),
  FOREIGN KEY ("roomId", "userId") REFERENCES "CanopyMember" ("roomId", "userId") ON DELETE CASCADE
);

-- Only a current member of an unexpired, invite-only group may see the board.
-- Outputs opaque seat labels and aggregate completed stopwatch time, never user IDs or log details.
CREATE OR REPLACE FUNCTION canopy_private_weekly_board(viewer text, room uuid)
RETURNS TABLE ("joined" boolean, "rows" jsonb)
LANGUAGE sql STABLE SECURITY INVOKER AS $$
  WITH access AS (
    SELECT m."roomId"
    FROM "CanopyMember" m JOIN "CanopyRoom" r ON r."id"=m."roomId"
    WHERE m."roomId"=room AND m."userId"=viewer AND r."expiresAt">now()
      AND NOT EXISTS (SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id")
      AND NOT EXISTS (SELECT 1 FROM "CanopyRoomBlock" b WHERE b."roomId"=r."id" AND b."userId"=viewer)
  ), ranked AS (
    SELECT m."seat" AS seat, m."userId"=viewer AS you, sum(l."seconds")::integer AS seconds
    FROM access a
    JOIN "CanopyPrivateBoardOptIn" o ON o."roomId"=a."roomId"
    JOIN "CanopyMember" m ON m."roomId"=o."roomId" AND m."userId"=o."userId"
    JOIN "CanopyStudyLog" l ON l."roomId"=o."roomId" AND l."userId"=o."userId"
    WHERE NOT EXISTS (SELECT 1 FROM "CanopyRoomBlock" b WHERE b."roomId"=m."roomId" AND b."userId"=m."userId")
      AND l."shared" AND l."source"='timer' AND l."seconds">0
      AND l."startedAt">=o."joinedAt" AND l."completedAt"<=now()
      AND l."completedAt">=date_trunc('week',now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London'
    GROUP BY m."seat", m."userId"
  )
  SELECT EXISTS (SELECT 1 FROM "CanopyPrivateBoardOptIn" o WHERE o."roomId"=a."roomId" AND o."userId"=viewer),
    coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.seconds DESC,r.seat ASC) FROM ranked r),'[]'::jsonb)
  FROM access a
$$;
COMMIT;
