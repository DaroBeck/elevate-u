import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { MAX_KEYS, isSyncedKey, parsePush, type SyncResult } from "@/lib/accountSync";

const headers = { "Cache-Control": "private, no-store" };
const off = () => Response.json({ enabled: false }, { headers });

async function signedIn() {
  if (!isClerkConfigured || !isDatabaseConfigured) return;
  const { userId } = await auth();
  return userId ?? undefined;
}

/** Everything saved to the signed-in student's account. */
export async function GET() {
  const userId = await signedIn();
  if (!userId) return off();
  try {
    const rows = await prisma.userStore.findMany({ where: { userId }, select: { key: true, value: true, updatedAt: true } });
    return Response.json({
      enabled: true,
      items: rows.filter(r => isSyncedKey(r.key, userId)).map(r => ({ key: r.key, value: r.value, t: +r.updatedAt })),
    }, { headers });
  } catch {
    // No UserStore table yet (prisma/patches/user-store.sql not applied): the browser keeps working alone.
    return off();
  }
}

/** Save changed keys. Each item names the account version it was based on
 *  (`base`); if the account has changed since, nothing is written for that key
 *  and the account's value comes back for the browser to merge and send again. */
export async function POST(request: Request) {
  const userId = await signedIn();
  if (!userId) return off();
  const text = await request.text();
  if (text.length > 1_000_000) return Response.json({ error: "Too large" }, { status: 413, headers });
  let body: unknown;
  try { body = JSON.parse(text); } catch { return Response.json({ error: "Bad request" }, { status: 400, headers }); }
  const items = parsePush(body, userId);
  if (!items) return Response.json({ error: "Bad request" }, { status: 400, headers });
  try {
    const results: SyncResult[] = [];
    let count = await prisma.userStore.count({ where: { userId } });
    for (const { key, value, base } of items) {
      const current = await prisma.userStore.findUnique({ where: { userId_key: { userId, key } } });
      if (current && +current.updatedAt > base) {
        results.push({ key, t: +current.updatedAt, conflict: { value: current.value } });
      } else if (value === null) {
        if (current) { await prisma.userStore.delete({ where: { userId_key: { userId, key } } }); count--; }
        results.push({ key, t: 0 });
      } else if (!current && count >= MAX_KEYS) {
        results.push({ key, t: base, full: true });
      } else {
        const row = await prisma.userStore.upsert({
          where: { userId_key: { userId, key } },
          create: { userId, key, value }, update: { value },
          select: { updatedAt: true },
        });
        if (!current) count++;
        results.push({ key, t: +row.updatedAt });
      }
    }
    return Response.json({ enabled: true, results }, { headers });
  } catch {
    return off();
  }
}
