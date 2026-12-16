import { comparisonFor, searchExactCodes } from "@/lib/discoveryCatalogue";
import { discoveryCode } from "@/lib/discoveryCode";
import { levelLabels, type Level } from "@/lib/subjects";
import type { NextRequest } from "next/server";

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const options = {headers:{"Cache-Control":"public, max-age=300, stale-while-revalidate=300"}};
  const code = params.get("code");
  if (code !== null) {
    if (!discoveryCode(code)) return Response.json([], {status:400});
    return Response.json(searchExactCodes(code), options);
  }
  const level = params.get("level"), subject = params.get("subject");
  if (!level || !Object.hasOwn(levelLabels,level) || !subject || !/^[a-z0-9-]{1,120}$/.test(subject))
    return Response.json([], {status:400});
  return Response.json(comparisonFor(level as Level,subject),options);
}
