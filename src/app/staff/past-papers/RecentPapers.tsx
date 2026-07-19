import Link from "next/link";

export type RecentPaper = {
  id: string;
  level: string;
  subjectSlug: string;
  boardCode: string;
  year: number;
  group: string;
  title: string;
  isPublished: boolean;
  updatedAt: Date;
};

// Deterministic YYYY-MM-DD (avoids server/client locale hydration mismatch).
function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function RecentPapers({ papers }: { papers: RecentPaper[] }) {
  if (papers.length === 0) return null;

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-secondary">
        Recently added / edited
      </h2>
      <ul className="mt-3 divide-y divide-white/5">
        {papers.map((p) => (
          <li key={p.id}>
            <Link
              href={`/staff/past-papers?level=${p.level}&subject=${p.subjectSlug}&board=${p.boardCode}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-white/5"
            >
              <span className="min-w-0">
                <span className="font-medium text-foreground">{p.title}</span>
                <span className="text-secondary">
                  {" "}
                  — {p.year} · {p.group}
                </span>
                <span className="block text-xs text-secondary/80">
                  {p.level} · {p.subjectSlug} · {p.boardCode}
                </span>
              </span>
              <span className="flex items-center gap-2 whitespace-nowrap">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    p.isPublished
                      ? "bg-accent/15 text-accent"
                      : "bg-gold/15 text-gold"
                  }`}
                >
                  {p.isPublished ? "Published" : "Draft"}
                </span>
                <span className="text-xs text-secondary/80">
                  {isoDay(p.updatedAt)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
