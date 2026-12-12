import { examBoardsFor, levelLabels, resolveSubjectForLevel, slugify, type Level } from "./subjects";

export function examBoardSwitchContext(level: string, subject: string, board: string) {
  // IB uses the board segment for SL/HL, not for competing exam boards.
  if (!Object.prototype.hasOwnProperty.call(levelLabels, level) || level === "ib" || level === "ap") {
    return null;
  }

  const qualification = level as Level;
  const subjectName = resolveSubjectForLevel(qualification, subject);
  if (!subjectName) return null;

  const boards = examBoardsFor(qualification, subjectName);
  const currentBoard = boards.find(option => option.code === board);
  const alternatives = boards.filter(option => option.code !== board);
  if (!currentBoard || alternatives.length === 0) return null;

  return {
    root: `/${qualification}/${slugify(subjectName)}`,
    qualification: levelLabels[qualification],
    subjectName,
    currentBoard,
    alternatives,
  };
}
