import { ExamBoardPopover } from "./ExamBoardPopover";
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
      <ExamBoardPopover key={`${board}${suffix}`}>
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
      </ExamBoardPopover>
    </nav>
  );
}
