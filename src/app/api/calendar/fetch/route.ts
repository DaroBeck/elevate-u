import { calendarFeedUrl } from "@/lib/icsImport";

const headers = { "Cache-Control": "private, no-store" };
const maxBytes = 3_000_000;

/** Fetches a calendar's secret iCal address for the browser, which can't read
 *  Google, Apple or Outlook feeds itself (they send no CORS headers). Only
 *  known calendar hosts are fetched, and the address is never stored here. */
export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "bad-request" }, { status: 400, headers }); }
  const input = body && typeof body === "object" && typeof (body as { url?: unknown }).url === "string" ? (body as { url: string }).url : "";
  const url = input.length <= 1000 ? calendarFeedUrl(input) : undefined;
  if (!url) return Response.json({ error: "unsupported" }, { status: 400, headers });
  try {
    const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(9000), headers: { Accept: "text/calendar, text/plain;q=0.8" } });
    // A feed that redirects elsewhere is refused rather than followed to an unknown host.
    if (response.status >= 300 && response.status < 400) {
      const next = calendarFeedUrl(new URL(response.headers.get("location") ?? "", url).href);
      if (!next) return Response.json({ error: "unreachable" }, { status: 502, headers });
      const again = await fetch(next, { redirect: "error", signal: AbortSignal.timeout(9000) });
      return relay(again);
    }
    return relay(response);
  } catch {
    return Response.json({ error: "unreachable" }, { status: 502, headers });
  }
}

async function relay(response: Response) {
  if (!response.ok || !response.body) return Response.json({ error: response.status === 404 ? "not-found" : "unreachable" }, { status: 502, headers });
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) { await reader.cancel(); return Response.json({ error: "too-large" }, { status: 413, headers }); }
    chunks.push(value);
  }
  const text = new TextDecoder().decode(Buffer.concat(chunks));
  if (!/BEGIN:VCALENDAR/i.test(text.slice(0, 2000))) return Response.json({ error: "not-calendar" }, { status: 422, headers });
  return new Response(text, { headers: { ...headers, "Content-Type": "text/calendar; charset=utf-8" } });
}
