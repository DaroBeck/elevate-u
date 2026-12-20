import { accountSyncEnabled } from "@/lib/accountSyncConfig";
import { calendarFeedStoreKey, readFeedToken, validTimeZone } from "@/lib/calendarFeed";
import { exportHubCalendar } from "@/lib/hubCalendarExport";
import { plannerStorageKey } from "@/lib/plannedStudy";
import { prisma } from "@/lib/prisma";
import { parsePlanner } from "@/lib/studyPlanner";

/** A student's study plan as a live iCalendar feed that Google Calendar,
 *  Apple Calendar and Outlook check for changes. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const owner = readFeedToken(params.get("t") ?? "");
  if (!owner || !accountSyncEnabled()) return new Response("Not found", { status: 404 });
  const zone = validTimeZone(params.get("tz"));
  try {
    const rows = await prisma.userStore.findMany({
      where: { userId: owner.userId, key: { in: [calendarFeedStoreKey, plannerStorageKey(owner.userId)] } },
      select: { key: true, value: true },
    });
    if (rows.find(r => r.key === calendarFeedStoreKey)?.value !== JSON.stringify(owner.key)) return new Response("Not found", { status: 404 });
    const plan = parsePlanner(rows.find(r => r.key === plannerStorageKey(owner.userId))?.value ?? "[]");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const { ics } = exportHubCalendar({ scope: "plan", exams: [], plan, today, localZone: zone });
    const named = ics.replace("BEGIN:VCALENDAR\r\n", "BEGIN:VCALENDAR\r\nX-WR-CALNAME:ElevateU study plan\r\nX-PUBLISHED-TTL:PT1H\r\nREFRESH-INTERVAL;VALUE=DURATION:PT1H\r\n");
    return new Response(named, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=900" } });
  } catch {
    return new Response("Not available", { status: 503 });
  }
}
