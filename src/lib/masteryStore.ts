import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk";
import { parseMasteryTopics, type Mastery } from "@/lib/mastery";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export async function getDisplayMastery(
  level: string,
  subjectSlug: string,
  boardCode: string,
): Promise<Mastery> {
  if (!isDatabaseConfigured) return { topics: [] };
  try {
    const row = await prisma.masterySet.findUnique({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
    });
    return { topics: parseMasteryTopics(row?.topics) };
  } catch {
    return { topics: [] };
  }
}

// Question ids this user has answered correctly for a subject (for mastery %).
export async function getUserCorrectQuestionIds(
  userId: string | null,
  level: string,
  subjectSlug: string,
  boardCode: string,
): Promise<string[]> {
  if (!userId || !isDatabaseConfigured) return [];
  try {
    const rows = await prisma.masteryAnswer.findMany({
      where: { userId, level, subjectSlug, boardCode, correct: true },
      select: { questionId: true },
    });
    return rows.map((r) => r.questionId);
  } catch {
    return [];
  }
}

// The user's total XP (all-time) and this week's XP (answers + adjustments).
export async function getUserXp(
  userId: string | null,
): Promise<{ total: number; weekly: number }> {
  if (!userId || !isDatabaseConfigured) return { total: 0, weekly: 0 };
  try {
    const week = { gte: startOfWeek() };
    const [all, wk, adjAll, adjWk] = await Promise.all([
      prisma.masteryAnswer.aggregate({ where: { userId, correct: true }, _sum: { xp: true } }),
      prisma.masteryAnswer.aggregate({ where: { userId, correct: true, createdAt: week }, _sum: { xp: true } }),
      prisma.xpAdjustment.aggregate({ where: { userId }, _sum: { amount: true } }),
      prisma.xpAdjustment.aggregate({ where: { userId, createdAt: week }, _sum: { amount: true } }),
    ]);
    return {
      total: (all._sum.xp ?? 0) + (adjAll._sum.amount ?? 0),
      weekly: (wk._sum.xp ?? 0) + (adjWk._sum.amount ?? 0),
    };
  } catch {
    return { total: 0, weekly: 0 };
  }
}

export type LeaderboardRow = { userId: string; name: string; xp: number };

// Monday 00:00 UTC of the current week.
export function startOfWeek(): Date {
  const now = new Date();
  const day = (now.getUTCDay() + 6) % 7; // 0 = Monday
  const d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  d.setUTCDate(d.getUTCDate() - day);
  return d;
}

export async function getLeaderboard(opts: {
  timeframe: "weekly" | "all-time";
  subjectSlug?: string;
  limit?: number;
}): Promise<LeaderboardRow[]> {
  if (!isDatabaseConfigured) return [];
  const { timeframe, subjectSlug, limit = 20 } = opts;
  const dateFilter = timeframe === "weekly" ? { createdAt: { gte: startOfWeek() } } : {};
  try {
    const [answers, adjustments] = await Promise.all([
      prisma.masteryAnswer.groupBy({
        by: ["userId"],
        where: { correct: true, ...(subjectSlug ? { subjectSlug } : {}), ...dateFilter },
        _sum: { xp: true },
      }),
      prisma.xpAdjustment.groupBy({
        by: ["userId"],
        // Per-subject leaderboards include only adjustments tagged to it.
        where: { ...(subjectSlug ? { subjectSlug } : {}), ...dateFilter },
        _sum: { amount: true },
      }),
    ]);

    const totals = new Map<string, number>();
    for (const a of answers) totals.set(a.userId, (totals.get(a.userId) ?? 0) + (a._sum.xp ?? 0));
    for (const a of adjustments) totals.set(a.userId, (totals.get(a.userId) ?? 0) + (a._sum.amount ?? 0));

    const ranked = [...totals.entries()]
      .map(([userId, xp]) => ({ userId, xp }))
      .filter((r) => r.xp > 0)
      .sort((a, b) => b.xp - a.xp)
      .slice(0, limit);

    const names = await resolveNames(ranked.map((r) => r.userId));
    return ranked.map((r) => ({ ...r, name: names.get(r.userId) ?? "Student" }));
  } catch {
    return [];
  }
}

export type ActivityRow = {
  id: string;
  kind: "answer" | "adjustment";
  userId: string;
  name: string;
  description: string;
  xp: number;
  createdAt: Date;
};

// Recent XP activity (answers + manual adjustments) for the staff admin log.
export async function getRecentActivity(limit = 30): Promise<ActivityRow[]> {
  if (!isDatabaseConfigured) return [];
  try {
    const [answers, adjustments] = await Promise.all([
      prisma.masteryAnswer.findMany({ orderBy: { createdAt: "desc" }, take: limit }),
      prisma.xpAdjustment.findMany({ orderBy: { createdAt: "desc" }, take: limit }),
    ]);
    const ids = [...new Set([...answers.map((a) => a.userId), ...adjustments.map((a) => a.userId)])];
    const names = await resolveNames(ids);
    const rows: ActivityRow[] = [
      ...answers.map((a) => ({
        id: a.id,
        kind: "answer" as const,
        userId: a.userId,
        name: names.get(a.userId) ?? "Student",
        description: `${a.correct ? "Correct" : "Attempt"} · ${a.subjectSlug} (${a.boardCode})`,
        xp: a.xp,
        createdAt: a.createdAt,
      })),
      ...adjustments.map((a) => ({
        id: a.id,
        kind: "adjustment" as const,
        userId: a.userId,
        name: names.get(a.userId) ?? "Student",
        description: `Manual adjustment${a.reason ? ` · ${a.reason}` : ""}${a.subjectSlug ? ` (${a.subjectSlug})` : ""}`,
        xp: a.amount,
        createdAt: a.createdAt,
      })),
    ];
    return rows.sort((a, b) => +b.createdAt - +a.createdAt).slice(0, limit);
  } catch {
    return [];
  }
}

// Resolve an email address to a Clerk user id + display name.
export async function findUserByEmail(
  email: string,
): Promise<{ id: string; name: string } | null> {
  if (!isClerkConfigured) return null;
  try {
    const client = await clerkClient();
    const { data } = await client.users.getUserList({ emailAddress: [email], limit: 1 });
    const u = data[0];
    if (!u) return null;
    const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || email;
    return { id: u.id, name };
  } catch {
    return null;
  }
}

async function resolveNames(ids: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0 || !isClerkConfigured) return map;
  try {
    const client = await clerkClient();
    const { data } = await client.users.getUserList({ userId: ids, limit: ids.length });
    for (const u of data) {
      const name =
        [u.firstName, u.lastName].filter(Boolean).join(" ") ||
        u.username ||
        "Student";
      map.set(u.id, name);
    }
  } catch {
    // fall back to "Student"
  }
  return map;
}
