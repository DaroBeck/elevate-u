import { notFound } from "next/navigation";
import { LearningChecklistView } from "@/components/hub/LearningChecklistView";
import { learningChecklists } from "@/lib/learningChecklist";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";

export const metadata = { title: "Personal Learning Checklist | ElevateU" };
type Params = { level: string; subject: string; board: string };

export default async function LearningChecklistPage({ params }: { params: Promise<Params> }) {
  const { level, subject, board } = await params;
  if (!Object.hasOwn(levelLabels, level)) notFound();
  const validLevel = level as Level;
  const subjectName = resolveSubjectForLevel(validLevel,subject);
  if (!subjectName) notFound();
  const examBoard = examBoardsFor(validLevel,subjectName).find(b=>b.code===board);
  if (!examBoard) notFound();
  const path = `/${level}/${subject}/${board}`;
  return <LearningChecklistView coursePath={path}
    heading={`${levelLabels[validLevel]} ${subjectName} · ${examBoard.name}`}
    outlines={await learningChecklists(level,subject,board)}/>;
}
