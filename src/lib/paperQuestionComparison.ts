import type { NotebookState } from "./notebook";
import { correctionPaperTarget } from "./notebookPaperCorrections";
import { paperQuestionRef, paperQuestionTarget } from "./paperQuestionRetry";
import type { Mistake } from "./studyWorkspace";

type Question = Pick<Mistake, "href" | "question">;
const responseRef = (label: string) => paperQuestionRef(label.replace(/\s+(?:answer|working|response)$/iu, ""));

export function paperQuestionComparison(state: NotebookState, mistake: Question) {
  const target = paperQuestionTarget(mistake);
  const question = paperQuestionRef(mistake.question);
  if (!target || !question) return;
  let labelled: {noteId: string; original: NonNullable<NotebookState["notes"][number]["paperWork"]>["responses"][number]} | undefined;
  for (const note of state.notes.filter(note => note.archivedAt === null && note.paperWork)
    .sort((a, b) => b.updatedAt - a.updatedAt)) {
    if (!note.paperWork || correctionPaperTarget(note.paperWork.source.href)?.href !== target.source) continue;
    const correction = note.paperCorrections?.find(row => paperQuestionRef(row.question) === question);
    const earlier = note.paperWork.responses.find(response => responseRef(response.label) === question);
    if (correction) return {
      noteId: note.id, correction: correction.text,
      original: (correction.responseIndex === undefined ? undefined : note.paperWork.responses[correction.responseIndex]) ?? earlier,
    };
    if (earlier && !labelled) labelled = {noteId: note.id, original: earlier};
  }
  if (labelled) return {...labelled, correction: undefined};
}

/** Return only the exact saved page number for opening the question, not the working. */
export function paperQuestionStartPage(state: NotebookState, mistake: Question) {
  return paperQuestionComparison(state, mistake)?.original?.page;
}
