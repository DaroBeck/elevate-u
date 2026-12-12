"use client";

import { ArrowLeftRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import type { ExamBoard } from "@/lib/subjects";

type Props = {
  root: string;
  qualification: string;
  subjectName: string;
  currentBoard: ExamBoard;
  alternatives: ExamBoard[];
  resourceSections: string[];
};

export function ExamBoardSwitcher({
  root, qualification, subjectName, currentBoard, alternatives, resourceSections,
}: Props) {
  const selectedResource = useSelectedLayoutSegment();
  const suffix = selectedResource && resourceSections.includes(selectedResource) ? `/${selectedResource}` : "";

  return (
    <nav aria-label="Exam-board switcher" className="mx-auto w-full max-w-5xl px-4 pb-12 sm:px-6">
      <details key={`${currentBoard.code}${suffix}`} className="group rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-5 [&::-webkit-details-marker]:hidden">
          <ArrowLeftRight aria-hidden="true" className="size-4 shrink-0 text-accent" />
          <span>Switch exam board</span>
          <span className="ml-auto text-right text-xs font-normal text-secondary">{currentBoard.name}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-secondary transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <div className="border-t border-[var(--surface-border)] px-4 pb-4 pt-3 sm:px-5">
          <p className="text-sm text-secondary">Other boards for {qualification} {subjectName}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {alternatives.map(board => (
              <li key={board.code}>
                <Link
                  href={`${root}/${board.code}${suffix}`}
                  prefetch={false}
                  className="inline-flex min-h-11 items-center rounded-lg border border-[var(--surface-border)] px-3 py-2 text-sm font-medium text-accent hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {board.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </nav>
  );
}
