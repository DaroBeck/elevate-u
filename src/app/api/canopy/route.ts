import { createHash, randomBytes, randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  canopyDurations, canopyIdPattern, cleanCanopyPlanText, canopyReportReasons, freeCanopySeat, canopyInvitePattern, transitionTimer, visibleTimer,
  type CanopyRoom, type CanopyTimer, type TimerAction,
} from "@/lib/canopy";
import { canopyEnabled } from "@/lib/canopyConfig";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

type Db = Pick<Prisma.TransactionClient, "$queryRaw" | "$executeRaw">;
type RoomRow = Omit<CanopyTimer,"deadline"> & { id: string; ownerId: string; name: string; durationMs: number; deadline: Date | null; publicGroup?:boolean };
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const respond = (data: object, status = 200) => NextResponse.json({ ...data, serverTime: Date.now() }, {status, headers: {"Cache-Control":"private, no-store"}});
const error = (message: string, status: number) => respond({error: message}, status);
function signInRequired(req: Request) {
  const clerkReason = req.headers.get("x-clerk-auth-reason") ?? "";
  // Preview support code only: never return request headers, tokens or Clerk's error message.
  const supportCode = /^((session-)?token-|jwk-|secret-key-|client-uat-|dev-browser-|active-organization-)[a-z-]{1,80}$/.test(clerkReason)
    ? clerkReason : (req.headers.has("authorization") ? "session-rejected" : "session-header-missing");
  return respond({error:"Sign in to use Canopy.", supportCode},401);
}

const missing = () => error("That room or invite is no longer available.",404);
const canRun = () => canopyEnabled() && isClerkConfigured && isDatabaseConfigured;
const asTimer = (row: RoomRow): CanopyTimer => ({ status: row.status, remainingMs: row.remainingMs, deadline: row.deadline?.getTime() ?? null });
const isId = (x: unknown): x is string => typeof x === "string" && canopyIdPattern.test(x);
const clockActions: readonly string[] = ["start","pause","resume","finish","reset"];

async function collaborationReady(db: Db) {
  const [row] = await db.$queryRaw<{ ready:boolean }[]>`
    SELECT to_regclass('"CanopyRoomPlan"') IS NOT NULL AND to_regclass('"CanopyRoomTask"') IS NOT NULL
       AND to_regclass('"CanopyRoomBlock"') IS NOT NULL AND to_regclass('"CanopyRoomReport"') IS NOT NULL AS ready`;
  return row?.ready === true;
}

async function memberRoom(db: Db, id: string, userId: string): Promise<CanopyRoom | null> {
  const [row] = await db.$queryRaw<RoomRow[]>`
    SELECT r.*, EXISTS (SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id") AS "publicGroup" FROM "CanopyRoom" r JOIN "CanopyMember" m ON m."roomId"=r."id"
    WHERE r."id"=${id}::uuid AND m."userId"=${userId} AND r."expiresAt">now()`;
  if (!row) return null;
  const members = await db.$queryRaw<{seat:number;you:boolean}[]>`
    SELECT "seat", "userId"=${userId} AS "you" FROM "CanopyMember" WHERE "roomId"=${id}::uuid ORDER BY "seat"`;
  let collaboration:CanopyRoom["collaboration"];
  if (await collaborationReady(db)) {
    collaboration = null;
    if (!row.publicGroup) {
      const [agenda] = await db.$queryRaw<{ agenda:string }[]>`SELECT "agenda" FROM "CanopyRoomPlan" WHERE "roomId"=${id}::uuid`;
      const tasks = await db.$queryRaw<{ id:string; title:string; done:boolean; removable:boolean }[]>`
        SELECT "id","title","done", ("authorId"=${userId} OR ${row.ownerId===userId}) AS removable
        FROM "CanopyRoomTask" WHERE "roomId"=${id}::uuid ORDER BY "createdAt","id" LIMIT 30`;
      collaboration = { agenda:agenda?.agenda ?? "", tasks };
    }
  }
  return {id: row.id, name: row.name, collaboration, host: row.ownerId === userId, durationMs: row.durationMs, publicGroup:row.publicGroup===true, members,
    ...visibleTimer(asTimer(row), Date.now())};
}

export async function GET(req: Request) {
  if (!canRun()) return error("Canopy is unavailable on this deployment.",503);
  const userId = (await auth()).userId;
  if (!userId) return signInRequired(req);
  const params = new URL(req.url).searchParams;
  const id = params.get("room");
  try {
    if (params.has("blocked")) {
      if (!await collaborationReady(prisma)) return respond({blocked:null});
      const blocked = await prisma.$queryRaw<{id:string;name:string}[]>`
        SELECT r."id", r."name" FROM "CanopyRoomBlock" b JOIN "CanopyRoom" r ON r."id"=b."roomId"
        WHERE b."userId"=${userId} AND r."expiresAt">now() ORDER BY lower(r."name"),r."id"`;
      return respond({blocked});
    }
    if (params.has("find")) {
      const query = (params.get("find") ?? "").trim().slice(0,48);
      const groups = await prisma.$queryRaw<{id:string;name:string;members:number;joined:boolean}[]>`
        SELECT r."id", r."name", count(m."seat")::integer AS members,
          coalesce(bool_or(m."userId"=${userId}),false) AS joined
        FROM "CanopyPublicGroup" p JOIN "CanopyRoom" r ON r."id"=p."roomId"
        LEFT JOIN "CanopyMember" m ON m."roomId"=r."id"
        WHERE r."expiresAt">now() AND strpos(lower(r."name"),lower(${query}))>0
        GROUP BY r."id",r."name" ORDER BY lower(r."name"),r."id" LIMIT 30`;
      if (!(await collaborationReady(prisma))) return respond({groups});
      const blocked = await prisma.$queryRaw<{roomId:string}[]>`SELECT "roomId" FROM "CanopyRoomBlock" WHERE "userId"=${userId}`;
      const ids = new Set(blocked.map(row=>row.roomId));
      return respond({groups:groups.filter(g=>!ids.has(g.id))});
    }
    if (id !== null) {
      if (!isId(id)) return missing();
      const room = await memberRoom(prisma, id, userId);
      return room ? respond({room}) : missing();
    }
    const rows = await prisma.$queryRaw<RoomRow[]>`
      SELECT r.*, EXISTS (SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id") AS "publicGroup" FROM "CanopyRoom" r JOIN "CanopyMember" m ON m."roomId"=r."id"
      WHERE m."userId"=${userId} AND r."expiresAt">now() ORDER BY "expiresAt" DESC LIMIT 16`;
    return respond({rooms:rows.map(row=>({id:row.id, name:row.name, status:visibleTimer(asTimer(row),Date.now()).status, publicGroup:row.publicGroup===true}))});
  } catch { return error("Couldn’t load Canopy. Try again in a moment.",503); }
}

export async function POST(req: Request) {
  if (!canRun()) return error("Canopy is unavailable on this deployment.",503);
  const url = new URL(req.url);
  const origin = req.headers.get("origin");
  const originAllowed = origin && origin === url.origin;
  if (!originAllowed || !req.headers.get("content-type")?.startsWith("application/json")) {
    return error("Use Canopy from ElevateU.",403);
  }
  const userId = (await auth()).userId;
  if (!userId) return signInRequired(req);
  let payload: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 1200) return error("Request is too long.",413);
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || !parsed || Array.isArray(parsed)) return error("Invalid request.",400);
    payload = parsed as Record<string, unknown>;
  } catch { return error("Invalid request.",400); }
  const {action, room: id, code, minutes} = payload;
  try {
    if (action === "unblock-group" && isId(id)) {
      if (!await collaborationReady(prisma)) return error("Group block storage isn’t connected on this preview.",503);
      await prisma.$executeRaw`DELETE FROM "CanopyRoomBlock" WHERE "roomId"=${id}::uuid AND "userId"=${userId}`;
      // Removing a block does not create membership, return room details, or bypass invite checks.
      return respond({unblocked:true});
    }
    if (action === "create") {
      const name = typeof payload.name === "string" ? payload.name.trim().replace(/\s+/g," ") : "";
      if (name.length < 2 || name.length > 48 || /[\u0000-\u001f\u007f]/.test(name)) return error("Use a group name of 2–48 characters.",400);
      const publicGroup = payload.publicGroup === true;
      const duration = 25 * 60000;
      const roomId = randomUUID();
      const token = randomBytes(12).toString("hex");
      const permitted = await prisma.$transaction(async tx=>{
        const lock = `canopy-create:${userId}`;
        await tx.$queryRaw`SELECT true AS locked FROM pg_advisory_xact_lock(hashtextextended(${lock},0))`;
        const [limit] = await tx.$queryRaw<{n:number}[]>`SELECT count(*)::integer AS n FROM "CanopyRoom" WHERE "ownerId"=${userId} AND "expiresAt">now()`;
        if (limit.n >= 8) return false;
        await tx.$executeRaw`
          INSERT INTO "CanopyRoom" ("id","ownerId","name","inviteHash","expiresAt","durationMs","remainingMs","status")
          VALUES (${roomId}::uuid,${userId},${name},${hash(token)},now()+interval '365 days',${duration},${duration},'ready')`;
        await tx.$executeRaw`INSERT INTO "CanopyMember" ("roomId","userId","seat") VALUES (${roomId}::uuid,${userId},1)`;
        if (publicGroup) await tx.$executeRaw`INSERT INTO "CanopyPublicGroup" ("roomId") VALUES (${roomId}::uuid)`;
        return true;
      });
      if (!permitted) return error("You already have eight rooms. Make space before creating another group.",429);
      return respond({room:await memberRoom(prisma,roomId,userId), code:token},201);
    }
    if (action === "join" || action === "join-public") {
      const token = typeof code === "string" ? code.trim().toLowerCase() : "";
      if (action==="join" ? !canopyInvitePattern.test(token) : !isId(id)) return missing();
      const result = await prisma.$transaction(async tx=>{
        const [row] = action==="join"
          ? await tx.$queryRaw<RoomRow[]>`SELECT * FROM "CanopyRoom" WHERE "inviteHash"=${hash(token)} AND "expiresAt">now() FOR UPDATE`
          : await tx.$queryRaw<RoomRow[]>`SELECT r.* FROM "CanopyRoom" r JOIN "CanopyPublicGroup" p ON p."roomId"=r."id"
              WHERE r."id"=${id}::uuid AND r."expiresAt">now() FOR UPDATE OF r`;
        if (!row) return null;
        if (action==="join-public") {
          const [publicEntry]=await tx.$queryRaw<{roomId:string}[]>`SELECT "roomId" FROM "CanopyPublicGroup" WHERE "roomId"=${row.id}::uuid`;
          if(!publicEntry)return null;
        }
        const members = await tx.$queryRaw<{userId:string;seat:number}[]>`SELECT "userId", "seat" FROM "CanopyMember" WHERE "roomId"=${row.id}::uuid ORDER BY "seat"`;
        if (members.some(m=>m.userId === userId)) return row.id;
        if (await collaborationReady(tx)) {
          const [blocked] = await tx.$queryRaw<{ blocked:number }[]>`SELECT 1 AS blocked FROM "CanopyRoomBlock" WHERE "roomId"=${row.id}::uuid AND "userId"=${userId}`;
          if (blocked) return null;
        }
        const seat = freeCanopySeat(members);
        if (!seat) return "full";
        await tx.$executeRaw`INSERT INTO "CanopyMember" ("roomId","userId","seat") VALUES (${row.id}::uuid,${userId},${seat})`;
        return row.id;
      });
      if (!result) return missing();
      if (result === "full") return error("This room already has eight people.",409);
      return respond({room:await memberRoom(prisma,result,userId)});
    }
    if (isId(id) && ["leave","block-group","report-group","agenda","task-add","task-state","task-remove"].includes(String(action))) {
      const result = await prisma.$transaction(async tx => {
        const [r] = await tx.$queryRaw<{ host:boolean; publicGroup:boolean }[]>`
          SELECT r."ownerId"=${userId} AS host,
          EXISTS (SELECT 1 FROM "CanopyPublicGroup" p WHERE p."roomId"=r."id") AS "publicGroup"
          FROM "CanopyRoom" r JOIN "CanopyMember" m ON m."roomId"=r."id"
          WHERE r."id"=${id}::uuid AND m."userId"=${userId} AND r."expiresAt">now() FOR UPDATE OF r`;
        if (!r) return "missing";
        if (action !== "leave" && !await collaborationReady(tx)) return "unavailable";
        if (action === "leave" || action === "block-group") {
          if (r.host) {
            if (action === "block-group" || payload.confirmClose !== true) return "forbidden";
            await tx.$executeRaw`UPDATE "CanopyRoom" SET "expiresAt"=now() WHERE "id"=${id}::uuid`;
          } else {
            if (action === "block-group") await tx.$executeRaw`
              INSERT INTO "CanopyRoomBlock" ("roomId","userId") VALUES (${id}::uuid,${userId}) ON CONFLICT DO NOTHING`;
            await tx.$executeRaw`DELETE FROM "CanopyMember" WHERE "roomId"=${id}::uuid AND "userId"=${userId}`;
          }
          return "left";
        }
        if (action === "report-group") {
          if (typeof payload.reason !== "string" || !canopyReportReasons.some(([value])=>value===payload.reason)) return "invalid";
          await tx.$executeRaw`INSERT INTO "CanopyRoomReport" ("roomId","userId","reason")
             VALUES (${id}::uuid,${userId},${payload.reason}) ON CONFLICT ("roomId","userId") DO NOTHING`;
          return "reported";
        }
        if (r.publicGroup) return "forbidden";
        if (action === "agenda") {
          if (!r.host) return "forbidden";
          const text = cleanCanopyPlanText(payload.text,160);
          if (text === undefined) return "invalid";
          await tx.$executeRaw`INSERT INTO "CanopyRoomPlan" ("roomId","agenda") VALUES (${id}::uuid,${text})
            ON CONFLICT ("roomId") DO UPDATE SET "agenda"=EXCLUDED."agenda"`;
          return "saved";
        }
        if (action === "task-add") {
          const text = cleanCanopyPlanText(payload.text,120,2);
          if (text === undefined) return "invalid";
          const [limit] = await tx.$queryRaw<{n:number}[]>`SELECT count(*)::integer AS n FROM "CanopyRoomTask" WHERE "roomId"=${id}::uuid`;
          if (limit.n>=30) return "full";
          await tx.$executeRaw`INSERT INTO "CanopyRoomTask" ("id","roomId","authorId","title")
            VALUES (${randomUUID()}::uuid,${id}::uuid,${userId},${text})`;
          return "saved";
        }
        const task=payload.task;
        if (!isId(task)) return "invalid";
        if (action==="task-state" && typeof payload.done==="boolean") {
          const rows=await tx.$executeRaw`UPDATE "CanopyRoomTask" SET "done"=${payload.done} WHERE "id"=${task}::uuid AND "roomId"=${id}::uuid`;
          return rows ? "saved" : "missing";
        }
        if (action==="task-remove") {
          const rows=await tx.$executeRaw`DELETE FROM "CanopyRoomTask" WHERE "id"=${task}::uuid AND "roomId"=${id}::uuid AND ("authorId"=${userId} OR ${r.host})`;
          return rows ? "saved" : "missing";
        }
        return "invalid";
      });
      if (result==="left") return respond({left:true});
      if (result==="reported") return respond({reported:true});
      if (result==="saved") return respond({room:await memberRoom(prisma,id,userId)});
      if (result==="missing") return missing();
      if (result==="unavailable") return error("Group planning and reporting storage isn’t connected on this preview.",503);
      if (result==="full") return error("This group already has 30 project tasks.",409);
      if (result==="forbidden") return error("That change isn’t available for your role or group.",403);
      return error("Check your input. Use plain text without contact details or links.",400);
    }
    if (action === "make-private" && isId(id)) {
      const done = await prisma.$transaction(async tx=>{
        const [owned]=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "CanopyRoom" WHERE "id"=${id}::uuid
          AND "ownerId"=${userId} AND "expiresAt">now() FOR UPDATE`;
        if(!owned)return false;
        await tx.$executeRaw`DELETE FROM "CanopyPublicGroup" WHERE "roomId"=${id}::uuid`;
        return true;
      });
      return done ? respond({room:await memberRoom(prisma,id,userId)}) : missing();
    }
    if (action === "new-invite" && isId(id)) {
      const token = randomBytes(12).toString("hex");
      const changed = await prisma.$executeRaw`
        UPDATE "CanopyRoom" SET "inviteHash"=${hash(token)}
        WHERE "id"=${id}::uuid AND "ownerId"=${userId} AND "expiresAt">now()`;
      return changed ? respond({code:token}) : missing();
    }
    if (typeof action === "string" && clockActions.includes(action) && isId(id)) {
      const result = await prisma.$transaction(async tx=>{
        const [row] = await tx.$queryRaw<RoomRow[]>`SELECT * FROM "CanopyRoom" WHERE "id"=${id}::uuid AND "ownerId"=${userId} AND "expiresAt">now() FOR UPDATE`;
        if (!row) return "missing";
        const selected=action==="start"&&canopyDurations.some(n=>n===minutes)?Number(minutes)*60000:row.durationMs;
        const before=asTimer(row);
        if (before.status==="ready")before.remainingMs=selected;
        const next = transitionTimer(before,action as TimerAction,Date.now(),selected);
        if (!next) return "stale";
        const deadline = next.deadline === null ? null : new Date(next.deadline);
        await tx.$executeRaw`
          UPDATE "CanopyRoom" SET "status"=${next.status},"durationMs"=${selected},"remainingMs"=${next.remainingMs},"deadline"=${deadline}
          WHERE "id"=${id}::uuid`;
        return "ok";
      });
      if (result === "missing") return missing();
      if (result === "stale") return error("The timer has already changed. Try again after it refreshes.",409);
      return respond({room:await memberRoom(prisma,id,userId)});
    }
    return error("That action isn’t available.",400);
  } catch { return error("Couldn’t save to Canopy. Try again in a moment.",503); }
}
