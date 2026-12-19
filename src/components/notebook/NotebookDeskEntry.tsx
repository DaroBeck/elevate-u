"use client";

import { useMemo, type ReactNode } from "react";
import { useStudy } from "@/components/study/studyStorage";
import type { StudySubject } from "@/lib/studyWorkspace";
import { MyNotebook } from "./MyNotebook";

export function NotebookDeskEntry({scope, accountSubjects, initialNoteId, source, attachmentLink, revisionReader, revisionCourse, captureMode}:{
  scope:string;
  accountSubjects:readonly StudySubject[];
  initialNoteId?:string;
  source?:{href:string;title:string};
  attachmentLink?:boolean;
  revisionReader?:ReactNode;
  revisionCourse?:string;
  captureMode?:string;
}){
  const local=useStudy().subjects;
  const subjects=useMemo(()=>[...new Map([...accountSubjects,...local].map(subject=>[subject.path,subject])).values()],[accountSubjects,local]);
  return <MyNotebook key={scope} scope={scope} subjects={subjects} initialNoteId={initialNoteId} source={source}
    attachmentLink={attachmentLink} revisionReader={revisionReader} revisionCourse={revisionCourse} captureMode={captureMode}/>;
}
