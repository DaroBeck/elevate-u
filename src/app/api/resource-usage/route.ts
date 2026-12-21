import type { NextRequest } from "next/server";
import { incrementResourceUsage, nativeResourceUsageEnabled } from "@/lib/resourceUsage.server";
import { resourceUsagePath } from "@/lib/resourceUsagePath";
import { examBoardsFor, resolveSubjectForLevel, slugify, type Level } from "@/lib/subjects";

const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: NextRequest) {
  if (!nativeResourceUsageEnabled()) return reply(404);
  if (request.headers.get("sec-fetch-site") !== "same-origin" ||
    request.headers.get("origin") !== request.nextUrl.origin) return reply(403);
  if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return reply(204);
  const path = resourceUsagePath(request.headers.get("x-elevateu-resource-path"));
  if (!path) return reply(400);
  const [, level, slug, board] = path.split("/");
  const subject = resolveSubjectForLevel(level as Level, slug);
  if (!subject || slugify(subject) !== slug || !examBoardsFor(level as Level, subject).some(item => item.code === board)) return reply(404);
  try {
    return reply(await incrementResourceUsage(path) ? 204 : 404);
  } catch {
    return reply(503);
  }
}
