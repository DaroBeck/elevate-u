import { NextResponse } from "next/server";
import { canopyPreviewIssuer, canopyPreviewOrigins } from "@/lib/canopyPreviewAuthConfig";
import { verifyCanopyPreviewSession } from "@/lib/canopyPreviewAuth";
import { parseProgressChange, recordKey, type CloudItem, type ProgressChange } from "@/lib/accountProgress";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

const response=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const unavailable=()=>response({error:"Study sync is only available on this preview."},503);
const unauthorized=()=>response({error:"Sign in to sync study progress."},401);
const failed=()=>response({error:"Couldn’t sync progress. Your changes are still on this device."},503);
const allowed=()=>canopyPreviewIssuer()&&isDatabaseConfigured;
const rowLimit=4500;
export async function GET(req:Request) {
  if(!allowed())return unavailable();
  const userId=await verifyCanopyPreviewSession(req);
  if(!userId)return unauthorized();
  try {
    const rows=await prisma.$queryRaw<CloudItem[]>`
      SELECT "kind","itemKey","revision","value" FROM "CanopyAccountProgress"
      WHERE "userId"=${userId} ORDER BY "kind","itemKey" LIMIT ${rowLimit+1}`;
    if(rows.length>rowLimit)return response({error:"This test account has exceeded its sync limit. No local changes were replaced."},409);
    return response({rows});
  } catch { return failed(); }
}

export async function POST(req:Request) {
  if(!allowed())return unavailable();
  const origin=req.headers.get("origin");
  if(!origin||!canopyPreviewOrigins().includes(origin)||!req.headers.get("content-type")?.startsWith("application/json"))return response({error:"Use Study Sync from ElevateU."},403);
  const userId=await verifyCanopyPreviewSession(req);
  if(!userId)return unauthorized();
  let edits:ProgressChange[];
  try {
    const raw=await req.text();if(raw.length>160000)return response({error:"This sync batch is too large."},413);
    const input:unknown=JSON.parse(raw);
    if(!Array.isArray(input)||input.length>75)return response({error:"Invalid sync batch."},400);
    const parsed=input.map(parseProgressChange);
    if(parsed.some(x=>!x))return response({error:"Invalid progress record."},400);
    edits=parsed as ProgressChange[];
    if(new Set(edits.map(recordKey)).size!==edits.length)return response({error:"Duplicate sync records."},400);
  }catch{return response({error:"Invalid sync batch."},400);}
  try{
    const result=await prisma.$transaction(async tx=>{
      const lock="elevate-study-sync:"+userId;
      await tx.$queryRaw`SELECT true AS locked FROM pg_advisory_xact_lock(hashtextextended(${lock},0))`;
      const [{count}]=await tx.$queryRaw<{count:number}[]>`SELECT COUNT(*)::integer AS count FROM "CanopyAccountProgress" WHERE "userId"=${userId}`;
      if(count+edits.filter(x=>x.revision===0).length>rowLimit)return null;
      const rows:CloudItem[]=[], conflicts:string[]=[];
      for (const item of edits) {
        const value=JSON.stringify(item.value);
        const result=item.revision===0?await tx.$queryRaw<CloudItem[]>`
          INSERT INTO "CanopyAccountProgress" ("userId","kind","itemKey","value")
          VALUES (${userId},${item.kind},${item.itemKey},${value}::jsonb)
          ON CONFLICT ("userId","kind","itemKey") DO NOTHING
          RETURNING "kind","itemKey","revision","value"`:
          await tx.$queryRaw<CloudItem[]>`
            UPDATE "CanopyAccountProgress" SET "value"=${value}::jsonb, "revision"="revision"+1
              WHERE "userId"=${userId} AND "kind"=${item.kind} AND "itemKey"=${item.itemKey} AND "revision"=${item.revision}
            RETURNING "kind","itemKey","revision","value"`;
        if(result[0])rows.push(result[0]);else conflicts.push(recordKey(item));
      }
      return {rows,conflicts};
    },{timeout:18000});
    return result?response(result):response({error:"The test account reached its sync limit. Your local changes were kept."},409);
  }catch{return failed();}
}
