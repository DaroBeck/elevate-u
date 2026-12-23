import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import type { Prisma } from "@prisma/client";
import { canopyEnabled } from "@/lib/canopyConfig";
import { canopyIdPattern } from "@/lib/canopy";
import { initialRoomSettings, canopyGardenMinimumSeconds, parseRoomSettings, parseScheduledStudy, type CanopyWorld, type RoomSettings, type ScheduledStudy, type SharedGardenDay } from "@/lib/canopyWorld";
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
      const settings=storage?(await tx.$queryRaw<RoomSettings[]>`SELECT "mode","subject" FROM "CanopyRoomSpace" WHERE "roomId"=${id}::uuid`)[0]??initialRoomSettings:null;
      // Schedules and gardens are private groups only. No private notes, subject
      // labels, IDs, exact times or individual minutes are returned in the garden.
      const sessions=storage&&!member.publicGroup?(await tx.$queryRaw<(Omit<ScheduledStudy,"startsAt">&{startsAt:Date})[]>`
        SELECT "id","title","startsAt","minutes" FROM "CanopyScheduledStudy"
        WHERE "roomId"=${id}::uuid AND "startsAt"+make_interval(mins=>"minutes")>now()
        ORDER BY "startsAt","id" LIMIT 12`).map(row=>({...row,startsAt:row.startsAt.toISOString()})):null;
      const garden=member.publicGroup?null:await tx.$queryRaw<SharedGardenDay[]>`
        SELECT DISTINCT m."seat",m."userId"=${userId} AS "you",
          to_char(l."completedAt" AT TIME ZONE 'Europe/London','YYYY-MM-DD') AS day
        FROM "CanopyStudyLog" l JOIN "CanopyMember" m ON m."roomId"=l."roomId" AND m."userId"=l."userId"
        WHERE l."roomId"=${id}::uuid AND l."shared" AND l."source"='timer' AND l."seconds">=${canopyGardenMinimumSeconds}
          AND l."completedAt" IS NOT NULL`;
      const world:CanopyWorld={settings,sessions,garden,serverTime:Date.now()};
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
      if(!member.host)return error("Only the host can edit the room or schedule.",403);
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
