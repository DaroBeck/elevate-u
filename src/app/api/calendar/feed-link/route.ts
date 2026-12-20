import { auth } from "@clerk/nextjs/server";
import { accountSyncEnabled } from "@/lib/accountSyncConfig";
import { calendarFeedStoreKey, feedToken, newFeedKey } from "@/lib/calendarFeed";
import { prisma } from "@/lib/prisma";

const headers = { "Cache-Control": "private, no-store" };

async function link(request: Request, reset: boolean) {
  if (!accountSyncEnabled()) return Response.json({ available: false }, { headers });
  const { userId } = await auth();
  if (!userId) return Response.json({ available: false, signIn: true }, { headers });
  try {
    const current = await prisma.userStore.findUnique({ where: { userId_key: { userId, key: calendarFeedStoreKey } } });
    let key = current ? JSON.parse(current.value) as string : "";
    if (reset || !key) {
      key = newFeedKey();
      await prisma.userStore.upsert({
        where: { userId_key: { userId, key: calendarFeedStoreKey } },
        create: { userId, key: calendarFeedStoreKey, value: JSON.stringify(key) }, update: { value: JSON.stringify(key) },
      });
    }
    const token = feedToken(userId, key);
    if (!token) return Response.json({ available: false }, { headers });
    const url = new URL("/api/calendar/feed", request.url);
    url.searchParams.set("t", token);
    return Response.json({ available: true, url: url.href }, { headers });
  } catch {
    return Response.json({ available: false }, { headers });
  }
}

/** The signed-in student's private feed address. */
export async function GET(request: Request) { return link(request, false); }
/** A new address; the old one stops working. */
export async function POST(request: Request) { return link(request, true); }
