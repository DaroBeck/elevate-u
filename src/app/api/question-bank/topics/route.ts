import type { NextRequest } from "next/server";
import { bankTopicMap } from "@/lib/questionBankTopics";

/** ?course=/a-level/biology/ocr-a: the bank's question ids → topic tags, and the
 *  tags' titles. The Student Hub joins it with the student's marks in the browser. */
export async function GET(request: NextRequest) {
  const map = bankTopicMap(request.nextUrl.searchParams.get("course") ?? "");
  if (!map) return Response.json({ error: "Unknown course" }, { status: 404 });
  return Response.json(await map, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
