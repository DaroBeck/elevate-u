"use client";

import { StudySubjectPicker } from "./StudySubjectPicker";
import { useStudy } from "./studyStorage";

export function LibraryCourseBrowser({ userId }: { userId: string }) {
  const { subjects } = useStudy();
  return <StudySubjectPicker inline userId={userId} saved={subjects} />;
}
