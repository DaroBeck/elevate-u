import { Trophy } from "lucide-react";
import Link from "next/link";
import { StudyLeaguePanel } from "@/components/rewards/StudyLeaguePanel";
import { isClerkConfigured } from "@/lib/clerk";
import { isPreviewDeployment } from "@/lib/siteDiscovery";
import type { Metadata } from "next";
import { currentUser } from "@clerk/nextjs/server";
import { getLeaderboard } from "@/lib/masteryStore";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { LeaderboardControls } from "./LeaderboardControls";

export const metadata: Metadata = { title: "Leaderboard | ElevateU" };

const MEDALS = ["🥇", "🥈", "🥉"];

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ timeframe?: string; subject?: string; board?:string }>;
}) {
  const sp = await searchParams;
  const study = sp.board === "study";
  const tabs = <nav aria-label="Leaderboard boards" className="mt-5 mb-5 flex flex-wrap gap-2">{[["/leaderboard","Subject Mastery",!study],["/leaderboard?board=study","Study World",study]].map(([href,label,active])=><Link key={String(href)} href={String(href)} aria-current={active?"page":undefined} className={`rounded-full border border-[var(--surface-border)] px-4 py-3 text-sm font-semibold ${active?"bg-[var(--site-action)] text-white":"text-secondary"}`}>{label}</Link>)}</nav>;
  // eslint-disable-next-line react-hooks/purity -- timestamp comes from the server request
  if(study)return <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14"><h1 className="flex items-center gap-3 text-3xl font-bold"><Trophy className="text-gold size-8"/>Leaderboard</h1>{tabs}<StudyLeaguePanel preview={isPreviewDeployment()} now={Date.now()}/></div>;
  const timeframe = sp.timeframe === "weekly" ? "weekly" : "all-time";
  const subject = (sp.subject ?? "").trim() || undefined;

  let rows: Awaited<ReturnType<typeof getLeaderboard>> = [];
  let subjects: string[] = [];
  if (isDatabaseConfigured) {
    rows = await getLeaderboard({ timeframe, subjectSlug: subject });
    try {
      const distinct = await prisma.masteryAnswer.findMany({
        where: { correct: true },
        distinct: ["subjectSlug"],
        select: { subjectSlug: true },
        take: 100,
      });
      subjects = distinct.map((d) => d.subjectSlug).sort();
    } catch {
      subjects = [];
    }
  }

  const me = isClerkConfigured ? await currentUser() : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <div className="flex items-center gap-3">
        <Trophy className="size-8 text-gold" aria-hidden="true" />
        <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Leaderboard
        </h1>
      </div>
      <p className="mt-2 text-sm text-secondary sm:text-base">
        Earn XP by mastering questions in Subject Mastery. Compete globally or by
        subject, this week or all-time.
      </p>

      {tabs}
      <LeaderboardControls subjects={subjects} />

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
        {rows.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-secondary">
            No XP earned yet{subject ? " for this subject" : ""}
            {timeframe === "weekly" ? " this week" : ""} — be the first!
          </p>
        ) : (
          <ul>
            {rows.map((row, i) => {
              const isMe = me?.id === row.userId;
              return (
                <li
                  key={row.userId}
                  className={`flex items-center justify-between gap-3 border-b border-white/5 px-5 py-3.5 last:border-0 ${
                    isMe ? "bg-accent/10" : ""
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="w-7 text-center text-sm font-semibold text-secondary">
                      {i < 3 ? MEDALS[i] : i + 1}
                    </span>
                    <span className="font-medium text-foreground">
                      {row.name}
                      {isMe && (
                        <span className="ml-2 text-xs font-normal text-accent">
                          you
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="font-semibold text-accent">{row.xp} XP</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
