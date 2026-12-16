import "server-only";
import type { Prisma } from "@prisma/client";
import { parseBlocks, type Block } from "@/lib/contentOverview";
import { overviewDiff, overviewVersion } from "@/lib/contentOverviewDiff";

export type OverviewTarget = { level: string; subjectSlug: string; boardCode: string };
type Reader = Pick<Prisma.TransactionClient, "$queryRaw" | "contentOverview">;
type Writer = Pick<Prisma.TransactionClient, "$queryRaw" | "$executeRaw" | "contentOverview">;
type Row = { id: string; updatedAt: Date; blocks: Prisma.JsonValue };
type History = {
  id: string; beforeBlocks: unknown; afterBlocks: unknown; createdAt: Date;
  operation: "publish" | "restore"; restoredRevision: string | null;
};
export type OverviewHistoryItem = Pick<History, "id" | "operation" | "restoredRevision"> & {
  createdAt: string;
  changes: ReturnType<typeof overviewDiff>;
  restoreBlocks: Block[];
};

export function overviewRow(db: Reader, target: OverviewTarget): Promise<Row | null> {
  return db.contentOverview.findUnique({
    where: { level_subjectSlug_boardCode: target },
    select: { id: true, updatedAt: true, blocks: true },
  });
}

export async function overviewHistoryInstalled(db: Reader) {
  const rows = await db.$queryRaw<{ installed: boolean }[]>`SELECT to_regclass('"ContentOverviewHistory"') IS NOT NULL AS installed`;
  return rows[0]?.installed === true;
}

export async function listOverviewHistory(db: Reader, target: OverviewTarget): Promise<OverviewHistoryItem[]> {
  const rows = await db.$queryRaw<History[]>`
    SELECT id::text AS id, "beforeBlocks", "afterBlocks", operation, "restoredRevision"::text AS "restoredRevision", "createdAt"
    FROM "ContentOverviewHistory"
    WHERE level=${target.level} AND "subjectSlug"=${target.subjectSlug} AND "boardCode"=${target.boardCode}
    ORDER BY id DESC LIMIT 15`;
  return rows.map(({ beforeBlocks, afterBlocks, createdAt, ...row }) => ({
    ...row, createdAt: createdAt.toISOString(), changes: overviewDiff(parseBlocks(beforeBlocks), parseBlocks(afterBlocks)),
    restoreBlocks: parseBlocks(beforeBlocks),
  }));
}

export async function writeOverviewRevision(db: Writer, target: OverviewTarget, update: {
  expected: string; userId: string; blocks: Block[];
} & ({ operation: "publish"; requireHistory?: boolean } | { operation: "restore"; revision: string })) {
  // Call inside one Prisma transaction: the compare-and-swap and history insert
  // succeed together. The updatedAt token also protects installs without history.
  const row = await overviewRow(db, target);
  if (overviewVersion(row) !== update.expected) return { status: "stale" } as const;
  const installed = await overviewHistoryInstalled(db);
  if (!installed && (update.operation === "restore" || update.requireHistory)) return { status: "unavailable" } as const;
  let after = update.blocks;
  if (update.operation === "restore") {
    const saved = await db.$queryRaw<{ beforeBlocks: unknown }[]>`
      SELECT "beforeBlocks" FROM "ContentOverviewHistory" WHERE id::text=${update.revision}
      AND level=${target.level} AND "subjectSlug"=${target.subjectSlug} AND "boardCode"=${target.boardCode}`;
    if (!Array.isArray(saved[0]?.beforeBlocks)) return { status: "missing" } as const;
    after = parseBlocks(saved[0].beforeBlocks);
  }
  const before = parseBlocks(row?.blocks);
  if (JSON.stringify(before) === JSON.stringify(after)) return { status: "unchanged" } as const;
  const updatedAt = new Date(Math.max(Date.now(), (row?.updatedAt.getTime() ?? 0) + 1));
  const values = { blocks: after as unknown as Prisma.InputJsonValue, updatedAt, updatedBy: update.userId };
  let id: string;
  if (row) {
    const result = await db.contentOverview.updateMany({ where: { id: row.id, updatedAt: row.updatedAt }, data: values });
    if (result.count !== 1) return { status: "stale" } as const;
    id = row.id;
  } else {
    // A simultaneous first write is rejected by the existing unique constraint.
    const inserted = await db.contentOverview.create({ data: { ...target, ...values }, select: { id: true } });
    id = inserted.id;
  }
  if (installed) {
    await db.$executeRaw`
      INSERT INTO "ContentOverviewHistory" (level,"subjectSlug","boardCode","beforeBlocks","afterBlocks",operation,"restoredRevision","changedBy")
      VALUES (${target.level},${target.subjectSlug},${target.boardCode},${JSON.stringify(before)}::jsonb,
        ${JSON.stringify(after)}::jsonb,${update.operation},${update.operation === "restore" ? update.revision : null}::bigint,${update.userId})`;
  }
  return { status: "saved", version: overviewVersion({ id, updatedAt }), blocks: after, historyRecorded: installed } as const;
}
