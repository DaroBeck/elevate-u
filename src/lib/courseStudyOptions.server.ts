import "server-only";
import { getCourseOverview } from "./courseOverview";
import { mergeCourseStudyOptions } from "./noteVariants";
import { archiveDefaultOptions } from "./paperPractice";
import { getDisplayPastPapers } from "./pastPapersStore";
import { canHaveSubjectDefaults, emptySubjectDefaultOptions } from "./studySubjectDefaults";

export async function getCourseStudyOptions(level: string, subject: string, board: string) {
  const key=[level,subject,board].join("/");
  if (!canHaveSubjectDefaults("/"+key)) return emptySubjectDefaultOptions;
  const archive=await getDisplayPastPapers(level,subject,board);
  return mergeCourseStudyOptions(archiveDefaultOptions(key,archive?.papers ?? []),getCourseOverview(level,subject,board) ?? []);
}
