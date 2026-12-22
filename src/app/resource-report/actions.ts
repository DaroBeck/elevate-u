"use server";

import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import { findContentType } from "@/lib/subjectContent";
import { archivePaperHash } from "@/lib/paperLinkOverrides";
import { validPaperDocument } from "@/lib/resourceInbox";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";

export type ResourceReportTarget = { level: string; subject: string; board: string; section?: string; paperKey?: string; questionId?: string; cropKey?: string; cropKind?: "stem" | "question" | "scheme" };
export type ResourceReportResult = { ok: true } | { ok: false; error: string } | null;

const routePart = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const safe = (value: unknown, limit: number): value is string => typeof value === "string" && value.length <= limit && routePart.test(value);

function field(data: FormData, key: string, limit: number) {
  const value = data.get(key);
  if (typeof value !== "string" || value.length > limit) return null;
  if ([...value].some(c => c.charCodeAt(0) < 32 && !["\t", "\r", "\n"].includes(c) || c.charCodeAt(0) === 127)) return null;
  return value.trim().replace(/\r\n?/g,"\n");
}

const failed = (error: string): ResourceReportResult => ({ ok: false, error });

export async function reportResource(target: ResourceReportTarget, _previous: ResourceReportResult, formData: FormData): Promise<ResourceReportResult> {
  if (!(formData instanceof FormData)) return failed("Your report could not be read.");
  if (!target || !safe(target.level, 12) || !Object.hasOwn(levelLabels, target.level) || !safe(target.subject, 120) || !safe(target.board, 40)) return failed("This course is not recognised. Reopen the page and try again.");
  const level = target.level as Level;
  const subject = resolveSubjectForLevel(level, target.subject);
  const board = subject && examBoardsFor(level, subject).find(option => option.code === target.board);
  if (!board || !subject) return failed("This course is not recognised. Reopen the page and try again.");
  const section = target.section ?? field(formData, "resource", 40);
  const sectionName = section === "specification" ? "Specification / syllabus" : section === "overview" ? "Course overview" : safe(section, 40) ? findContentType(section)?.label : undefined;
  if (!sectionName || !safe(section, 40)) return failed("Choose the resource that needs attention.");
  const kind = field(formData, "kind", 16);
  const detail = field(formData, "details", 1000);
  const item = field(formData, "item", 120);
  if ((kind !== "missing" && kind !== "broken") || item === null || !detail || detail.length < 8) return failed("Choose an issue and describe it in 8–1,000 characters.");
  if (formData.get("company")) return failed("The report could not be submitted. Please try again.");
  if (!isDatabaseConfigured) return failed("Reports are temporarily unavailable. Please try again later.");
  const page = "/" + [level, target.subject, target.board, ...(target.section ? [section] : [])].join("/");
  const key = section === "past-papers" && typeof target.paperKey === "string" && target.paperKey.length <= 1500
    ? archivePaperHash(target.paperKey) : "";
  const file = field(formData, "document", 40);
  const questionId = section === "question-bank" && typeof target.questionId === "string" &&
    /^[a-z0-9-]{1,240}$/.test(target.questionId) && target.questionId.startsWith([level, target.subject, target.board].join("-") + "-")
    ? target.questionId : undefined;
  const crop = questionId && typeof target.cropKey === "string" && /^[a-f0-9]{16}$/.test(target.cropKey) &&
    (target.cropKind === "stem" || target.cropKind === "question" || target.cropKind === "scheme")
    ? `Reported crop: ${target.cropKey} (${target.cropKind})` : undefined;
  const message = [
    "Resource report: " + (kind === "missing" ? "Missing resource" : "Broken resource"),
    "Course: " + [levelLabels[level], subject, board.name].join(" · "),
    "Section: " + sectionName,
    "Page: " + page,
    ...(item ? ["Document or sitting: " + item.replace(/\n/g, " ")] : []),
    ...(key ? ["Archive reference: " + key] : []),
    ...(questionId ? ["Question reference: " + questionId] : []),
    ...(key && file && validPaperDocument(file) ? ["File: " + file] : []),
    "", detail,
    ...(crop ? ["",crop] : []),
  ].join("\n");
  try {
    await prisma.$transaction(async tx => {
      const existing = await tx.suggestion.findFirst({ where: { name: "Resource report", message, createdAt: { gte: new Date(Date.now() - 600_000) } }, select: { id: true } });
      if (!existing) await tx.suggestion.create({ data: { name: "Resource report", message } });
    });
  } catch { return failed("Your report wasn’t saved. Please try again."); }
  return { ok: true };
}
