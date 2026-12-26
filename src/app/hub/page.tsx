import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { NotebookDeskEntry } from "@/components/notebook/NotebookDeskEntry";
import { NotebookRevisionReader } from "@/components/notebook/NotebookRevisionReader";
import { notebookRevisionCoursePath } from "@/lib/notebookRevisionReference";
import { StudentHub } from "@/components/hub/StudentHub";
import { coursePlanIdPattern } from "@/lib/coursePlan";
import { canopyIdPattern } from "@/lib/canopy";
import { canopyEnabled } from "@/lib/canopyConfig";
import { revisionDuelsEnabled } from "@/lib/revisionDuelsConfig";
import { isClerkConfigured } from "@/lib/clerk";
import { isNotebookId, notebookSource } from "@/lib/notebookContext";
import { parseSelections, subjectChangeStatus } from "@/lib/onboarding";
import { levelLabels } from "@/lib/subjects";
import "./student-hub.css";

export const metadata: Metadata = { title: { absolute: "My Desk | ElevateU" } };

export default async function HubPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  // Guests can use browser-only study tools even if account sign-in is unavailable.
  // Account choices are read only from the authenticated request.
  const user = isClerkConfigured ? await currentUser() : null;

  const params = await searchParams;
  const realCanopy=canopyEnabled();
  const isPreview=process.env.VERCEL_ENV==="preview" ||
    (process.env.NODE_ENV!=="production" && process.env.CANOPY_DEMO==="1");
  // A demo route never turns on Clerk, the group APIs or a production database.
  const canopyDemo=isPreview && (params.demo==="canopy" || !realCanopy);
  const selectedDay = typeof params.day === "string" && /^20\d{2}-\d{2}-\d{2}$/.test(params.day) ? params.day : undefined;
  const selectedDate = selectedDay ? new Date(selectedDay + "T12:00:00Z") : undefined;
  const initialDay = selectedDate && Number.isFinite(+selectedDate) && selectedDate.toISOString().slice(0,10) === selectedDay ? selectedDay : undefined;
  const accountSubjects = parseSelections(user?.publicMetadata?.subjects).map(s => ({
    path: `/${s.level}/${s.subject}/${s.board}`, name: s.subjectName, level: levelLabels[s.level], board: s.boardName,
  }));
  // An uncached server request supplies the same initial timestamp to both renders.
  // eslint-disable-next-line react-hooks/purity
  const serverTime = Date.now();
  const updatedAt = user?.publicMetadata?.subjectsUpdatedAt;
  const status = subjectChangeStatus(typeof updatedAt === "number" ? updatedAt : undefined);
  const referenceCourse=params.view==="notebook"?notebookRevisionCoursePath(params.revisionCourse):undefined;
  return <StudentHub arcadeInitialGame={typeof params.game==="string"?params.game:undefined} duelsAvailable={revisionDuelsEnabled()} studyWorldPreview={isPreview} accountsEnabled={isClerkConfigured} canopyAvailable={realCanopy&&!canopyDemo} canopyDemo={canopyDemo} canopyRoom={typeof params.room === "string" && canopyIdPattern.test(params.room) ? params.room : undefined} userId={user?.id ?? "visitor"} firstName={user?.firstName || user?.username || undefined} accountSubjects={accountSubjects}
    notebookView={params.view==="notebook"?<NotebookDeskEntry scope={user?.id??"visitor"} accountSubjects={accountSubjects}
      initialNoteId={isNotebookId(params.noteId)?params.noteId:undefined}
      attachmentLink={isNotebookId(params.noteId)&&isNotebookId(params.attachment)}
      source={notebookSource(params.source,params.label)}
      captureMode={params.paperCapture==="1"?"paper":params.studyCapture==="1"?"study":undefined}
      revisionCourse={referenceCourse} revisionReader={referenceCourse?<NotebookRevisionReader coursePath={referenceCourse} scope={user?.id??"visitor"}/>:undefined}
    />:undefined}
    view={typeof params.view === "string" ? params.view : undefined} initialDay={initialDay} initialCoursePlan={typeof params.coursePlan==="string"&&coursePlanIdPattern.test(params.coursePlan)?params.coursePlan:undefined} initialReview={typeof params.review==="string"&&/^[a-zA-Z0-9-]{1,80}$/.test(params.review)?params.review:undefined} serverTime={serverTime} accountChangeAt={status.locked ? status.nextChangeAt ?? undefined : undefined} />;
}
