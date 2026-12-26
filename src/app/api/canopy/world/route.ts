import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import type { Prisma } from "@prisma/client";
import { canopyEnabled } from "@/lib/canopyConfig";
import { canopyIdPattern } from "@/lib/canopy";
import { initialRoomSettings, canopyGardenMinimumSeconds, canopyGardenWeeklyTarget, parseRoomSettings, parseScheduledStudy, summarizeCanopyLeague, validGardenTarget, type CanopyWorld, type RoomSettings, type ScheduledStudy, type SharedGardenDay } from "@/lib/canopyWorld";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { isClerkConfigured } from "@/lib/clerk";

const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const error=(message:string,status:number)=>reply({error:message},status);
const enabled=()=>canopyEnabled()&&isDatabaseConfigured&&isClerkConfigured;
const isId=(x:unknown):x is string=>typeof x==="string"&&canopyIdPattern.test(x);
const missing=()=>error("That study group is no longer available.",404);
const unavailable=()=>error("New room settings and scheduling storage aren’t ready on this preview.",503);

async function access(tx:Prisma.TransactionClient,id:string,userId:string,write:boolean) {
  // The same room lock as changes in the existing Canopy route prevents
  // a concurrent host/publicity/membership change from widening visibility.
  const rows=write ? await tx.$queryRaw<{host:boolean;publicGroup:boolean}[]>`
    SELECT r."ownerId"=${userId} AS host, EXISTS(SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id") AS "publicGroup"
    FROM "CanopyRoom" r JOIN "CanopyMember" m ON m."roomId"=r."id"
    WHERE r."id"=${id}::uuid AND m."userId"=${userId} AND r."expiresAt">now() FOR UPDATE OF r`
    : await tx.$queryRaw<{host:boolean;publicGroup:boolean}[]>`
    SELECT r."ownerId"=${userId} AS host, EXISTS(SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id") AS "publicGroup"
    FROM "CanopyRoom" r JOIN "CanopyMember" m ON m."roomId"=r."id"
    WHERE r."id"=${id}::uuid AND m."userId"=${userId} AND r."expiresAt">now() FOR SHARE OF r,m`;
  return rows[0];
}
async function ready(tx:Prisma.TransactionClient) {
  const [row]=await tx.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"CanopyRoomSpace"') IS NOT NULL AND to_regclass('"CanopyScheduledStudy"') IS NOT NULL AS ready`;
  return row?.ready===true;
}

async function extraReady(tx:Prisma.TransactionClient) {
  const [row]=await tx.$queryRaw<{league:boolean;rsvp:boolean;gardenGoal:boolean}[]>`
    SELECT to_regclass('"CanopyLeagueOptIn"') IS NOT NULL AS league,
      to_regclass('"CanopySessionRSVP"') IS NOT NULL AS rsvp,
      to_regclass('"CanopyGardenGoal"') IS NOT NULL AS "gardenGoal"`;
  return row??{league:false,rsvp:false,gardenGoal:false};
}

export async function GET(req:Request) {
  if(!enabled())return unavailable();
  const userId=(await auth()).userId;
  if(!userId)return error("Sign in again to use your study group.",401);
  const id=new URL(req.url).searchParams.get("room");
  if(!isId(id))return missing();
  try {
    return await prisma.$transaction(async tx=>{
      const member=await access(tx,id,userId,false);
      if(!member)return missing();
      const storage=await ready(tx);
      const extra=await extraReady(tx);
      const settings=storage?(await tx.$queryRaw<RoomSettings[]>`SELECT "mode","subject" FROM "CanopyRoomSpace" WHERE "roomId"=${id}::uuid`)[0]??initialRoomSettings:null;
      // Schedules and gardens are private groups only. No private notes, subject
      // labels, IDs, exact times or individual minutes are returned in the garden.
      const sessions:ScheduledStudy[]|null=storage&&!member.publicGroup?(await tx.$queryRaw<(Omit<ScheduledStudy,"startsAt">&{startsAt:Date})[]>`
        SELECT "id","title","startsAt","minutes" FROM "CanopyScheduledStudy"
        WHERE "roomId"=${id}::uuid AND "startsAt"+make_interval(mins=>"minutes")>now()
        ORDER BY "startsAt","id" LIMIT 12`).map(row=>({...row,startsAt:row.startsAt.toISOString()})):null;
      if(sessions&&extra.rsvp) {
        // Only anonymous counts and this member's own RSVP leave the server.
        const counts=await tx.$queryRaw<{id:string;going:boolean;count:number}[]>`
          SELECT a."sessionId" AS id, bool_or(a."userId"=${userId}) AS going,count(*)::integer AS count
          FROM "CanopySessionRSVP" a JOIN "CanopyMember" m ON m."roomId"=a."roomId" AND m."userId"=a."userId"
          JOIN "CanopyScheduledStudy" s ON s."id"=a."sessionId" AND s."roomId"=a."roomId"
          WHERE a."roomId"=${id}::uuid AND s."startsAt"+make_interval(mins=>s."minutes")>now()
          GROUP BY a."sessionId"`;
        const byId=new Map(counts.map(row=>[row.id,{going:row.going,count:row.count}]));
        for(const session of sessions)session.attendance=byId.get(session.id)??{going:false,count:0};
      }
      const garden=member.publicGroup?null:await tx.$queryRaw<SharedGardenDay[]>`
        SELECT DISTINCT m."seat",m."userId"=${userId} AS "you",
          to_char(l."completedAt" AT TIME ZONE 'Europe/London','YYYY-MM-DD') AS day
        FROM "CanopyStudyLog" l JOIN "CanopyMember" m ON m."roomId"=l."roomId" AND m."userId"=l."userId"
        WHERE l."roomId"=${id}::uuid AND l."shared" AND l."source"='timer' AND l."seconds">=${canopyGardenMinimumSeconds}
          AND l."completedAt" IS NOT NULL`;
      const now=Date.now();
      const gardenTarget=!member.publicGroup&&extra.gardenGoal?
        (await tx.$queryRaw<{target:number}[]>`SELECT "target" FROM "CanopyGardenGoal" WHERE "roomId"=${id}::uuid`)[0]?.target??canopyGardenWeeklyTarget:null;
      let league:CanopyWorld["league"]=null;
      if(!member.publicGroup&&extra.league) {
        const [consent]=await tx.$queryRaw<{mine:boolean;n:number}[]>`
          SELECT coalesce(bool_or(o."userId"=${userId}),false) AS mine, count(*)::integer AS n
          FROM "CanopyLeagueOptIn" o JOIN "CanopyMember" m ON m."roomId"=o."roomId" AND m."userId"=o."userId"
          WHERE o."roomId"=${id}::uuid`;
        // Never trust submitted XP, client timestamps, edited duration or manual logs.
        // League opt-in starts at the server timestamp; withdrawing removes the row.
        const days=await tx.$queryRaw<SharedGardenDay[]>`
          SELECT DISTINCT m."seat",m."userId"=${userId} AS "you",
            to_char(l."completedAt" AT TIME ZONE 'Europe/London','YYYY-MM-DD') AS day
          FROM "CanopyStudyLog" l JOIN "CanopyLeagueOptIn" o ON o."roomId"=l."roomId" AND o."userId"=l."userId"
          JOIN "CanopyMember" m ON m."roomId"=l."roomId" AND m."userId"=l."userId"
          WHERE l."roomId"=${id}::uuid AND l."shared" AND l."source"='timer' AND l."seconds">=${canopyGardenMinimumSeconds}
            AND l."completedAt">o."optedAt" AND l."completedAt"<=now()
            AND l."completedAt">=(LEAST(date_trunc('week',now() AT TIME ZONE 'Europe/London'),
                date_trunc('month',now() AT TIME ZONE 'Europe/London')) AT TIME ZONE 'Europe/London')`;
        league=summarizeCanopyLeague(days,now,consent?.mine===true,consent?.n??0);
      }
      const world:CanopyWorld={settings,sessions,garden,gardenTarget,league,serverTime:now};
      return reply(world);
    });
  } catch {return error("Couldn’t load the room and garden. Try again.",503);}
}

export async function POST(req:Request) {
  if(!enabled())return unavailable();
  if(req.headers.get("origin")!==new URL(req.url).origin || !req.headers.get("content-type")?.startsWith("application/json"))return error("Use Canopy from ElevateU.",403);
  const userId=(await auth()).userId;
  if(!userId)return error("Sign in again to use your study group.",401);
  let input:Record<string,unknown>;
  try {
    const body=await req.text();
    if(body.length>1500)return error("Room update is too long.",413);
    const data:unknown=JSON.parse(body);
    if(!data||typeof data!=="object"||Array.isArray(data))return error("Invalid room update.",400);
    input=data as Record<string,unknown>;
  } catch {return error("Invalid room update.",400);}
  const {room:id,action}=input;
  if(!isId(id))return missing();
  try {
    return await prisma.$transaction(async tx=>{
      const member=await access(tx,id,userId,true);
      if(!member)return missing();
      const extra=await extraReady(tx);
      if(action==="league-opt-in") {
        if(member.publicGroup)return error("XP leagues are private-group only.",403);
        if(!extra.league)return error("Private XP league storage isn’t enabled on this preview.",503);
        if(typeof input.enabled!=="boolean")return error("Choose whether to participate.",400);
        if(input.enabled)await tx.$executeRaw`INSERT INTO "CanopyLeagueOptIn" ("roomId","userId") VALUES (${id}::uuid,${userId}) ON CONFLICT DO NOTHING`;
        else await tx.$executeRaw`DELETE FROM "CanopyLeagueOptIn" WHERE "roomId"=${id}::uuid AND "userId"=${userId}`;
        return reply({saved:true});
      }
      if(action==="rsvp") {
        if(member.publicGroup)return error("Session RSVPs are private-group only.",403);
        if(!extra.rsvp)return error("Session RSVP storage isn’t enabled on this preview.",503);
        if(!isId(input.id)||typeof input.going!=="boolean")return error("Choose an upcoming session and RSVP.",400);
        const [session]=await tx.$queryRaw<{id:string}[]>`
          SELECT "id" FROM "CanopyScheduledStudy" WHERE "roomId"=${id}::uuid AND "id"=${input.id}::uuid
            AND "startsAt"+make_interval(mins=>"minutes")>now()`;
        if(!session)return error("That scheduled session is no longer available.",404);
        if(input.going)await tx.$executeRaw`INSERT INTO "CanopySessionRSVP" ("sessionId","roomId","userId") VALUES (${input.id}::uuid,${id}::uuid,${userId}) ON CONFLICT DO NOTHING`;
        else await tx.$executeRaw`DELETE FROM "CanopySessionRSVP" WHERE "sessionId"=${input.id}::uuid AND "roomId"=${id}::uuid AND "userId"=${userId}`;
        return reply({saved:true});
      }
      if(!member.host)return error("Only the host can edit the room or schedule.",403);
      if(action==="garden-goal") {
        if(member.publicGroup)return error("Garden challenges are private-group only.",403);
        if(!extra.gardenGoal)return error("Garden challenge storage isn’t connected on this preview.",503);
        if(!validGardenTarget(input.target))return error("Choose one of the weekly planting targets.",400);
        await tx.$executeRaw`INSERT INTO "CanopyGardenGoal" ("roomId","target") VALUES (${id}::uuid,${input.target})
          ON CONFLICT ("roomId") DO UPDATE SET "target"=excluded."target"`;
        return reply({saved:true});
      }
      if(!await ready(tx))return unavailable();
      if(action==="settings") {
        const settings=parseRoomSettings(input);
        if(!settings)return error("Choose a room type and safe subject label.",400);
        await tx.$executeRaw`INSERT INTO "CanopyRoomSpace" ("roomId","mode","subject") VALUES
          (${id}::uuid,${settings.mode},${settings.subject}) ON CONFLICT ("roomId")
          DO UPDATE SET "mode"=excluded."mode","subject"=excluded."subject"`;
        return reply({saved:true});
      }
      if(member.publicGroup)return error("Schedule sessions in invite-only groups.",403);
      if(action==="schedule") {
        const session=parseScheduledStudy(input,Date.now());
        if(!session)return error("Choose an upcoming time, a valid duration and a title without contact details.",400);
        await tx.$executeRaw`DELETE FROM "CanopyScheduledStudy" WHERE "roomId"=${id}::uuid AND "startsAt"+make_interval(mins=>"minutes")<now()-interval '7 days'`;
        const [limit]=await tx.$queryRaw<{n:number}[]>`SELECT count(*)::integer AS n FROM "CanopyScheduledStudy" WHERE "roomId"=${id}::uuid AND "startsAt"+make_interval(mins=>"minutes")>now()`;
        if(limit.n>=12)return error("You already have 12 upcoming sessions. Cancel one before scheduling another.",409);
        const overlap=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "CanopyScheduledStudy" WHERE "roomId"=${id}::uuid
          AND "startsAt"<${new Date(Date.parse(session.startsAt)+session.minutes*60_000)}
          AND "startsAt"+make_interval(mins=>"minutes")>${new Date(session.startsAt)} LIMIT 1`;
        if(overlap.length)return error("That session overlaps with another scheduled session.",409);
        await tx.$executeRaw`INSERT INTO "CanopyScheduledStudy" ("id","roomId","title","startsAt","minutes")
          VALUES (${randomUUID()}::uuid,${id}::uuid,${session.title},${new Date(session.startsAt)},${session.minutes})`;
        return reply({saved:true},201);
      }
      if(action==="cancel"&&isId(input.id)) {
        const removed=await tx.$executeRaw`DELETE FROM "CanopyScheduledStudy" WHERE "roomId"=${id}::uuid AND "id"=${input.id}::uuid`;
        return removed?reply({saved:true}):error("That session is no longer scheduled.",404);
      }
      return error("That room action isn’t available.",400);
    });
  } catch {return error("Couldn’t save the room or schedule. Try again.",503);}
}
