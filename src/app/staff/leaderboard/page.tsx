import type { Metadata } from "next";
import Link from "next/link";
import { getLeaderboard, getRecentActivity } from "@/lib/masteryStore";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { AdjustXpForm } from "./AdjustXpForm";
import { ActivityLog } from "./ActivityLog";

export const metadata: Metadata = {
  title: "XP & Leaderboard | ElevateU Staff",
};

export default async function StaffLeaderboardPage() {
  const role = await getStaffRole();
  const [top, activity] = await Promise.all([
    getLeaderboard({ timeframe: "all-time", limit: 10 }),
    getRecentActivity(30),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground">XP &amp; Leaderboard</h1>
      <p className="mt-1 text-sm text-secondary">
        Grant or deduct Subject Mastery XP, and review recent XP activity. The
        public leaderboard lives at{" "}
        <Link href="/leaderboard" className="text-accent hover:underline">
          /leaderboard
        </Link>
        .
      </p>

      {can(role, "edit") && (
        <div className="mt-6">
          <AdjustXpForm />
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-secondary">
            Top students (all-time)
          </h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-white/10">
            {top.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-secondary">
                No XP earned yet.
              </p>
            ) : (
              <ul>
                {top.map((row, i) => (
                  <li
                    key={row.userId}
                    className="flex items-center justify-between gap-3 border-b border-white/5 px-5 py-3 text-sm last:border-0"
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-6 text-center font-semibold text-secondary">
                        {i + 1}
                      </span>
                      <span className="font-medium text-foreground">{row.name}</span>
                    </span>
                    <span className="font-semibold text-accent">{row.xp} XP</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-secondary">
            Recent activity
          </h2>
          <div className="mt-3">
            <ActivityLog rows={activity} canDelete={can(role, "delete")} />
          </div>
        </div>
      </div>
    </div>
  );
}
