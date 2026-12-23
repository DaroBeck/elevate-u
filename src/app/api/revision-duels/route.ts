import { randomBytes, randomUUID, createHash } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canopyEnabled } from "@/lib/canopyConfig";
import { revisionDuelsEnabled } from "@/lib/revisionDuelsConfig";
import { getArcadeQuestions, type ArcadeQuestion } from "@/lib/arcadeQuestions";
import { duelCoursePath, duelIdPattern, duelRow, duelView, isDuelDifficulty, isDuelMode, parseDuelInvite, selectDuelQuestions, validDuelAnswers, type DuelDifficulty, type DuelMode, type DuelPlayer, type DuelSnapshot } from "@/lib/revisionDuels";

type Db=Prisma.TransactionClient;
type Row={id:string;ownerId:string;coursePath:string;mode:DuelMode;difficulty:DuelDifficulty;questions:ArcadeQuestion[];expiresAt:Date;canopyRoomId:string|null};
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const error=(message:string,status:number)=>reply({error:message},status);
const unavailable=()=>error("Remote revision duels aren’t available on this deployment.",503);
const missing=()=>error("That private revision match or invite is no longer available.",404);
const hash=(code:string)=>createHash("sha256").update(code).digest("hex");
const isId=(value:unknown):value is string=>typeof value==="string"&&duelIdPattern.test(value);
function snapshot(row:Row):DuelSnapshot {
  return {id:row.id,coursePath:row.coursePath,mode:row.mode,difficulty:row.difficulty,questions:row.questions,
    expiresAt:row.expiresAt.toISOString(),groupBound:row.canopyRoomId!==null};
}
async function storageReady(tx:Db) {
  const [row]=await tx.$queryRaw<{ready:boolean}[]>`SELECT to_regclass('"RevisionDuel"') IS NOT NULL AND to_regclass('"RevisionDuelPlayer"') IS NOT NULL AS ready`;
  return row?.ready===true;
}
async function players(tx:Db,id:string):Promise<(DuelPlayer&{userId:string})[]> {
  return tx.$queryRaw<(DuelPlayer&{userId:string})[]>`
    SELECT "userId","seat",("submittedAt" IS NOT NULL) AS submitted,"answers"
    FROM "RevisionDuelPlayer" WHERE "duelId"=${id}::uuid ORDER BY "seat"`;
}
async function privateMembership(tx:Db,group:string,userId:string) {
  if(!canopyEnabled())return false;
  const [row]=await tx.$queryRaw<{id:string}[]>`
    SELECT r."id" FROM "CanopyMember" m JOIN "CanopyRoom" r ON r."id"=m."roomId"
      WHERE m."roomId"=${group}::uuid AND m."userId"=${userId} AND r."expiresAt">now()
        AND NOT EXISTS (SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id") FOR SHARE OF r,m`;
  return !!row;
}
async function groupAccess(tx:Db,row:Row,current:readonly {userId:string}[],userId:string) {
  if(!row.canopyRoomId)return true;
  // If anybody has left that original private group, no further match details
  // are returned. Private Canopy membership is never derived from the client.
  const group=row.canopyRoomId;
  for(const id of new Set([userId,...current.map(p=>p.userId)]))if(!await privateMembership(tx,group,id))return false;
  return true;
}
async function resultFor(tx:Db,row:Row,userId:string) {
  const current=await players(tx,row.id),mine=current.find(p=>p.userId===userId);
  if(!mine||!await groupAccess(tx,row,current,userId))return missing();
  const view=duelView(snapshot(row),current,mine.seat);
  return view?reply({match:view}):missing();
}
async function memberMatch(tx:Db,id:string,userId:string,lock=false) {
  const rows=lock?await tx.$queryRaw<Row[]>`
    SELECT d.* FROM "RevisionDuel" d JOIN "RevisionDuelPlayer" p ON p."duelId"=d."id"
    WHERE d."id"=${id}::uuid AND p."userId"=${userId} AND NOT d."closed" AND d."expiresAt">now() FOR UPDATE OF d`
    :await tx.$queryRaw<Row[]>`
    SELECT d.* FROM "RevisionDuel" d JOIN "RevisionDuelPlayer" p ON p."duelId"=d."id"
    WHERE d."id"=${id}::uuid AND p."userId"=${userId} AND NOT d."closed" AND d."expiresAt">now()`;
  return rows[0];
}

export async function GET(req:Request) {
  if(!revisionDuelsEnabled())return unavailable();
  const userId=(await auth()).userId;
  if(!userId)return error("Sign in to use remote revision duels.",401);
  const query=new URL(req.url).searchParams,id=query.get("match");
  try {
    return await prisma.$transaction(async tx=>{
      if(!await storageReady(tx))return unavailable();
      if(query.has("groups")) {
        const groups=canopyEnabled()?await tx.$queryRaw<{id:string;name:string}[]>`
          SELECT r."id",r."name" FROM "CanopyRoom" r JOIN "CanopyMember" m ON m."roomId"=r."id"
          WHERE m."userId"=${userId} AND r."expiresAt">now() AND NOT EXISTS (SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id")
          ORDER BY lower(r."name") LIMIT 16`:[];
        return reply({groups});
      }
      if(id!==null) {
        if(!isId(id))return missing();
        const row=await memberMatch(tx,id,userId);
        return row?resultFor(tx,row,userId):missing();
      }
      const matches=await tx.$queryRaw<Row[]>`SELECT d.* FROM "RevisionDuel" d JOIN "RevisionDuelPlayer" p ON p."duelId"=d."id"
        WHERE p."userId"=${userId} AND NOT d."closed" AND d."expiresAt">now() ORDER BY d."createdAt" DESC LIMIT 24`;
      const list=[];
      for(const row of matches) {
        const current=await players(tx,row.id),me=current.find(p=>p.userId===userId);
        if(!me||!await groupAccess(tx,row,current,userId))continue;
        const item=duelRow(snapshot(row),current,me.seat);if(item)list.push(item);
      }
      return reply({matches:list});
    });
  }catch{return error("Couldn’t load your revision matches. Try again.",503);}
}

export async function POST(req:Request) {
  if(!revisionDuelsEnabled())return unavailable();
  if(req.headers.get("origin")!==new URL(req.url).origin||!req.headers.get("content-type")?.startsWith("application/json"))return error("Use Revision Arcade from ElevateU.",403);
  const userId=(await auth()).userId;
  if(!userId)return error("Sign in to use remote revision duels.",401);
  let input:Record<string,unknown>;
  try {
    const raw=await req.text();
    if(raw.length>3000)return error("That request is too long.",413);
    const value:unknown=JSON.parse(raw);
    if(!value||typeof value!=="object"||Array.isArray(value))return error("Invalid revision request.",400);
    input=value as Record<string,unknown>;
  }catch{return error("Invalid revision request.",400);}
  const {action,match:id}=input;
  try {
    return await prisma.$transaction(async tx=>{
      if(!await storageReady(tx))return unavailable();
      if(action==="create"||action==="join") {
        // Serialize account-level creation/join limits; no remote-opponent
        // lookup or public match directory.
        await tx.$queryRaw`SELECT true FROM pg_advisory_xact_lock(hashtextextended(${"revision-duel:"+userId},0))`;
      }
      if(action==="create") {
        const {coursePath,mode,difficulty,group}=input;
        if(!duelCoursePath(coursePath)||!isDuelMode(mode)||!isDuelDifficulty(difficulty))return error("Choose an exact course, round type and difficulty.",400);
        const groupId=group===undefined||group===""?null:isId(group)?group:undefined;
        if(groupId===undefined)return error("Choose a private Canopy group.",400);
        if(groupId&&!await privateMembership(tx,groupId,userId))return missing();
        const questions=selectDuelQuestions(getArcadeQuestions(coursePath),difficulty);
        if(!questions.length)return error("This exact course and difficulty do not have enough eligible original questions yet. Try mixed difficulty.",400);
        // Expired matches are intentionally inaccessible. Clear this creator's
        // expired rounds when they next create a match; no unrelated matches
        // are removed here.
        await tx.$executeRaw`DELETE FROM "RevisionDuel" WHERE "ownerId"=${userId} AND "expiresAt"<=now()`;
        const [count]=await tx.$queryRaw<{n:number}[]>`SELECT count(*)::integer AS n FROM "RevisionDuel" WHERE "ownerId"=${userId} AND NOT "closed" AND "expiresAt">now()`;
        if(count.n>=12)return error("Close an old match before opening another. You can have up to 12 created matches.",409);
        const id=randomUUID(),code=randomBytes(12).toString("hex");
        await tx.$executeRaw`INSERT INTO "RevisionDuel" ("id","ownerId","coursePath","mode","difficulty","questions","inviteHash","canopyRoomId","expiresAt")
          VALUES (${id}::uuid,${userId},${coursePath},${mode},${difficulty},${JSON.stringify(questions)}::jsonb,${hash(code)},${groupId}::uuid,now()+interval '14 days')`;
        await tx.$executeRaw`INSERT INTO "RevisionDuelPlayer" ("duelId","userId","seat") VALUES (${id}::uuid,${userId},1)`;
        const row=await memberMatch(tx,id,userId);
        if(!row)throw new Error("create did not return a row");
        return reply({match:duelView(snapshot(row),[{seat:1,submitted:false,answers:null}],1),code},201);
      }
      if(action==="join") {
        const code=typeof input.code==="string"?parseDuelInvite(input.code):undefined;
        if(!code)return missing();
        const [row]=await tx.$queryRaw<Row[]>`SELECT * FROM "RevisionDuel" WHERE "inviteHash"=${hash(code)} AND NOT "closed" AND "expiresAt">now() FOR UPDATE`;
        if(!row)return missing();
        const current=await players(tx,row.id);
        if(!await groupAccess(tx,row,current,userId))return missing();
        if(current.some(p=>p.userId===userId))return resultFor(tx,row,userId);
        if(current.length>=2)return error("This invitation has already been used.",409);
        const [count]=await tx.$queryRaw<{n:number}[]>`SELECT count(*)::integer AS n FROM "RevisionDuelPlayer" p JOIN "RevisionDuel" d ON d."id"=p."duelId"
          WHERE p."userId"=${userId} AND NOT d."closed" AND d."expiresAt">now()`;
        if(count.n>=24)return error("Close an old match before joining another.",409);
        await tx.$executeRaw`INSERT INTO "RevisionDuelPlayer" ("duelId","userId","seat") VALUES (${row.id}::uuid,${userId},2)`;
        return resultFor(tx,row,userId);
      }
      if(!isId(id))return missing();
      const row=await memberMatch(tx,id,userId,true);
      if(!row)return missing();
      const current=await players(tx,id),mine=current.find(p=>p.userId===userId);
      if(!mine)return missing();
      if(action==="leave") {
        // A member can end the match and remove all stored answers even if
        // Canopy membership was later withdrawn. No opponent details returned.
        await tx.$executeRaw`DELETE FROM "RevisionDuel" WHERE "id"=${id}::uuid`;
        return reply({closed:true});
      }
      if(!await groupAccess(tx,row,current,userId))return missing();
      if(action==="new-invite") {
        if(mine.seat!==1||current.length>1)return error("The host can replace the code only before someone joins.",403);
        const code=randomBytes(12).toString("hex");
        await tx.$executeRaw`UPDATE "RevisionDuel" SET "inviteHash"=${hash(code)} WHERE "id"=${id}::uuid`;
        return reply({code});
      }
      if(action==="submit") {
        if(mine.submitted)return error("Your answers are already locked.",409);
        if(!validDuelAnswers(row.questions,input.answers))return error("Answer every question before submitting.",400);
        await tx.$executeRaw`UPDATE "RevisionDuelPlayer" SET "answers"=${JSON.stringify(input.answers)}::jsonb,"submittedAt"=now()
          WHERE "duelId"=${id}::uuid AND "userId"=${userId} AND "submittedAt" IS NULL`;
        return resultFor(tx,row,userId);
      }
      return error("That revision action isn’t available.",400);
    });
  }catch{return error("Couldn’t save your revision match. Try again.",503);}
}
