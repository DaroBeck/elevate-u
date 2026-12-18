-- Run after applying the base, study, collaboration and private-board preview patches on a disposable database.
BEGIN;
DO $$
DECLARE
  private_room constant uuid := '40000000-0000-4000-8000-000000000001';
  public_room constant uuid := '40000000-0000-4000-8000-000000000002';
  monday constant timestamptz := date_trunc('week',now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London';
  results jsonb;
  opted boolean;
BEGIN
  INSERT INTO "CanopyRoom" ("id","name","ownerId","inviteHash","expiresAt","durationMs","remainingMs","status")
    VALUES (private_room,'Fixture private','fixture-user-a','fixture-private',now()+interval '1 day',900000,900000,'ready'),
      (public_room,'Fixture public','fixture-user-a','fixture-public',now()+interval '1 day',900000,900000,'ready');
  INSERT INTO "CanopyPublicGroup" VALUES (public_room);
  INSERT INTO "CanopyMember" VALUES (private_room,'fixture-user-a',1),(private_room,'fixture-user-b',2),
    (private_room,'fixture-user-c',3),(private_room,'fixture-user-d',4),(public_room,'fixture-user-a',1);

  -- Old shared logs must not count; private, manual, active and previous-week logs must never count.
  INSERT INTO "CanopyPrivateBoardOptIn" VALUES
    (private_room,'fixture-user-a',now()-interval '2 days'),
    (private_room,'fixture-user-b',now()-interval '2 days'),
    (private_room,'fixture-user-d',now()-interval '9 days'),
    (public_room,'fixture-user-a',now()-interval '2 days');
  INSERT INTO "CanopyStudyLog" ("id","roomId","userId","subject","activity","detail","shared","source","startedAt","runningAt","completedAt","seconds")
    VALUES
    ('40000000-0000-4000-8000-000000000010',private_room,'fixture-user-a','Subject A','homework','Private fixture detail',true,'timer',now()-interval '10 minutes',null,now(),600),
    ('40000000-0000-4000-8000-000000000011',private_room,'fixture-user-b','Subject B','papers','',true,'timer',now()-interval '5 minutes',null,now(),300),
    ('40000000-0000-4000-8000-000000000012',private_room,'fixture-user-a','Subject A','homework','',false,'timer',now()-interval '12 hours',null,now(),43200),
    ('40000000-0000-4000-8000-000000000013',private_room,'fixture-user-a','Subject A','papers','',true,'manual',now()-interval '1 hour',null,now(),3600),
    ('40000000-0000-4000-8000-000000000014',private_room,'fixture-user-b','Subject B','papers','',true,'timer',now()-interval '3 days',null,now(),600),
    ('40000000-0000-4000-8000-000000000015',private_room,'fixture-user-c','Subject C','papers','',true,'timer',now()-interval '15 minutes',null,now(),900),
    ('40000000-0000-4000-8000-000000000016',private_room,'fixture-user-b','Subject B','papers','',true,'timer',now()-interval '1 hour',now()-interval '1 minute',null,50),
    ('40000000-0000-4000-8000-000000000017',private_room,'fixture-user-d','Subject B','papers','',true,'timer',now()-interval '8 days',null,now()-interval '8 days',300);
  INSERT INTO "CanopyStudyLog" ("id","roomId","userId","subject","activity","shared","source","startedAt","completedAt","seconds")
    VALUES ('40000000-0000-4000-8000-000000000019',private_room,'fixture-user-a','Subject A','homework',true,'timer',now()-interval '4 minutes',now()+interval '1 minute',300);

  IF EXISTS(SELECT 1 FROM canopy_private_weekly_board('outsider',private_room)) THEN RAISE EXCEPTION 'nonmember saw the board'; END IF;
  IF EXISTS(SELECT 1 FROM canopy_private_weekly_board('fixture-user-a',public_room)) THEN RAISE EXCEPTION 'public member saw the board'; END IF;

  SELECT "joined","rows" INTO opted,results FROM canopy_private_weekly_board('fixture-user-a',private_room);
  IF opted IS DISTINCT FROM true OR results IS DISTINCT FROM '[{"seat":1,"you":true,"seconds":600},{"seat":2,"you":false,"seconds":300}]'::jsonb
    THEN RAISE EXCEPTION 'incorrect totals or exposed data: %',results; END IF;

  SELECT "joined","rows" INTO opted,results FROM canopy_private_weekly_board('fixture-user-c',private_room);
  IF opted IS DISTINCT FROM false OR results @> '[{"seat":3}]'::jsonb THEN RAISE EXCEPTION 'opt out not respected'; END IF;

  -- A session that starts before Monday but ends on Monday counts whole in the new week.
  INSERT INTO "CanopyStudyLog" ("id","roomId","userId","subject","activity","shared","source","startedAt","completedAt","seconds")
    VALUES ('40000000-0000-4000-8000-000000000020',private_room,'fixture-user-d','Subject D','homework',true,'timer',monday-interval '2 minutes',monday,120);
  SELECT "rows" INTO results FROM canopy_private_weekly_board('fixture-user-d',private_room);
  IF NOT results @> '[{"seat":4,"you":true,"seconds":120}]'::jsonb THEN RAISE EXCEPTION 'Monday completion did not count whole'; END IF;
  DELETE FROM "CanopyStudyLog" WHERE "id"='40000000-0000-4000-8000-000000000020';

  -- A room block normally deletes membership atomically; even a stale membership must not grant access or a rank.
  INSERT INTO "CanopyRoomBlock" VALUES (private_room,'fixture-user-b');
  IF EXISTS(SELECT 1 FROM canopy_private_weekly_board('fixture-user-b',private_room)) THEN RAISE EXCEPTION 'blocked member saw the board'; END IF;
  SELECT "rows" INTO results FROM canopy_private_weekly_board('fixture-user-c',private_room);
  IF results @> '[{"seat":2}]'::jsonb THEN RAISE EXCEPTION 'a blocked member left a row'; END IF;
  DELETE FROM "CanopyRoomBlock" WHERE "roomId"=private_room AND "userId"='fixture-user-b';

  DELETE FROM "CanopyPrivateBoardOptIn" WHERE "roomId"=private_room AND "userId"='fixture-user-b';
  SELECT "rows" INTO results FROM canopy_private_weekly_board('fixture-user-c',private_room);
  IF results @> '[{"seat":2}]'::jsonb THEN RAISE EXCEPTION 'leaving the leaderboard left a row'; END IF;

  UPDATE "CanopyStudyLog" SET "shared"=false WHERE "id"='40000000-0000-4000-8000-000000000010';
  SELECT "rows" INTO results FROM canopy_private_weekly_board('fixture-user-c',private_room);
  IF results IS DISTINCT FROM '[]'::jsonb THEN RAISE EXCEPTION 'making a log private did not remove totals'; END IF;

  DELETE FROM "CanopyMember" WHERE "roomId"=private_room AND "userId"='fixture-user-a';
  IF EXISTS(SELECT 1 FROM "CanopyPrivateBoardOptIn" WHERE "roomId"=private_room AND "userId"='fixture-user-a')
    OR EXISTS(SELECT 1 FROM canopy_private_weekly_board('fixture-user-a',private_room))
    THEN RAISE EXCEPTION 'leaving a group retained consent or access'; END IF;
  UPDATE "CanopyRoom" SET "expiresAt"=now() WHERE "id"=private_room;
  IF EXISTS(SELECT 1 FROM canopy_private_weekly_board('fixture-user-c',private_room)) THEN RAISE EXCEPTION 'expired group exposes the board'; END IF;
END;
$$;
ROLLBACK;
