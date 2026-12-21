import "server-only";

import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { resourceUsagePath, resourceUsageWindow } from "@/lib/resourceUsagePath";

export const nativeResourceUsageEnabled = () =>
  isDatabaseConfigured && process.env.STAFF_REPAIR_COUNT_VIEWS === "1";

export async function incrementResourceUsage(path: string, now = new Date()) {
  if (!nativeResourceUsageEnabled() || !resourceUsagePath(path)) return false;
  const { through } = resourceUsageWindow(now);
  await prisma.$executeRaw`
    INSERT INTO "ResourceUsageDaily" ("path", "day", "views") VALUES (${path}, CAST(${through} AS date), 1)
    ON CONFLICT ("path", "day") DO UPDATE
    SET "views" = "ResourceUsageDaily"."views" + 1
  `;
  return true;
}

export async function readNativeResourceUsage(now = new Date()) {
  if (!nativeResourceUsageEnabled()) return null;
  const { from, through } = resourceUsageWindow(now);
  try {
    const rows = await prisma.$queryRaw<{ path: string; total: bigint }[]>`
      SELECT "path", CAST(SUM("views") AS bigint) AS "total"
      FROM "ResourceUsageDaily"
      WHERE "day" BETWEEN CAST(${from} AS date) AND CAST(${through} AS date)
      GROUP BY "path"
    `;
    const views = new Map<string, number>();
    for (const { path, total } of rows) {
      const key = resourceUsagePath(path);
      const count = Number(total);
      if (key && Number.isSafeInteger(count) && count >= 0) views.set(key, count);
    }
    return views.size ? { from, through, views } : null;
  } catch {
    // A database may be available while the optional SQL patch is not applied.
    return null;
  }
}
