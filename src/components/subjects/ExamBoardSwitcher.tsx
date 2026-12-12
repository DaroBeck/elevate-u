import { ArrowLeftRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { examBoardSwitchContext } from "@/lib/examBoardSwitch";

export function ExamBoardSwitcher({ level, subject, board, section }: {
  level: string; subject: string; board: string; section?: string;
}) {
  const context = examBoardSwitchContext(level, subject, board);
  if (!context) return null;
  const { root, qualification, subjectName, alternatives } = context;
  const suffix = section ? `/${section}` : "";

  return (
    <nav aria-label="Exam-board switcher" className="shrink-0">
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 text-sm font-semibold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
          <ArrowLeftRight aria-hidden="true" className="size-4 text-accent" />
          <span>Switch exam board</span>
          <ChevronDown aria-hidden="true" className="size-4 text-secondary group-open:rotate-180" />
        </summary>
        <div className="absolute left-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 shadow-lg sm:left-auto sm:right-0">
          <p className="px-2 pb-2 text-xs text-secondary">Other boards for {qualification} {subjectName}</p>
          <ul className="grid gap-1">
            {alternatives.map(option => (
              <li key={option.code}>
                <Link href={`${root}/${option.code}${suffix}`} prefetch={false}
                  className="flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-accent hover:bg-[var(--surface-hover)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                  {option.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </nav>
  );
}
