import Link from "next/link";
import { gcseSubjects, slugify } from "@/lib/subjects";

export function LevelSubjectsMenu({
  levelHref,
  levelLabel,
}: {
  levelHref: string;
  levelLabel: string;
}) {
  return (
    <div className="grid max-h-96 w-[36rem] grid-cols-3 gap-x-2 gap-y-0.5 overflow-y-auto">
      {gcseSubjects.map((subject) => (
        <Link
          key={subject}
          href={`${levelHref}/${slugify(subject)}`}
          className="rounded-md px-2 py-1.5 text-sm text-secondary hover:bg-white/5 hover:text-foreground transition-colors"
        >
          {subject}
        </Link>
      ))}
      <Link
        href={levelHref}
        className="col-span-3 mt-1 rounded-md border-t border-white/10 px-2 pt-2 text-sm font-semibold text-accent hover:text-accent/80"
      >
        View all {levelLabel} subjects →
      </Link>
    </div>
  );
}
