import type { ReactNode } from "react";
import { ExamBoardSwitcher } from "@/components/subjects/ExamBoardSwitcher";
import { examBoardSwitchContext } from "@/lib/examBoardSwitch";
import { contentTypes, gradeBoundariesContentType } from "@/lib/subjectContent";

const resourceSections = [...contentTypes.map(type => type.slug), gradeBoundariesContentType.slug];

export default async function SubjectBoardLayout({ children, params }: {
  children: ReactNode;
  params: Promise<{ level: string; subject: string; board: string }>;
}) {
  const { level, subject, board } = await params;
  const switcher = examBoardSwitchContext(level, subject, board);

  return (
    <>
      {children}
      {switcher && <ExamBoardSwitcher {...switcher} resourceSections={resourceSections} />}
    </>
  );
}
