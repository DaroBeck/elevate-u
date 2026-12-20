import { notebookRevisionCoursePath, notebookRevisionItemId } from "./notebookRevisionReference";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, slugify, type Level } from "./subjects";
import { noteVariantKey, type NoteVariant } from "./noteVariants";
import { flattenSubtopics, noteIndicesForChoice, revisionReaderData, type RevisionNotes } from "./revisionNotes";
import { resourceChapters } from "./resourceChapters";
import type { MembershipTier } from "./membership";
import type { SubjectDefaultOptions } from "./studySubjectDefaults";

export function resolveNotebookRevisionCourse(input: unknown) {
  const path = notebookRevisionCoursePath(input);
  if (!path) return;
  const [, levelSlug, subjectSlug, boardCode] = path.split("/");
  if (!Object.hasOwn(levelLabels, levelSlug)) return;
  const level = levelSlug as Level;
  const subject = resolveSubjectForLevel(level, subjectSlug);
  if (!subject || slugify(subject) !== subjectSlug) return;
  const board = examBoardsFor(level, subject).find(option => option.code === boardCode);
  if (!board) return;
  return { level, subjectSlug, boardCode, studySubject: { path, level: levelLabels[level], name: subject, board: board.name } };
}

export function notebookRevisionReadingProps(notes: RevisionNotes, tier: MembershipTier, options: SubjectDefaultOptions) {
  // Use the shared member projection, not the DB record: it never includes original URLs or storage keys.
  const reader = revisionReaderData(notes, tier);
  const itemIds = flattenSubtopics(notes).map(({ topic, sub }) => notebookRevisionItemId(topic.id + "/" + sub.id) ?? "");
  const formats = options.formats.length ? options.formats : [undefined];
  const tiers = options.tiers.length ? options.tiers : [undefined];
  const views = Object.fromEntries(formats.flatMap(format => tiers.map(tier => {
    const choice: NoteVariant = { format, tier };
    const indices = noteIndicesForChoice(notes, choice);
    return [noteVariantKey(choice), { indices, sections: resourceChapters([], notes, new Set(indices)) }] as const;
  })));
  return { reader, itemIds, views, options };
}
