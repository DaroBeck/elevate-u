import { createHash, randomBytes, randomUUID } from "node:crypto";
import { auth, clerkClient } from "@clerk/nextjs/server";
import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  canopyDurations, canopyIdPattern, canopyInvitePattern, transitionTimer, visibleTimer,
  type CanopyRoom, type CanopyTimer, type TimerAction,
} from "@/lib/canopy";
import { canopyPreviewEnabled } from "@/lib/canopyConfig";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

type Db = Pick<Prisma.TransactionClient, "$queryRaw" | "$executeRaw">;
type RoomRow = Omit<CanopyTimer,"deadline"> & { id: string; ownerId: string; name: string; durationMs: number; deadline: Date | null };
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const respond = (data: object, status = 200) => NextResponse.json({ ...data, serverTime: Date.now() }, {status, headers: {"Cache-Control":"private, no-store"}});
const error = (message: string, status: number) => respond({error: message}, status);
type CanopySession = { userId: string | null; reason?: string };
async function canopySession(req: Request): Promise<CanopySession> {
  const session = await auth();
  if (session.userId) return {userId:session.userId};
  if (session.sessionStatus === "pending") return {userId:null,reason:"session-pending"};
  if (!req.headers.get("authorization")?.startsWith("Bearer ")) return {userId:null};

  // Recheck the request via Clerk's server SDK if the preview did not carry
  // the middleware's session through. This still verifies the signed token.
  try {
    const origin = new URL(req.url).origin;
    const verified = await (await clerkClient()).authenticateRequest(req, {
      acceptsToken:"session_token",
      authorizedParties:[origin],
    });
    const result = verified.toAuth();
    return { userId: result?.userId ?? null, reason: result?.sessionStatus === "pending" ? "session-pending" : verified.reason ?? undefined };
  } catch {
    return {userId:null,reason:"session-check-unavailable"};
  }
}

function signInRequired(req: Request, reason?: string) {
  const clerkReason = reason ?? req.headers.get("x-clerk-auth-reason") ?? "";
  // Preview support code only: never return request headers, tokens or Clerk's error message.
  const supportCode = /^(?:(?:(?:session-)?token|session|jwk|secret-key|client-uat|dev-browser|active-organization)-[a-z-]{1,80}|unexpected-error)$/.test(clerkReason)
    ? clerkReason : (req.headers.has("authorization") ? "session-rejected" : "session-header-missing");
  const error = supportCode === "session-pending" ? "Finish setting up your ElevateU account to use Canopy." : "Sign in to use Canopy.";
  return respond({error, supportCode},401);
}

const missing = () => error("That room or invite is no longer available.",404);
const canRun = () => canopyPreviewEnabled() && isClerkConfigured && isDatabaseConfigured;
const asTimer = (row: RoomRow): CanopyTimer => ({ status: row.status, remainingMs: row.remainingMs, deadline: row.deadline?.getTime() ?? null });
const isId = (x: unknown): x is string => typeof x === "string" && canopyIdPattern.test(x);
const clockActions: readonly string[] = ["start","pause","resume","finish"];

async function memberRoom(db: Db, id: string, userId: string): Promise<CanopyRoom | null> {
  const [row] = await db.$queryRaw<RoomRow[]>`
    SELECT r.* FROM "CanopyRoom" r JOIN "CanopyMember" m ON m."roomId"=r."id"
    WHERE r."id"=${id}::uuid AND m."userId"=${userId} AND r."expiresAt">now()`;
  if (!row) return null;
  const members = await db.$queryRaw<{seat:number;you:boolean}[]>`
    SELECT "seat", "userId"=${userId} AS "you" FROM "CanopyMember" WHERE "roomId"=${id}::uuid ORDER BY "seat"`;
  return {id: row.id, name: row.name, host: row.ownerId === userId, durationMs: row.durationMs, members,
    ...visibleTimer(asTimer(row), Date.now())};
}

export async function GET(req: Request) {
  if (!canRun()) return error("Canopy is unavailable on this deployment.",503);
  const {userId,reason} = await canopySession(req);
  if (!userId) return signInRequired(req, reason);
  const id = new URL(req.url).searchParams.get("room");
  try {
    if (id !== null) {
      if (!isId(id)) return missing();
      const room = await memberRoom(prisma, id, userId);
      return room ? respond({room}) : missing();
    }
    const rows = await prisma.$queryRaw<RoomRow[]>`
      SELECT r.* FROM "CanopyRoom" r JOIN "CanopyMember" m ON m."roomId"=r."id"
      WHERE m."userId"=${userId} AND r."expiresAt">now() ORDER BY "expiresAt" DESC LIMIT 16`;
    return respond({rooms:rows.map(row=>({id:row.id, name:row.name, status:visibleTimer(asTimer(row),Date.now()).status}))});
  } catch { return error("Couldn’t load Canopy. Try again in a moment.",503); }
}

export async function POST(req: Request) {
  if (!canRun()) return error("Canopy is unavailable on this deployment.",503);
  const url = new URL(req.url);
  if (req.headers.get("origin") !== url.origin || !req.headers.get("content-type")?.startsWith("application/json")) {
    return error("Use Canopy from ElevateU.",403);
  }
  const {userId,reason} = await canopySession(req);
  if (!userId) return signInRequired(req, reason);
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
    if (action === "create") {
      const name = typeof payload.name === "string" ? payload.name.trim().replace(/\s+/g," ") : "";
      if (name.length < 2 || name.length > 48 || !canopyDurations.some(n=>n===minutes)) return error("Use a room name of 2–48 characters and pick a timer.",400);
      const duration = Number(minutes) * 60000;
      const roomId = randomUUID();
      const token = randomBytes(12).toString("hex");
      const permitted = await prisma.$transaction(async tx=>{
        const lock = `canopy-create:${userId}`;
        await tx.$queryRaw`SELECT true AS locked FROM pg_advisory_xact_lock(hashtextextended(${lock},0))`;
        const [limit] = await tx.$queryRaw<{n:number}[]>`SELECT count(*)::integer AS n FROM "CanopyRoom" WHERE "ownerId"=${userId} AND "expiresAt">now()`;
        if (limit.n >= 8) return false;
        await tx.$executeRaw`
          INSERT INTO "CanopyRoom" ("id","ownerId","name","inviteHash","expiresAt","durationMs","remainingMs","status")
          VALUES (${roomId}::uuid,${userId},${name},${hash(token)},now()+interval '7 days',${duration},${duration},'ready')`;
        await tx.$executeRaw`INSERT INTO "CanopyMember" ("roomId","userId","seat") VALUES (${roomId}::uuid,${userId},1)`;
        return true;
      });
      if (!permitted) return error("You already have eight rooms. Rooms expire seven days after you create them.",429);
      return respond({room:await memberRoom(prisma,roomId,userId), code:token},201);
    }
    if (action === "join") {
      const token = typeof code === "string" ? code.trim().toLowerCase() : "";
      if (!canopyInvitePattern.test(token)) return missing();
      const result = await prisma.$transaction(async tx=>{
        const [row] = await tx.$queryRaw<RoomRow[]>`SELECT * FROM "CanopyRoom" WHERE "inviteHash"=${hash(token)} AND "expiresAt">now() FOR UPDATE`;
        if (!row) return null;
        const members = await tx.$queryRaw<{userId:string;seat:number}[]>`SELECT "userId", "seat" FROM "CanopyMember" WHERE "roomId"=${row.id}::uuid ORDER BY "seat"`;
        if (members.some(m=>m.userId === userId)) return row.id;
        if (visibleTimer(asTimer(row),Date.now()).status === "finished") return null;
        if (members.length >= 8) return "full";
        await tx.$executeRaw`INSERT INTO "CanopyMember" ("roomId","userId","seat") VALUES (${row.id}::uuid,${userId},${members.length+1})`;
        return row.id;
      });
      if (!result) return missing();
      if (result === "full") return error("This room already has eight people.",409);
      return respond({room:await memberRoom(prisma,result,userId)});
    }
    if (action === "new-invite" && isId(id)) {
      const token = randomBytes(12).toString("hex");
      const changed = await prisma.$executeRaw`
        UPDATE "CanopyRoom" SET "inviteHash"=${hash(token)}
        WHERE "id"=${id}::uuid AND "ownerId"=${userId} AND "expiresAt">now()
          AND "status"<>'finished' AND ("deadline" IS NULL OR "deadline">now())`;
      return changed ? respond({code:token}) : missing();
    }
    if (typeof action === "string" && clockActions.includes(action) && isId(id)) {
      const result = await prisma.$transaction(async tx=>{
        const [row] = await tx.$queryRaw<RoomRow[]>`SELECT * FROM "CanopyRoom" WHERE "id"=${id}::uuid AND "ownerId"=${userId} AND "expiresAt">now() FOR UPDATE`;
        if (!row) return "missing";
        const next = transitionTimer(asTimer(row),action as TimerAction,Date.now());
        if (!next) return "stale";
        const deadline = next.deadline === null ? null : new Date(next.deadline);
        await tx.$executeRaw`
          UPDATE "CanopyRoom" SET "status"=${next.status},"remainingMs"=${next.remainingMs},"deadline"=${deadline}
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
