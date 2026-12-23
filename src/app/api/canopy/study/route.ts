import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { canopyIdPattern } from "@/lib/canopy";
import { canopyEnabled } from "@/lib/canopyConfig";
import { activityKind, cleanStudyText, runningSeconds, type GroupStudy, type StudyGoal, type StudyLog, type StudyWeekRow } from "@/lib/canopyStudy";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

type LogRow = Omit<StudyLog,"startedAt"|"runningAt"|"completedAt"> & { startedAt:Date; runningAt:Date|null; completedAt:Date|null };
const serialize = ({startedAt,runningAt,completedAt, ...fields}:LogRow):StudyLog => ({
  ...fields, startedAt:startedAt.toISOString(), runningAt:runningAt?.toISOString()??null, completedAt:completedAt?.toISOString()??null,
});
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const error=(error:string,status=400)=>reply({error},status);
const isId=(x:unknown):x is string=>typeof x==="string" && canopyIdPattern.test(x);
const enabled=()=>canopyEnabled() && isDatabaseConfigured && isClerkConfigured;
const identity=async()=>(await auth()).userId;
const missing=()=>error("That study group is no longer available.",404);
const noSession=()=>error("Sign in again to use this study group.",401);
async function reflectionReady(db:Pick<Prisma.TransactionClient,"$queryRaw">) {
  const [row]=await db.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"CanopyStudyReflection"') IS NOT NULL AS ready`;
  return row?.ready===true;
}
const failure=()=>error("Couldn’t update study activity right now. Try again.",503);

export async function GET(req:Request) {
  if(!enabled()) return error("Study groups are not available here.",503);
  const userId=await identity();
  if(!userId) return noSession();
  const params=new URL(req.url).searchParams;
  const id=params.get("room");
  const offset=Number(params.get("weeksAgo") ?? 0);
  if(!Number.isInteger(offset)||offset<0||offset>52) return error("Choose a week in the past year.");
  if(!isId(id)) return missing();
  try {
    const access=await prisma.$queryRaw<{host:boolean}[]>`
      SELECT r."ownerId"=m."userId" AS "host" FROM "CanopyMember" m JOIN "CanopyRoom" r ON r."id"=m."roomId"
      WHERE m."roomId"=${id}::uuid AND m."userId"=${userId} AND r."expiresAt">now()`;
    if(!access.length) return missing();
    const [subjects,mine,openRows,feed,totals,personal,weekRows,goals]=await Promise.all([
      prisma.$queryRaw<{label:string}[]>`SELECT "label" FROM "CanopySubject" WHERE "userId"=${userId} ORDER BY lower("label")`,
      prisma.$queryRaw<LogRow[]>`
        SELECT "id","subject","activity","detail","shared","source","seconds","startedAt","runningAt","completedAt"
        FROM "CanopyStudyLog" WHERE "roomId"=${id}::uuid AND "userId"=${userId} AND "completedAt" IS NOT NULL
        ORDER BY "completedAt" DESC LIMIT 40`,
      prisma.$queryRaw<(LogRow & {groupId:string;groupName:string})[]>`
        SELECT l."id",l."subject",l."activity",l."detail",l."shared",l."source",l."seconds",l."startedAt",l."runningAt",l."completedAt",r."id" as "groupId",r."name" as "groupName"
        FROM "CanopyStudyLog" l JOIN "CanopyRoom" r ON r."id"=l."roomId"
        WHERE l."userId"=${userId} AND l."completedAt" IS NULL`,
      prisma.$queryRaw<(Omit<LogRow,"detail"|"shared"|"outcome"> & {seat:number;you:boolean;kudos:number;cheered:boolean})[]>`
        SELECT l."id",l."subject",l."activity",l."source",l."seconds",l."startedAt",l."runningAt",l."completedAt",
          m."seat",m."userId"=${userId} AS "you",
          (SELECT count(*)::integer FROM "CanopyKudos" k WHERE k."logId"=l."id") AS "kudos",
          EXISTS(SELECT 1 FROM "CanopyKudos" k WHERE k."logId"=l."id" AND k."userId"=${userId}) AS "cheered"
        FROM "CanopyStudyLog" l JOIN "CanopyMember" m ON m."roomId"=l."roomId" AND m."userId"=l."userId"
        WHERE l."roomId"=${id}::uuid AND l."shared" AND l."completedAt" IS NOT NULL
        ORDER BY l."completedAt" DESC LIMIT 30`,
      prisma.$queryRaw<GroupStudy["totals"]>`
        SELECT m."seat",m."userId"=${userId} AS "you",
          coalesce(sum(l."seconds") FILTER (WHERE l."completedAt">=date_trunc('day',now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London'),0)::integer AS "today",
          coalesce(sum(l."seconds") FILTER (WHERE l."completedAt">=date_trunc('week',now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London'),0)::integer AS "week",
          coalesce(bool_or(l."completedAt" IS NULL AND l."runningAt">now()-interval '12 hours'),false) AS "active",
          count(l."id") FILTER (WHERE g."roomId" IS NOT NULL AND l."completedAt" IS NOT NULL
            AND (g."subject"='' OR lower(l."subject")=lower(g."subject")))::integer AS "goalCount"
        FROM "CanopyMember" m LEFT JOIN "CanopyStudyLog" l ON l."userId"=m."userId" AND l."roomId"=m."roomId" AND l."shared"
          AND (l."completedAt" IS NULL OR l."completedAt">=date_trunc('week',now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London')
        LEFT JOIN "CanopyStudyGoal" g ON g."roomId"=m."roomId"
        WHERE m."roomId"=${id}::uuid GROUP BY m."seat",m."userId" ORDER BY m."seat"`,
      prisma.$queryRaw<{today:number;week:number}[]>`
        SELECT coalesce(sum("seconds") FILTER (WHERE "completedAt">=date_trunc('day',now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London'),0)::integer AS "today",
          coalesce(sum("seconds"),0)::integer AS "week" FROM "CanopyStudyLog"
        WHERE "userId"=${userId} AND "roomId"=${id}::uuid
          AND "completedAt">=date_trunc('week',now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London'`,
      prisma.$queryRaw<{startsOn:string;day:string|null;subject:string|null;seconds:number|null}[]>`
        WITH bounds AS (
          SELECT date_trunc('week',now() AT TIME ZONE 'Europe/London')-make_interval(weeks=>${offset}::integer) AS monday
        ), breakdown AS (
          SELECT to_char(l."completedAt" AT TIME ZONE 'Europe/London','YYYY-MM-DD') AS day,
            min(l."subject") AS subject, sum(l."seconds")::integer AS seconds
          FROM "CanopyStudyLog" l CROSS JOIN bounds b
          WHERE l."userId"=${userId} AND l."roomId"=${id}::uuid
            AND l."completedAt">=b.monday AT TIME ZONE 'Europe/London'
            AND l."completedAt"<(b.monday+interval '7 days') AT TIME ZONE 'Europe/London'
          GROUP BY 1,lower(l."subject")
        )
        SELECT to_char(b.monday,'YYYY-MM-DD') AS "startsOn", w.day, w.subject, w.seconds
        FROM bounds b LEFT JOIN breakdown w ON true ORDER BY w.day,w.subject`,
      prisma.$queryRaw<StudyGoal[]>`SELECT "subject","sessions" FROM "CanopyStudyGoal" WHERE "roomId"=${id}::uuid`,
    ]);
    const reflectionAvailable=await reflectionReady(prisma);
    const reflections=reflectionAvailable?await prisma.$queryRaw<{id:string;outcome:string}[]>`
      SELECT l."id",r."outcome" FROM "CanopyStudyLog" l JOIN "CanopyStudyReflection" r ON r."logId"=l."id"
      WHERE l."roomId"=${id}::uuid AND l."userId"=${userId} AND l."completedAt" IS NOT NULL
      ORDER BY l."completedAt" DESC LIMIT 40`:[];
    const outcomeById=new Map(reflections.map(row=>[row.id,row.outcome]));
    const [open]=openRows;
    const result:GroupStudy={
      reflectionAvailable,custom:subjects.map(x=>x.label),mine:mine.map(log=>({...serialize(log),outcome:outcomeById.get(log.id)})),
      open:open?serialize({id:open.id,subject:open.subject,activity:open.activity,detail:open.detail,shared:open.shared,source:open.source,seconds:open.seconds,startedAt:open.startedAt,runningAt:open.runningAt,completedAt:open.completedAt}):null,
      openGroup:open?{id:open.groupId,name:open.groupName}:null,
      feed:feed.map(({startedAt,runningAt,completedAt,...fields})=>({...fields,startedAt:startedAt.toISOString(),runningAt:runningAt?.toISOString()??null,completedAt:completedAt?.toISOString()??null})),
      studyWeek:{startsOn:weekRows[0].startsOn,offset,rows:weekRows.flatMap<StudyWeekRow>(({day,subject,seconds})=>
        day&&subject&&seconds!==null?[{day,subject,seconds}]:[])},
      goal:goals[0]??null,canManageGoal:access[0].host,
      totals, today:personal[0].today, week:personal[0].week, serverTime:Date.now(),
    };
    return reply(result);
  } catch { return failure(); }
}

export async function POST(req:Request) {
  if(!enabled()) return error("Study groups are not available here.",503);
  const origin=req.headers.get("origin");
  if(!origin || origin!==new URL(req.url).origin ||
      !req.headers.get("content-type")?.startsWith("application/json")) return error("Use the Canopy study group page.",403);
  const userId=await identity();
  if(!userId) return noSession();
  let data:Record<string,unknown>;
  try {
    const raw=await req.text();
    if(raw.length>3500) return error("Study activity is too long.");
    const value:unknown=JSON.parse(raw);
    if(!value||typeof value!=="object"||Array.isArray(value)) return error("Invalid study activity.");
    data=value as Record<string,unknown>;
  } catch { return error("Invalid study activity."); }
  const {action,room,id}=data;
  if(!isId(room)) return missing();
  try {
    return await prisma.$transaction(async tx=>{
      const lock=`canopy-study:${userId}`;
      await tx.$queryRaw`SELECT true AS locked FROM pg_advisory_xact_lock(hashtextextended(${lock},0))`;
      const [member]=await tx.$queryRaw<{host:boolean}[]>`
        SELECT r."ownerId"=m."userId" AS "host" FROM "CanopyMember" m JOIN "CanopyRoom" r ON r."id"=m."roomId"
        WHERE m."roomId"=${room}::uuid AND m."userId"=${userId} AND r."expiresAt">now()`;
      if(!member) return missing();
      if(action==="goal" || action==="unpin-goal") {
        if(!member.host) return error("Only the host can change the weekly goal.",403);
        if(action==="unpin-goal") {
          await tx.$executeRaw`DELETE FROM "CanopyStudyGoal" WHERE "roomId"=${room}::uuid`;
        } else {
          const subject=data.subject==="" ? "" : cleanStudyText(data.subject,100);
          const sessions=data.sessions;
          if(subject===null || typeof sessions!=="number" || !Number.isInteger(sessions) || sessions<1 || sessions>100)
            return error("Set a goal of 1 to 100 sessions.");
          await tx.$executeRaw`INSERT INTO "CanopyStudyGoal" ("roomId","subject","sessions")
            VALUES (${room}::uuid,${subject},${sessions})
            ON CONFLICT ("roomId") DO UPDATE SET "subject"=excluded."subject","sessions"=excluded."sessions"`;
        }
        return reply({saved:true});
      }
      if(action==="subject") {
        const value=cleanStudyText(data.subject,60);
        if(!value) return error("Enter a subject name of up to 60 characters.");
        await tx.$executeRaw`INSERT INTO "CanopySubject" ("userId","key","label")
          VALUES (${userId},${value.toLowerCase()},${value})
          ON CONFLICT ("userId","key") DO NOTHING`;
        return reply({saved:true});
      }
      if(action==="start" || action==="manual") {
        const subject=cleanStudyText(data.subject,100), activity=data.activity;
        const detail=data.detail===""||data.detail===undefined?"":cleanStudyText(data.detail,160);
        const shared=data.shared===true;
        if(!subject || !activityKind(activity) || detail===null || (activity==="other" && !detail)) return error("Choose a subject and study activity.");
        const minutes=typeof data.minutes==="number"?data.minutes:0;
        if(action==="manual"&&(!Number.isInteger(minutes)||minutes<1||minutes>720)) return error("Enter between 1 minute and 12 hours.");
        if(action==="start") {
          const [existing]=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "CanopyStudyLog" WHERE "userId"=${userId} AND "completedAt" IS NULL LIMIT 1`;
          if(existing) return error("Finish or discard your current stopwatch before starting another.",409);
        }
        const seconds=action==="manual"?minutes*60:0;
        const source=action==="manual"?"manual":"timer";
        await tx.$executeRaw`
          INSERT INTO "CanopyStudyLog" ("id","roomId","userId","subject","activity","detail","shared","source","startedAt","runningAt","completedAt","seconds")
          VALUES (${randomUUID()}::uuid,${room}::uuid,${userId},${subject},${activity},${detail},${shared},${source},
            now()-make_interval(secs=>${seconds}::double precision),CASE WHEN ${source}='timer' THEN now() ELSE NULL END,
            CASE WHEN ${source}='manual' THEN now() ELSE NULL END,${seconds})`;
        await tx.$executeRaw`UPDATE "CanopyRoom" SET "expiresAt"=now()+interval '365 days' WHERE "id"=${room}::uuid AND "expiresAt"<now()+interval '90 days'`;
        return reply({saved:true},201);
      }
      if(!isId(id)) return error("That activity is no longer available.",404);
      if(action==="cheer") {
        const [entry]=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "CanopyStudyLog" WHERE "id"=${id}::uuid AND "roomId"=${room}::uuid AND "shared" AND "completedAt" IS NOT NULL AND "userId"<>${userId} FOR UPDATE`;
        if(!entry) return error("That activity is no longer available.",404);
        if(data.cheered===true) await tx.$executeRaw`INSERT INTO "CanopyKudos" ("logId","userId") VALUES (${id}::uuid,${userId}) ON CONFLICT DO NOTHING`;
        else await tx.$executeRaw`DELETE FROM "CanopyKudos" WHERE "logId"=${id}::uuid AND "userId"=${userId}`;
        return reply({saved:true});
      }
      const [log]=await tx.$queryRaw<LogRow[]>`
        SELECT "id","subject","activity","detail","shared","source","seconds","startedAt","runningAt","completedAt"
        FROM "CanopyStudyLog" WHERE "id"=${id}::uuid AND "roomId"=${room}::uuid AND "userId"=${userId} FOR UPDATE`;
      if(!log) return error("That activity is no longer available.",404);
      if(action==="reflection"&&log.completedAt) {
        if(!await reflectionReady(tx))return error("Private reflection storage isn’t connected to this preview.",503);
        const outcome=data.outcome===""?"":cleanStudyText(data.outcome,160);
        if(outcome===null)return error("Use up to 160 characters.");
        await tx.$executeRaw`INSERT INTO "CanopyStudyReflection" ("logId","outcome") VALUES (${id}::uuid,${outcome})
          ON CONFLICT ("logId") DO UPDATE SET "outcome"=excluded."outcome"`;
      } else if(action==="adjust") {
        const seconds=data.seconds;
        if(typeof seconds!=="number" || !Number.isInteger(seconds) || seconds<1 || seconds>43200)
          return error("Enter a duration greater than zero and no more than 12 hours.");
        await tx.$executeRaw`UPDATE "CanopyStudyLog" SET "seconds"=${seconds}::integer,"source"='manual',
          "runningAt"=NULL,"completedAt"=coalesce("completedAt",now()) WHERE "id"=${id}::uuid`;
      } else if(action==="delete") {
        await tx.$executeRaw`DELETE FROM "CanopyStudyLog" WHERE "id"=${id}::uuid`;
      } else if(action==="privacy" && log.completedAt && typeof data.shared==="boolean") {
        await tx.$executeRaw`UPDATE "CanopyStudyLog" SET "shared"=${data.shared} WHERE "id"=${id}::uuid`;
        if(!data.shared) await tx.$executeRaw`DELETE FROM "CanopyKudos" WHERE "logId"=${id}::uuid`;
      } else if(!log.completedAt && (action==="finish"||(action==="pause"&&log.runningAt))) {
        const elapsed=runningSeconds(serialize(log),Date.now());
        if(action==="finish" && elapsed===0) return error("Let the stopwatch run for at least one second, or discard it.",409);
        await tx.$executeRaw`UPDATE "CanopyStudyLog" SET "seconds"=${elapsed},"runningAt"=NULL,
          "completedAt"=CASE WHEN ${action}='finish' THEN now() ELSE NULL END WHERE "id"=${id}::uuid`;
      } else if(action==="resume" && !log.completedAt && !log.runningAt && log.seconds<43200) {
        await tx.$executeRaw`UPDATE "CanopyStudyLog" SET "runningAt"=now() WHERE "id"=${id}::uuid`;
      } else return error("That activity has already changed. Refresh the group and try again.",409);
      return reply({saved:true});
    });
  } catch { return failure(); }
}
