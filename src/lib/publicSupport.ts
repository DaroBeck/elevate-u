import { findContentType } from "./subjectContent";
import { examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL, resolveSubjectForLevel, slugify, subjectDisplayLabel, type Level } from "./subjects";

type FieldReader = Pick<FormData, "get">;
export function readSupportField(data: FieldReader, key: string, limit: number, optional = false) {
  const value = data.get(key);
  if (value === null && optional) return "";
  if (typeof value !== "string" || value.length > limit || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) return null;
  return value.trim().replace(/\r\n?/g, "\n");
}

export function parseContactMessage(data: FieldReader) {
  if (data.get("website")) return;
  const name = readSupportField(data, "name", 80, true);
  const email = readSupportField(data, "email", 254);
  const message = readSupportField(data, "message", 2500);
  if (name === null || /[\t\n]/.test(name) || !email || !/^[^\s@<>(),:;"]+@[^\s@<>(),:;"]+\.[^\s@<>(),:;"]+$/.test(email) ||
      !message || message.length < 8) return;
  return { name, email, message };
}

export function publicReportSection(value: unknown) {
  if (typeof value !== "string" || value.length > 40 || !/^[a-z0-9-]+$/.test(value)) return;
  if (value === "specification") return "Specification or syllabus";
  if (value === "overview") return "Course overview";
  return findContentType(value)?.label;
}

export function publicReportCourse(value: unknown) {
  if (typeof value !== "string" || value.length > 175) return;
  const match = /^\/([a-z0-9-]+)\/([a-z0-9-]{1,120})\/([a-z0-9-]{1,40})$/.exec(value);
  if (!match || !Object.hasOwn(levelLabels, match[1])) return;
  const [, level, slug, code] = match;
  const name = resolveSubjectForLevel(level as Level, slug);
  if (!name || name === OTHER_SUBJECTS_LABEL || slugify(name) !== slug) return;
  const board = examBoardsFor(level as Level, name).find(board => board.code === code);
  if (!board) return;
  return { path: value, level: level as Level, subject: slug, board: code,
    label: [levelLabels[level as Level], subjectDisplayLabel(level as Level, name), board.name].join(" · ") };
}
