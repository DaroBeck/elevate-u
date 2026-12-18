import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { canopyIdPattern } from "@/lib/canopy";
import { canopyEnabled } from "@/lib/canopyConfig";
import type { CanopyWeeklyBoard } from "@/lib/canopyStudy";
import { prisma } from "@/lib/prisma";

const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const enabled=()=>canopyEnabled() && process.env.CANOPY_PRIVATE_BOARD_ENABLED==="1";
const inactive=()=>reply({error:"Group leaderboards are not open here."},503);
const missing=()=>reply({error:"This leaderboard isn’t available."},404);
const signedOut=()=>reply({error:"Sign in again to use this study group."},401);

export async function GET(req:Request) {
  if(!enabled()) return inactive();
  const {userId}=await auth();
  if(!userId) return signedOut();
  const room=new URL(req.url).searchParams.get("room");
  if(!room || !canopyIdPattern.test(room)) return missing();
  try {
    const [board]=await prisma.$queryRaw<CanopyWeeklyBoard[]>`
      SELECT * FROM canopy_private_weekly_board(${userId}::text,${room}::uuid)`;
    return board ? reply(board) : missing();
  } catch {return inactive();}
}

export async function POST(req:Request) {
  if(!enabled()) return inactive();
  if(req.headers.get("origin")!==new URL(req.url).origin ||
     req.headers.get("content-type")?.split(";")[0].trim()!=="application/json")
    return reply({error:"Use the Canopy study group page."},403);
  const {userId}=await auth();
  if(!userId) return signedOut();

  let payload:unknown;
  try {
    const raw=await req.text();
    if(raw.length>300) return reply({error:"Invalid leaderboard choice."},400);
    payload=JSON.parse(raw);
  } catch {return reply({error:"Invalid leaderboard choice."},400);}
  if(!payload || typeof payload!=="object" || Array.isArray(payload)) return reply({error:"Invalid leaderboard choice."},400);
  const {room,join}=payload as Record<string,unknown>;
  if(typeof room!=="string" || !canopyIdPattern.test(room)) return missing();
  if(typeof join!=="boolean") return reply({error:"Choose whether to join the leaderboard."},400);

  try {
    return await prisma.$transaction(async tx=>{
      const [member]=await tx.$queryRaw<{allowed:number}[]>`
        SELECT 1 AS allowed FROM "CanopyMember" m JOIN "CanopyRoom" r ON r."id"=m."roomId"
        WHERE m."roomId"=${room}::uuid AND m."userId"=${userId} AND r."expiresAt">now()
          AND NOT EXISTS(SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id")
          AND NOT EXISTS(SELECT 1 FROM "CanopyRoomBlock" b WHERE b."roomId"=r."id" AND b."userId"=${userId})
        FOR UPDATE OF m`;
      if(!member) return missing();
      if(join){
        await tx.$executeRaw`INSERT INTO "CanopyPrivateBoardOptIn" ("roomId","userId")
          VALUES (${room}::uuid,${userId}) ON CONFLICT DO NOTHING`;
      }else{
        await tx.$executeRaw`DELETE FROM "CanopyPrivateBoardOptIn" WHERE "roomId"=${room}::uuid AND "userId"=${userId}`;
      }
      const [board]=await tx.$queryRaw<CanopyWeeklyBoard[]>`
        SELECT * FROM canopy_private_weekly_board(${userId}::text,${room}::uuid)`;
      return board ? reply(board) : missing();
    });
  } catch {return inactive();}
}
