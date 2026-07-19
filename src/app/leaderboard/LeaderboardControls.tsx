"use client";

import { useRouter, useSearchParams } from "next/navigation";

function prettify(slug: string) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function LeaderboardControls({ subjects }: { subjects: string[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const timeframe = params.get("timeframe") === "weekly" ? "weekly" : "all-time";
  const subject = params.get("subject") ?? "";

  function update(next: { timeframe?: string; subject?: string }) {
    const sp = new URLSearchParams(params.toString());
    if (next.timeframe) sp.set("timeframe", next.timeframe);
    if (next.subject !== undefined) {
      if (next.subject) sp.set("subject", next.subject);
      else sp.delete("subject");
    }
    router.push(`/leaderboard?${sp.toString()}`);
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <div className="inline-flex rounded-full border border-white/15 p-0.5 text-sm">
        {(["all-time", "weekly"] as const).map((tf) => (
          <button
            key={tf}
            type="button"
            onClick={() => update({ timeframe: tf })}
            className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
              timeframe === tf
                ? "bg-accent text-primary"
                : "text-secondary hover:text-foreground"
            }`}
          >
            {tf === "all-time" ? "All-time" : "This week"}
          </button>
        ))}
      </div>

      <select
        value={subject}
        onChange={(e) => update({ subject: e.target.value })}
        className="rounded-full border border-white/15 bg-primary px-4 py-1.5 text-sm text-foreground"
        aria-label="Leaderboard scope"
      >
        <option value="">Global (all subjects)</option>
        {subjects.map((s) => (
          <option key={s} value={s}>
            {prettify(s)}
          </option>
        ))}
      </select>
    </div>
  );
}
