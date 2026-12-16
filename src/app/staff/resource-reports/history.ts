import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type Reader = Pick<Prisma.TransactionClient, "$queryRaw">;
type Writer = Pick<Prisma.TransactionClient, "$executeRaw">;
type PaperTarget = { level: string; subject: string; board: string; paperHash: string };
type Target = PaperTarget & { field: string };
export type HistoryEntry = { id: string; field: string; beforeUrl: string | null; afterUrl: string | null; operation: string; createdAt: Date };

export async function resourceHistoryInstalled(db: Reader) {
  const rows = await db.$queryRaw<{ installed: boolean }[]>`SELECT to_regclass('"ResourceLinkHistory"') IS NOT NULL AS installed`;
  return rows[0]?.installed === true;
}

export function resourceHistory(db: Reader, target: PaperTarget) {
  return db.$queryRaw<HistoryEntry[]>`
    SELECT id::text AS id, field, "beforeUrl", "afterUrl", operation, "createdAt"
    FROM (
      SELECT *, row_number() OVER (PARTITION BY field ORDER BY id DESC) AS position
      FROM "ResourceLinkHistory"
      WHERE level=${target.level} AND subject=${target.subject} AND board=${target.board} AND "paperHash"=${target.paperHash}
    ) AS matching WHERE position <= 10 ORDER BY matching.id DESC`;
}

export async function loadResourceHistory(target: PaperTarget) {
  if (!await resourceHistoryInstalled(prisma)) return undefined;
  return resourceHistory(prisma, target);
}

export function appendResourceHistory(db: Writer, target: Target, values: {
  before: string | null; after: string | null; operation: "publish" | "restore" | "undo"; reportId: string; userId: string;
}) {
  return db.$executeRaw`
    INSERT INTO "ResourceLinkHistory" (level,subject,board,"paperHash",field,"beforeUrl","afterUrl",operation,"reportId","changedBy")
    VALUES (${target.level},${target.subject},${target.board},${target.paperHash},${target.field},
      ${values.before},${values.after},${values.operation},${values.reportId},${values.userId})`;
}
