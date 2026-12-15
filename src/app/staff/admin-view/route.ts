import { NextResponse, type NextRequest } from "next/server";
import { getStaffActor } from "@/lib/staffAdminMode.server";
import { staffAdminModeCookie } from "@/lib/staffAdminMode";
import { canAccessStaffResources } from "@/lib/roles";

export async function POST(request: NextRequest) {
  const result = (status: number) => new NextResponse(null, { status, headers: { "Cache-Control": "private, no-store" } });
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || !["https://" + host, "http://" + host].includes(origin) ||
      request.headers.get("sec-fetch-site") === "cross-site") return result(403);

  const entering = (await request.text()) === "enter";
  const actor = entering ? await getStaffActor() : null;
  if (entering && (!actor || !canAccessStaffResources(actor.role))) return result(403);

  const response = result(204);
  response.cookies.set(staffAdminModeCookie, actor?.id ?? "", {
    httpOnly: true, secure: origin.startsWith("https:"), sameSite: "strict", path: "/staff",
    maxAge: entering ? 60 * 60 * 2 : 0,
  });
  return response;
}
