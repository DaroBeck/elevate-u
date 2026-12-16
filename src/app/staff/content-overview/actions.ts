"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { parseBlocks, type Block } from "@/lib/contentOverview";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffActor, staffAdminModeActive } from "@/lib/staffAdminMode.server";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import { writeOverviewRevision, type OverviewTarget } from "./history";

export type OverviewResult = { ok: false; message: string } | {
  ok: true; message: string; version: string; blocks: Block[];
};

const invalid = (message: string): OverviewResult => ({ ok: false, message });
const stale = () => invalid("This overview changed in another tab. Keep a copy of your draft, then reload before retrying.");

function readTarget(form: FormData): OverviewTarget | null {
  const level = form.get("level");
  const subjectSlug = form.get("subjectSlug");
  const boardCode = form.get("boardCode");
  if (typeof level !== "string" || typeof subjectSlug !== "string" || typeof boardCode !== "string" || !Object.hasOwn(levelLabels, level)) return null;
  const subject = resolveSubjectForLevel(level as Level, subjectSlug);
  if (!subject || !examBoardsFor(level as Level, subject).some(board => board.code === boardCode)) return null;
  return { level, subjectSlug, boardCode };
}

async function persistOverview(form: FormData, options: { userId: string; blocks: Block[] } &
  ({ operation: "publish"; requireHistory?: boolean } | { operation: "restore"; revision: string })): Promise<OverviewResult> {
  if (!isDatabaseConfigured) return invalid("Connect a database to save content.");
  const target = readTarget(form);
  const expected = form.get("version");
  if (!target || typeof expected !== "string" || !expected || expected.length > 150) return invalid("Open a current course overview before saving.");
  try {
    const result = await prisma.$transaction(tx => writeOverviewRevision(tx, target, { ...options, expected }));
    if (result.status === "stale") return stale();
    if (result.status === "unavailable") return invalid("Version history is not installed on this database. Nothing was published.");
    if (result.status === "missing") return invalid("That version does not belong to this course or is unavailable.");
    if (result.status === "unchanged") return invalid("That version matches the published content. No changes were made.");
    const course = `/${target.level}/${target.subjectSlug}/${target.boardCode}`;
    revalidatePath(course);
    revalidatePath(`${course}/course-overview`);
    revalidatePath("/staff/content-overview");
    return {
      ok: true, version: result.version, blocks: result.blocks,
      message: options.operation === "restore" ? "Previous content restored and published. The restore was recorded in history."
        : result.historyRecorded ? "Overview published and recorded in version history."
        : "Overview published. Version history is not installed on this database, so this edit was not recorded.",
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) return stale();
    return invalid("Couldn’t save the overview. No changes were confirmed.");
  }
}

export async function saveContentOverview(form: FormData): Promise<OverviewResult> {
  const actor = await getStaffActor();
  if (!actor || !can(actor.role, "edit")) return invalid("You don't have permission to edit the overview.");
  if (form.get("reviewed") !== "yes") return invalid("Review the preview and confirm before publishing.");
  const raw = form.get("blocks");
  let blocks: Block[];
  try {
    if (typeof raw !== "string" || raw.length > 1000000) return invalid("Content is missing or too large to save.");
    const payload = JSON.parse(raw);
    if (!Array.isArray(payload)) return invalid("Couldn't read the content. Please retry.");
    blocks = parseBlocks(payload);
  } catch {
    return invalid("Couldn't read the content. Please retry.");
  }
  const adminView = actor.role === "admin" && await staffAdminModeActive();
  if (form.get("adminReview") === "yes" && !adminView) return invalid("Admin View was closed. Enter Admin View again before publishing this draft.");
  return persistOverview(form, { userId: actor.id, blocks, operation: "publish", requireHistory: adminView });
}

export async function restoreOverviewVersion(form: FormData): Promise<OverviewResult> {
  const actor = await getStaffActor();
  if (!actor || actor.role !== "admin" || !(await staffAdminModeActive())) return invalid("Enter Admin View to restore overview content.");
  const revision = form.get("revision");
  if (typeof revision !== "string" || !/^\d{1,19}$/.test(revision) || form.get("reviewed") !== "yes") {
    return invalid("Review the version and confirm the restore.");
  }
  return persistOverview(form, { userId: actor.id, operation: "restore", revision, blocks: [] });
}
