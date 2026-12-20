import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { isClerkConfigured } from "@/lib/clerk";
import { parseSelections } from "@/lib/onboarding";
import { levelLabels } from "@/lib/subjects";
import { isNotebookId } from "@/lib/notebookContext";
import { PersonalFlashcards } from "@/components/notebook/PersonalFlashcards";

export const metadata: Metadata = { title: "Flashcards | ElevateU" };

export default async function FlashcardsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const user = isClerkConfigured ? await currentUser() : null;
  const params = await searchParams;
  const accountSubjects = parseSelections(user?.publicMetadata?.subjects).map(s=>({path:`/${s.level}/${s.subject}/${s.board}`,name:s.subjectName,level:levelLabels[s.level],board:s.boardName}));
  const exact=(value:unknown)=>typeof value==="string"&&/^[a-zA-Z0-9-]{1,80}$/.test(value)?value:undefined;
  return <PersonalFlashcards scope={user?.id??"visitor"} subjects={accountSubjects} noteId={isNotebookId(params.note)?params.note:undefined}
    mistakeId={exact(params.mistake)} initialCourse={typeof params.course==="string"?params.course:undefined}/>;
}
