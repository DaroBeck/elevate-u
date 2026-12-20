import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { studySyncEnabled } from "@/lib/canopyConfig";
import { parseProgressChange, recordKey, type CloudItem, type ProgressChange } from "@/lib/accountProgress";
import { subjectAddBlock, subjectAddBlockText, type SubjectRemoval } from "@/lib/subjectLimits";
import { prisma } from "@/lib/prisma";

const response=(data:object,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const unavailable=()=>response({error:"Study sync is not available yet."},503);
const unauthorized=()=>response({error:"Sign in to sync study progress."},401);
const failed=()=>response({error:"Couldn’t sync progress. Your changes are still on this device."},503);

const rowLimit=4500;
export async function GET() {
  if(!studySyncEnabled())return unavailable();
  const userId=(await auth()).userId;
  if(!userId)return unauthorized();
  try {
    const rows=await prisma.$queryRaw<CloudItem[]>`
      SELECT "kind","itemKey","revision",
        CASE WHEN "kind"='subject' AND "value" ? 'removedAt' THEN NULL ELSE "value" END AS "value" FROM "CanopyAccountProgress"
      WHERE "userId"=${userId} ORDER BY "kind","itemKey" LIMIT ${rowLimit+1}`;
    if(rows.length>rowLimit)return response({error:"This account has exceeded its sync limit. No local changes were replaced."},409);
    return response({rows});
  } catch { return failed(); }
}

export async function POST(req:Request) {
  if(!studySyncEnabled())return unavailable();
  const origin=req.headers.get("origin");
  if(!origin||origin!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return response({error:"Use Study Sync from ElevateU."},403);
  const userId=(await auth()).userId;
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
      const rows:CloudItem[]=[], conflicts:string[]=[], subjectBlocks:string[]=[];
      const now=Date.now();
      const roster = edits.some(e=>e.kind==="subject") ? await tx.$queryRaw<{itemKey:string;revision:number;value:unknown}[]>`
        SELECT "itemKey","revision","value" FROM "CanopyAccountProgress"
        WHERE "userId"=${userId} AND "kind"='subject'` : [];
      const subjectRevisions=new Map(roster.map(row=>[row.itemKey,row.revision]));
      const activeSubjects=new Set<string>();
      const removed=new Map<string,SubjectRemoval>();
      for(const {itemKey,value} of roster){
        if(!value || typeof value!=="object")continue;
        if("removedAt" in value && typeof value.removedAt==="number") removed.set(itemKey,{path:itemKey,at:value.removedAt});
        else activeSubjects.add(itemKey);
      }
      // A removal and a new course in the same batch are still a switch.
      const sorted = [...edits].sort((a,b)=>Number(b.kind==="subject"&&b.value===null)-Number(a.kind==="subject"&&a.value===null));
      for (const item of sorted) {
        let subjectRemoval=false;
        if(item.kind==="subject"){
          if(item.revision!==(subjectRevisions.get(item.itemKey)??0)){conflicts.push(recordKey(item));continue;}
          if(item.value===null){
            if(!activeSubjects.has(item.itemKey))continue;
            subjectRemoval=true;
          } else {
            const block=subjectAddBlock([...activeSubjects],[...removed.values()],item.itemKey,now);
            if(block){subjectBlocks.push(subjectAddBlockText(block));continue;}
          }
        }
        const value=JSON.stringify(subjectRemoval ? {removedAt:now} : item.value);
        const result=item.revision===0?await tx.$queryRaw<CloudItem[]>`
          INSERT INTO "CanopyAccountProgress" ("userId","kind","itemKey","value")
          VALUES (${userId},${item.kind},${item.itemKey},${value}::jsonb)
          ON CONFLICT ("userId","kind","itemKey") DO NOTHING
          RETURNING "kind","itemKey","revision","value"`:
          await tx.$queryRaw<CloudItem[]>`
            UPDATE "CanopyAccountProgress" SET "value"=${value}::jsonb, "revision"="revision"+1
              WHERE "userId"=${userId} AND "kind"=${item.kind} AND "itemKey"=${item.itemKey} AND "revision"=${item.revision}
            RETURNING "kind","itemKey","revision","value"`;
        if(!result[0]){conflicts.push(recordKey(item));continue;}
        if(item.kind==="subject"){
          if(subjectRemoval){
            activeSubjects.delete(item.itemKey);
            removed.set(item.itemKey,{path:item.itemKey,at:now});
          } else activeSubjects.add(item.itemKey);
        }
        rows.push(subjectRemoval?{...result[0],value:null}:result[0]);
      }
      return {rows,conflicts,subjectBlocks:[...new Set(subjectBlocks)]};
    },{timeout:18000});
    return result?response(result):response({error:"The account reached its sync limit. Your local changes were kept."},409);
  }catch{return failed();}
}
