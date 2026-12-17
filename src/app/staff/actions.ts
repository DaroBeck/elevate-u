"use server";

import { Prisma } from "@prisma/client";
import { currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { courseTarget, validCourseDraft } from "@/lib/courseEditorial";
import { getStaffActor, staffAdminModeActive } from "@/lib/staffAdminMode.server";
import {
  feedbackFor,
  findQuestion,
  isAnswerCorrect,
  parseMasteryTopics,
  XP_PER_QUESTION,
} from "@/lib/mastery";
import { findUserByEmail } from "@/lib/masteryStore";
import { TIER_RANK } from "@/lib/membership";
import { getMembershipTier } from "@/lib/membership.server";
import { parseRevisionTopics } from "@/lib/revisionNotes";
import { parseTopicalTopics } from "@/lib/topicalQuestions";
import { isDatabaseConfigured, prisma } from "@/lib/prisma";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { describeSaveError } from "@/lib/saveError";
import type { GradeBoundary, PaperResource } from "@/lib/pastPapers";
import { isStorageConfigured, uploadFile } from "@/lib/storage";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, slugify, type Level } from "@/lib/subjects";
import { noteAssetNumber, noteBundleId, noteUploadMaxBytes, noteUploadMaxPages } from "@/lib/revisionNoteAssets";
import { privateNotesConfigured, putNoteAsset } from "@/lib/revisionNoteStorage.server";

export type ActionResult = { ok: boolean; message: string };

// Staff mutations affect both the resource page and its availability card.
function revalidateSubjectResource(
  level: string,
  subjectSlug: string,
  boardCode: string,
  resource: string,
) {
  const subjectPath = `/${level}/${subjectSlug}/${boardCode}`;
  revalidatePath(subjectPath);
  revalidatePath(`${subjectPath}/${resource}`);
}

// A document is either an uploaded file (goes to R2) or a pasted URL
// (e.g. a Google Drive share link). Files take precedence when both are given.
async function uploadOr(
  file: FormDataEntryValue | null,
  url: string,
  key: string,
): Promise<string | null> {
  if (file instanceof File && file.size > 0) {
    if (!isStorageConfigured) {
      throw new Error(
        "File uploads need Cloudflare R2 configured — paste a link instead for now.",
      );
    }
    // Any file type is allowed (PDF, Word, Excel, images, …). Keep the
    // uploaded file's own extension on the stored object so it opens/downloads
    // correctly, rather than forcing the caller's default ".pdf".
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
    const finalKey = ext ? key.replace(/\.[^./]+$/, `.${ext}`) : key;
    const buffer = Buffer.from(await file.arrayBuffer());
    return uploadFile(finalKey, buffer, file.type || "application/octet-stream");
  }
  return url.trim() || null;
}

function resolveDoc(
  formData: FormData,
  urlField: string,
  fileField: string,
  key: string,
): Promise<string | null> {
  return uploadOr(
    formData.get(fileField),
    String(formData.get(urlField) ?? ""),
    key,
  );
}

// Grade boundaries come in as parallel boundaryGrade / boundaryMin arrays.
// Rows missing a grade or a numeric mark are dropped.
function parseBoundaries(formData: FormData): GradeBoundary[] {
  const grades = formData.getAll("boundaryGrade").map((v) => String(v).trim());
  const mins = formData.getAll("boundaryMin").map((v) => String(v).trim());
  const out: GradeBoundary[] = [];
  for (let i = 0; i < grades.length; i++) {
    const grade = grades[i];
    const min = Number(mins[i]);
    if (!grade || !Number.isFinite(min)) continue;
    out.push({ grade, min });
  }
  return out;
}

export async function createPastPaper(
  formData: FormData,
): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "create")) {
    return { ok: false, message: "You don't have permission to add papers." };
  }
  if (!isDatabaseConfigured) {
    return {
      ok: false,
      message: "Connect a database (set DATABASE_URL) to save papers.",
    };
  }

  const level = String(formData.get("level") ?? "").trim();
  const subjectSlug = String(formData.get("subjectSlug") ?? "").trim();
  const boardCode = String(formData.get("boardCode") ?? "").trim();
  const year = Number(formData.get("year"));
  const session = String(formData.get("session") ?? "").trim();
  const group = String(formData.get("group") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();

  if (!level || !subjectSlug || !boardCode || !year || !session || !group || !title) {
    return {
      ok: false,
      message:
        "Please fill in level, subject, board, year, session, paper/unit and title.",
    };
  }

  const code = String(formData.get("code") ?? "").trim() || null;
  const maxMarksRaw = formData.get("maxMarks");
  const maxMarks = maxMarksRaw ? Number(maxMarksRaw) : null;
  const variant = String(formData.get("variant") ?? "").trim() || null;
  const legacy = formData.get("legacy") === "on";
  const modified = formData.get("modified") === "on";
  const publish = formData.get("publish") === "on";

  const base = `${level}/${subjectSlug}/${boardCode}/${year}/${slugify(title)}`;
  let questionPaper: string | null;
  let markScheme: string | null;
  let examinerReport: string | null;
  try {
    questionPaper = await resolveDoc(
      formData,
      "questionPaperUrl",
      "questionPaperFile",
      `${base}-qp.pdf`,
    );
    markScheme = await resolveDoc(
      formData,
      "markSchemeUrl",
      "markSchemeFile",
      `${base}-ms.pdf`,
    );
    examinerReport = await resolveDoc(
      formData,
      "examinerReportUrl",
      "examinerReportFile",
      `${base}-er.pdf`,
    );
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Upload failed.",
    };
  }

  // Extra resources (formulae sheet, insert, …) — dynamic rows sent as
  // parallel extraLabel / extraUrl / extraFile arrays.
  const extraLabels = formData.getAll("extraLabel").map((v) => String(v).trim());
  const extraUrls = formData.getAll("extraUrl").map((v) => String(v));
  const extraFiles = formData.getAll("extraFile");
  const extras: PaperResource[] = [];
  try {
    for (let i = 0; i < extraLabels.length; i++) {
      const label = extraLabels[i];
      if (!label) continue;
      const url = await uploadOr(
        extraFiles[i] ?? null,
        extraUrls[i] ?? "",
        `${base}-extra-${i}.pdf`,
      );
      if (url) extras.push({ label, url });
    }
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Upload failed.",
    };
  }

  const boundaries = parseBoundaries(formData);
  const user = await currentUser();
  const willPublish = can(role, "publish") && publish;

  try {
    await prisma.pastPaper.create({
      data: {
        level,
        subjectSlug,
        boardCode,
        year,
        session,
        group,
        title,
        code,
        maxMarks,
        variant,
        legacy,
        questionPaper,
        markScheme,
        examinerReport,
        extras: extras.length > 0 ? extras : undefined,
        gradeBoundaries: boundaries.length > 0 ? boundaries : undefined,
        modified,
        isPublished: willPublish,
        createdBy: user?.id ?? null,
      },
    });
  } catch (error) {
    return { ok: false, message: describeSaveError(error) };
  }

  revalidateSubjectResource(level, subjectSlug, boardCode, "past-papers");
  revalidatePath("/staff/past-papers");
  return {
    ok: true,
    message: willPublish
      ? "Paper added and published."
      : "Paper submitted as a draft for review.",
  };
}

export async function updatePastPaper(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return {
      ok: false,
      message: `You don't have permission to edit papers. (signed-in role: ${role ?? "none"})`,
    };
  }
  if (!isDatabaseConfigured) {
    return { ok: false, message: "Database not configured." };
  }

  const level = String(formData.get("level") ?? "").trim();
  const subjectSlug = String(formData.get("subjectSlug") ?? "").trim();
  const boardCode = String(formData.get("boardCode") ?? "").trim();
  const year = Number(formData.get("year"));
  const session = String(formData.get("session") ?? "").trim();
  const group = String(formData.get("group") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  if (!level || !subjectSlug || !boardCode || !year || !session || !group || !title) {
    return { ok: false, message: "Please fill in all the required fields." };
  }

  const code = String(formData.get("code") ?? "").trim() || null;
  const maxMarksRaw = formData.get("maxMarks");
  const maxMarks = maxMarksRaw ? Number(maxMarksRaw) : null;
  const variant = String(formData.get("variant") ?? "").trim() || null;
  const legacy = formData.get("legacy") === "on";
  const modified = formData.get("modified") === "on";

  const base = `${level}/${subjectSlug}/${boardCode}/${year}/${slugify(title)}`;
  const extraLabels = formData.getAll("extraLabel").map((v) => String(v).trim());
  const extraUrls = formData.getAll("extraUrl").map((v) => String(v));
  const extraFiles = formData.getAll("extraFile");
  const extras: PaperResource[] = [];
  let questionPaper: string | null;
  let markScheme: string | null;
  let examinerReport: string | null;
  try {
    questionPaper = await resolveDoc(formData, "questionPaperUrl", "questionPaperFile", `${base}-qp.pdf`);
    markScheme = await resolveDoc(formData, "markSchemeUrl", "markSchemeFile", `${base}-ms.pdf`);
    examinerReport = await resolveDoc(formData, "examinerReportUrl", "examinerReportFile", `${base}-er.pdf`);
    for (let i = 0; i < extraLabels.length; i++) {
      const label = extraLabels[i];
      if (!label) continue;
      const url = await uploadOr(extraFiles[i] ?? null, extraUrls[i] ?? "", `${base}-extra-${i}.pdf`);
      if (url) extras.push({ label, url });
    }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Upload failed." };
  }

  const boundaries = parseBoundaries(formData);

  try {
    const previous = await prisma.pastPaper.findUnique({
      where: { id },
      select: { level: true, subjectSlug: true, boardCode: true },
    });
    await prisma.pastPaper.update({
      where: { id },
      data: {
        level,
        subjectSlug,
        boardCode,
        year,
        session,
        group,
        title,
        code,
        maxMarks,
        variant,
        legacy,
        modified,
        questionPaper,
        markScheme,
        examinerReport,
        extras: extras.length > 0 ? extras : undefined,
        // Boundaries are fully managed in the edit form, so mirror the form
        // state exactly (an empty array clears them).
        gradeBoundaries: boundaries,
      },
    });
    if (previous && (
      previous.level !== level || previous.subjectSlug !== subjectSlug || previous.boardCode !== boardCode
    )) {
      revalidateSubjectResource(previous.level, previous.subjectSlug, previous.boardCode, "past-papers");
    }
  } catch (error) {
    console.error("updatePastPaper failed:", error);
    return {
      ok: false,
      message:
        "Couldn't update the paper" +
        (error instanceof Error ? ` — ${error.message.split("\n")[0]}` : "."),
    };
  }

  revalidateSubjectResource(level, subjectSlug, boardCode, "past-papers");
  revalidatePath("/staff/past-papers");
  return { ok: true, message: "Paper updated." };
}

export async function deletePastPaper(id: string): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "delete")) {
    return { ok: false, message: "Only an admin can delete papers." };
  }
  if (!isDatabaseConfigured) {
    return { ok: false, message: "Database not configured." };
  }
  try {
    const paper = await prisma.pastPaper.delete({ where: { id }, select: { level: true, subjectSlug: true, boardCode: true } });
    revalidateSubjectResource(paper.level, paper.subjectSlug, paper.boardCode, "past-papers");
  } catch {
    return { ok: false, message: "Delete failed." };
  }
  revalidatePath("/staff/past-papers");
  return { ok: true, message: "Paper deleted." };
}

export async function setPaperPublished(
  id: string,
  isPublished: boolean,
): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "publish")) {
    return { ok: false, message: "You don't have permission to publish papers." };
  }
  if (!isDatabaseConfigured) {
    return { ok: false, message: "Database not configured." };
  }
  try {
    const paper = await prisma.pastPaper.update({ where: { id }, data: { isPublished }, select: { level: true, subjectSlug: true, boardCode: true } });
    revalidateSubjectResource(paper.level, paper.subjectSlug, paper.boardCode, "past-papers");
  } catch {
    return { ok: false, message: "Update failed." };
  }
  revalidatePath("/staff/past-papers");
  return { ok: true, message: isPublished ? "Published." : "Unpublished." };
}

// --- Grade boundaries: just an uploaded file or a pasted link per
// level/subject/board (no titles or per-paper fields). ---

export async function createGradeBoundary(
  formData: FormData,
): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "create")) {
    return {
      ok: false,
      message: "You don't have permission to add grade boundaries.",
    };
  }
  if (!isDatabaseConfigured) {
    return {
      ok: false,
      message: "Connect a database (set DATABASE_URL) to save grade boundaries.",
    };
  }

  const level = String(formData.get("level") ?? "").trim();
  const subjectSlug = String(formData.get("subjectSlug") ?? "").trim();
  const boardCode = String(formData.get("boardCode") ?? "").trim();
  if (!level || !subjectSlug || !boardCode) {
    return { ok: false, message: "Pick a level, subject and board first." };
  }

  let url: string | null;
  try {
    url = await resolveDoc(
      formData,
      "url",
      "file",
      `grade-boundaries/${level}/${subjectSlug}/${boardCode}/${Date.now()}.pdf`,
    );
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Upload failed.",
    };
  }
  if (!url) {
    return { ok: false, message: "Upload a file or paste a link first." };
  }

  const user = await currentUser();
  try {
    await prisma.gradeBoundaryDoc.create({
      data: { level, subjectSlug, boardCode, url, createdBy: user?.id ?? null },
    });
  } catch (error) {
    return { ok: false, message: describeSaveError(error) };
  }

  revalidateSubjectResource(level, subjectSlug, boardCode, "grade-boundaries");
  revalidatePath("/staff/grade-boundaries");
  return { ok: true, message: "Grade boundaries added." };
}

// --- Content Overview: a rich HTML embed (text/images/…) authored by staff
// and toggled open on the subject page. One per level/subject/board. ---

// Uploads an image for use inside a content overview and returns its URL so the
// editor can drop an <img> tag in. Any image type is accepted.
export async function uploadContentImage(
  formData: FormData,
): Promise<ActionResult & { url?: string }> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return { ok: false, message: "You don't have permission to upload images." };
  }
  const level = String(formData.get("level") ?? "").trim();
  const subjectSlug = String(formData.get("subjectSlug") ?? "").trim();
  const boardCode = String(formData.get("boardCode") ?? "").trim();
  try {
    const url = await uploadOr(
      formData.get("file"),
      "",
      `content-overview/${level}/${subjectSlug}/${boardCode}/${Date.now()}.png`,
    );
    if (!url) return { ok: false, message: "No file selected." };
    return { ok: true, message: "Image uploaded.", url };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Upload failed.",
    };
  }
}

// --- Subject Mastery: staff authoring + learner answer submission. ---

export async function saveMastery(formData: FormData): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return {
      ok: false,
      message: "You don't have permission to edit Subject Mastery.",
    };
  }
  if (!isDatabaseConfigured) {
    return { ok: false, message: "Connect a database (set DATABASE_URL)." };
  }

  const level = String(formData.get("level") ?? "").trim();
  const subjectSlug = String(formData.get("subjectSlug") ?? "").trim();
  const boardCode = String(formData.get("boardCode") ?? "").trim();
  if (!level || !subjectSlug || !boardCode) {
    return { ok: false, message: "Pick a level, subject and board first." };
  }

  let topics: Prisma.InputJsonValue;
  try {
    topics = parseMasteryTopics(
      JSON.parse(String(formData.get("topics") ?? "[]")),
    ) as unknown as Prisma.InputJsonValue;
  } catch {
    return { ok: false, message: "Couldn't read the content — please retry." };
  }

  const user = await currentUser();
  try {
    await prisma.masterySet.upsert({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
      update: { topics, updatedBy: user?.id ?? null },
      create: {
        level,
        subjectSlug,
        boardCode,
        topics,
        updatedBy: user?.id ?? null,
      },
    });
  } catch (error) {
    return { ok: false, message: describeSaveError(error) };
  }

  revalidateSubjectResource(level, subjectSlug, boardCode, "subject-mastery");
  revalidatePath("/staff/subject-mastery");
  return { ok: true, message: "Subject Mastery saved." };
}

export type AnswerResult = {
  ok: boolean;
  correct: boolean;
  correctOptionId: string | null;
  acceptedAnswer?: string | null;
  explanation?: string;
  xpAwarded: number;
  message?: string;
};

const failAnswer = (message: string): AnswerResult => ({
  ok: false,
  correct: false,
  correctOptionId: null,
  xpAwarded: 0,
  message,
});

// Checks an answer against the authored set (server-side, so the correct
// answer never ships to the client) and awards XP on the first correct answer.
// `response` is an option id (mcq) or the typed text (gap / short answer).
export async function submitMasteryAnswer(input: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  questionId: string;
  response: string;
}): Promise<AnswerResult> {
  const { level, subjectSlug, boardCode, questionId, response } = input;
  if (!isDatabaseConfigured) return failAnswer("Not available.");

  let topics;
  try {
    const row = await prisma.masterySet.findUnique({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
    });
    topics = parseMasteryTopics(row?.topics);
  } catch {
    return failAnswer("Couldn't load the question.");
  }

  const question = findQuestion({ topics }, questionId);
  if (!question) return failAnswer("Question not found.");

  // Membership gate: a question above the user's tier is never awardable.
  const tier = await getMembershipTier();
  if (TIER_RANK[question.tier] > TIER_RANK[tier]) {
    return failAnswer("This question needs a higher membership tier.");
  }

  const correct = isAnswerCorrect(question, response);
  const { correctOptionId, acceptedAnswer } = feedbackFor(question);

  let xpAwarded = 0;
  const user = await currentUser();
  if (user) {
    try {
      const existing = await prisma.masteryAnswer.findUnique({
        where: { userId_questionId: { userId: user.id, questionId } },
      });
      if (correct && !existing?.correct) {
        // First correct answer — award XP.
        xpAwarded = XP_PER_QUESTION;
        await prisma.masteryAnswer.upsert({
          where: { userId_questionId: { userId: user.id, questionId } },
          update: { correct: true, xp: XP_PER_QUESTION },
          create: {
            userId: user.id,
            questionId,
            level,
            subjectSlug,
            boardCode,
            correct: true,
            xp: XP_PER_QUESTION,
          },
        });
      } else if (!correct && !existing) {
        // Record the attempt without XP (don't downgrade a prior correct one).
        await prisma.masteryAnswer.create({
          data: {
            userId: user.id,
            questionId,
            level,
            subjectSlug,
            boardCode,
            correct: false,
            xp: 0,
          },
        });
      }
    } catch {
      // Non-fatal: still return correctness so the learner sees feedback.
    }
  }

  return {
    ok: true,
    correct,
    correctOptionId,
    acceptedAnswer,
    explanation: question.explanation,
    xpAwarded,
  };
}

// --- XP administration (staff): grant/deduct XP + delete log entries. ---

export async function adjustUserXp(formData: FormData): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return { ok: false, message: "You don't have permission to adjust XP." };
  }
  if (!isDatabaseConfigured) {
    return { ok: false, message: "Database not configured." };
  }
  const email = String(formData.get("email") ?? "").trim();
  const amount = Math.round(Number(formData.get("amount")));
  const reason = String(formData.get("reason") ?? "").trim() || null;
  const subjectSlug = String(formData.get("subject") ?? "").trim() || null;
  if (!email || !Number.isFinite(amount) || amount === 0) {
    return { ok: false, message: "Enter an email and a non-zero XP amount." };
  }

  const user = await findUserByEmail(email);
  if (!user) return { ok: false, message: "No user found with that email." };

  const me = await currentUser();
  try {
    await prisma.xpAdjustment.create({
      data: { userId: user.id, amount, reason, subjectSlug, createdBy: me?.id ?? null },
    });
  } catch {
    return { ok: false, message: "Couldn't save the adjustment." };
  }
  revalidatePath("/staff/leaderboard");
  revalidatePath("/leaderboard");
  return {
    ok: true,
    message: `${amount > 0 ? "Granted" : "Deducted"} ${Math.abs(amount)} XP ${amount > 0 ? "to" : "from"} ${user.name}.`,
  };
}

export async function deleteXpEntry(
  kind: "answer" | "adjustment",
  id: string,
): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "delete")) {
    return { ok: false, message: "Only an admin can delete XP entries." };
  }
  if (!isDatabaseConfigured) {
    return { ok: false, message: "Database not configured." };
  }
  try {
    if (kind === "answer") await prisma.masteryAnswer.delete({ where: { id } });
    else await prisma.xpAdjustment.delete({ where: { id } });
  } catch {
    return { ok: false, message: "Delete failed." };
  }
  revalidatePath("/staff/leaderboard");
  revalidatePath("/leaderboard");
  return { ok: true, message: "Removed." };
}

// --- Topical questions: Topics → Subtopics → question sets. ---

export async function saveTopicalQuestions(
  formData: FormData,
): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return {
      ok: false,
      message: "You don't have permission to edit topical questions.",
    };
  }
  if (!isDatabaseConfigured) {
    return {
      ok: false,
      message: "Connect a database (set DATABASE_URL) to save.",
    };
  }

  const level = String(formData.get("level") ?? "").trim();
  const subjectSlug = String(formData.get("subjectSlug") ?? "").trim();
  const boardCode = String(formData.get("boardCode") ?? "").trim();
  if (!level || !subjectSlug || !boardCode) {
    return { ok: false, message: "Pick a level, subject and board first." };
  }

  let topics: Prisma.InputJsonValue;
  try {
    topics = parseTopicalTopics(
      JSON.parse(String(formData.get("topics") ?? "[]")),
    ) as unknown as Prisma.InputJsonValue;
  } catch {
    return { ok: false, message: "Couldn't read the questions — please retry." };
  }

  const user = await currentUser();
  try {
    await prisma.topicalQuestionSet.upsert({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
      update: { topics, updatedBy: user?.id ?? null },
      create: {
        level,
        subjectSlug,
        boardCode,
        topics,
        updatedBy: user?.id ?? null,
      },
    });
  } catch (error) {
    return { ok: false, message: describeSaveError(error) };
  }

  revalidateSubjectResource(level, subjectSlug, boardCode, "question-bank");
  revalidateSubjectResource(level, subjectSlug, boardCode, "topic-practice");
  revalidatePath("/staff/topical-questions");
  return { ok: true, message: "Topical questions saved." };
}

// Uploads a topical-questions file (paper / mark scheme / model answers).
export async function uploadTopicalFile(
  formData: FormData,
): Promise<ActionResult & { url?: string }> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return { ok: false, message: "You don't have permission to upload files." };
  }
  const level = String(formData.get("level") ?? "").trim();
  const subjectSlug = String(formData.get("subjectSlug") ?? "").trim();
  const boardCode = String(formData.get("boardCode") ?? "").trim();
  try {
    const url = await uploadOr(
      formData.get("file"),
      "",
      `topical-questions/${level}/${subjectSlug}/${boardCode}/${Date.now()}.pdf`,
    );
    if (!url) return { ok: false, message: "No file selected." };
    return { ok: true, message: "File uploaded.", url };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Upload failed.",
    };
  }
}

// --- Course: Topics → Lessons (video + resources) per level/subject/board. ---

export async function saveCourse(formData: FormData): Promise<ActionResult> {
  const actor = await getStaffActor();
  if (actor?.role !== "admin" || !(await staffAdminModeActive())) return { ok: false, message: "Enter Admin View to edit the course." };
  if (!isDatabaseConfigured) return { ok: false, message: "Connect the course database before publishing." };
  const target = courseTarget(...(["level", "subjectSlug", "boardCode"].map(k => String(formData.get(k) ?? "")) as [string, string, string]));
  if (!target) return { ok: false, message: "Pick a valid course first." };
  const raw = formData.get("topics");
  const description = String(formData.get("description") ?? "").trim();
  const version = String(formData.get("version") ?? "");
  if (formData.get("reviewed") !== "yes" || typeof raw !== "string" || raw.length > 500000 || !version) return { ok: false, message: "Review your draft before publishing." };
  const stale = { ok: false, message: "This course changed in another tab. Keep your draft and reopen the editor before publishing." };
  try {
    const topics: unknown = JSON.parse(raw);
    if (description.length > 8000 || !validCourseDraft(topics)) return { ok: false, message: "Check the course description, chapter and lesson names, objectives, player links and attachment URLs before publishing." };
    const data = {topics: (description ? {description, topics} : topics) as Prisma.InputJsonValue, updatedBy: actor.id};
    if (version === "new") await prisma.courseSet.create({data: {...target, ...data}});
    else {
      const updatedAt = new Date(version);
      if (!Number.isFinite(+updatedAt)) return stale;
      const updated = await prisma.courseSet.updateMany({where: {...target, updatedAt}, data});
      if (!updated.count) return stale;
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return stale;
    return { ok: false, message: "Couldn’t publish the course. No changes were confirmed." };
  }
  revalidateSubjectResource(target.level, target.subjectSlug, target.boardCode, "full-course");
  revalidatePath("/staff/course");
  return { ok: true, message: "Course published." };
}

export async function uploadCourseResource(formData: FormData): Promise<ActionResult & { url?: string }> {
  const actor = await getStaffActor();
  if (actor?.role !== "admin" || !(await staffAdminModeActive())) return { ok: false, message: "Enter Admin View to upload files." };
  const target = courseTarget(...(["level", "subjectSlug", "boardCode"].map(k => String(formData.get(k) ?? "")) as [string, string, string]));
  const file = formData.get("file");
  if (!target || !(file instanceof File) || !/\.(pdf|pptx|docx|xlsx)$/i.test(file.name) || file.size > 20 * 1024 * 1024)
    return { ok: false, message: "Choose a PDF, PPTX, DOCX or XLSX under 20 MB." };
  try {
    const ext = file.name.split(".").at(-1)!.toLowerCase();
    const bytes = Buffer.from(await file.arrayBuffer());
    const validHeader = ext === "pdf" ? bytes.subarray(0, 5).toString() === "%PDF-" : bytes.subarray(0, 4).equals(Buffer.from([80, 75, 3, 4]));
    if (!validHeader) return { ok: false, message: "The file contents don’t match the filename." };
    const url = await uploadFile(`course/${target.level}/${target.subjectSlug}/${target.boardCode}/${crypto.randomUUID()}.${ext}`, bytes, ext === "pdf" ? "application/pdf" : "application/octet-stream");
    return url ? { ok: true, message: "File uploaded.", url } : { ok: false, message: "Choose a non-empty file." };
  } catch {
    return { ok: false, message: "Upload unavailable. Paste a hosted HTTPS link instead." };
  }
}

// Uploaded notes are stored in the private bucket. The browser renders a
// static page image for each viewable page; students never need the PDF bytes.
export async function uploadRevisionAsset(formData: FormData): Promise<ActionResult> {
  if (!can(await getStaffRole(), "edit")) return {ok:false, message:"You don't have permission to upload notes."};
  if (!privateNotesConfigured) return {ok:false, message:"Connect private notes storage to enable PDF uploads."};
  const level = String(formData.get("level") ?? "");
  const subject = String(formData.get("subjectSlug") ?? "");
  const board = String(formData.get("boardCode") ?? "");
  const id = String(formData.get("bundle") ?? "");
  const asset = String(formData.get("asset") ?? "");
  const file = formData.get("file");
  const name = Object.hasOwn(levelLabels, level) ? resolveSubjectForLevel(level as Level, subject) : undefined;
  const page = noteAssetNumber(asset, noteUploadMaxPages);
  if (!name || slugify(name) !== subject || !examBoardsFor(level as Level, name).some(x => x.code === board) ||
    !noteBundleId.test(id) || (asset !== "original" && !page) ||
    !(file instanceof File) || !file.size || file.size > noteUploadMaxBytes) {
    return {ok:false, message:"Choose a valid course and a PDF or preview page under 4 MB."};
  }
  const body = Buffer.from(await file.arrayBuffer());
  if (page ? body.toString("ascii", 0, 4) !== "RIFF" || body.toString("ascii", 8, 12) !== "WEBP" : !body.subarray(0, 1024).includes("%PDF-")) {
    return {ok:false, message:"This file isn't a valid PDF or WebP preview."};
  }
  try {
    await putNoteAsset(`${level}/${subject}/${board}`, id, page ? `p${page}.webp` : "original.pdf", body);
    return {ok:true, message:"Saved to private notes storage."};
  } catch {
    return {ok:false, message:"Could not save to private notes storage. Try uploading again."};
  }
}

// --- Revision notes: Topics → Subtopics of rich HTML, one set per
// level/subject/board. ---

export async function saveRevisionNotes(
  formData: FormData,
): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return {
      ok: false,
      message: "You don't have permission to edit revision notes.",
    };
  }
  if (!isDatabaseConfigured) {
    return {
      ok: false,
      message: "Connect a database (set DATABASE_URL) to save notes.",
    };
  }

  const level = String(formData.get("level") ?? "").trim();
  const subjectSlug = String(formData.get("subjectSlug") ?? "").trim();
  const boardCode = String(formData.get("boardCode") ?? "").trim();
  if (!level || !subjectSlug || !boardCode) {
    return { ok: false, message: "Pick a level, subject and board first." };
  }
  const examCode = String(formData.get("examCode") ?? "").trim() || null;

  let topics: Prisma.InputJsonValue;
  try {
    topics = parseRevisionTopics(
      JSON.parse(String(formData.get("topics") ?? "[]")),
    ) as unknown as Prisma.InputJsonValue;
  } catch {
    return { ok: false, message: "Couldn't read the notes — please retry." };
  }

  const user = await currentUser();
  try {
    await prisma.revisionNoteSet.upsert({
      where: {
        level_subjectSlug_boardCode: { level, subjectSlug, boardCode },
      },
      update: { examCode, topics, updatedBy: user?.id ?? null },
      create: {
        level,
        subjectSlug,
        boardCode,
        examCode,
        topics,
        updatedBy: user?.id ?? null,
      },
    });
  } catch (error) {
    return { ok: false, message: describeSaveError(error) };
  }

  revalidateSubjectResource(level, subjectSlug, boardCode, "revision-notes");
  revalidatePath("/staff/revision-notes");
  return { ok: true, message: "Revision notes saved." };
}

export async function deleteGradeBoundary(id: string): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "delete")) {
    return { ok: false, message: "Only an admin can delete grade boundaries." };
  }
  if (!isDatabaseConfigured) {
    return { ok: false, message: "Database not configured." };
  }
  try {
    const doc = await prisma.gradeBoundaryDoc.delete({
      where: { id },
      select: { level: true, subjectSlug: true, boardCode: true },
    });
    revalidateSubjectResource(doc.level, doc.subjectSlug, doc.boardCode, "grade-boundaries");
  } catch {
    return { ok: false, message: "Delete failed." };
  }
  revalidatePath("/staff/grade-boundaries");
  return { ok: true, message: "Deleted." };
}

// Bulk-add papers (links only — no file uploads) that share the "master"
// formatting: year/session/variant/code, the same extra-resource labels and
// the same grade set. The client clones the master into each row; here we just
// validate and create them all.
export type BulkPaperInput = {
  year: number;
  session: string;
  group: string;
  title: string;
  code: string | null;
  maxMarks: number | null;
  variant: string | null;
  legacy: boolean;
  modified: boolean;
  questionPaper: string | null;
  markScheme: string | null;
  examinerReport: string | null;
  extras: PaperResource[];
  gradeBoundaries: GradeBoundary[];
};

export async function createPastPapersBulk(input: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  publish: boolean;
  papers: BulkPaperInput[];
}): Promise<ActionResult> {
  const role = await getStaffRole();
  if (!can(role, "create")) {
    return { ok: false, message: "You don't have permission to add papers." };
  }
  if (!isDatabaseConfigured) {
    return {
      ok: false,
      message: "Connect a database (set DATABASE_URL) to save papers.",
    };
  }

  const { level, subjectSlug, boardCode } = input;
  if (!level || !subjectSlug || !boardCode) {
    return { ok: false, message: "Pick a level, subject and board first." };
  }

  const willPublish = can(role, "publish") && input.publish;
  const user = await currentUser();

  const rows = input.papers
    .map((p) => ({
      ...p,
      session: p.session.trim(),
      group: p.group.trim(),
      title: p.title.trim(),
    }))
    .filter((p) => p.year && p.session && p.group && p.title);

  if (rows.length === 0) {
    return {
      ok: false,
      message: "Add at least one paper with a year, session, paper/unit and title.",
    };
  }

  try {
    await prisma.pastPaper.createMany({
      data: rows.map((p) => ({
        level,
        subjectSlug,
        boardCode,
        year: p.year,
        session: p.session,
        group: p.group,
        title: p.title,
        code: p.code?.trim() || null,
        maxMarks: p.maxMarks || null,
        variant: p.variant?.trim() || null,
        legacy: p.legacy,
        modified: p.modified,
        questionPaper: p.questionPaper?.trim() || null,
        markScheme: p.markScheme?.trim() || null,
        examinerReport: p.examinerReport?.trim() || null,
        extras: p.extras.filter((e) => e.label && e.url).length
          ? p.extras.filter((e) => e.label && e.url)
          : undefined,
        gradeBoundaries: p.gradeBoundaries.filter((b) => b.grade).length
          ? p.gradeBoundaries.filter((b) => b.grade)
          : undefined,
        isPublished: willPublish,
        createdBy: user?.id ?? null,
      })),
    });
  } catch (error) {
    return { ok: false, message: describeSaveError(error) };
  }

  revalidateSubjectResource(level, subjectSlug, boardCode, "past-papers");
  revalidatePath("/staff/past-papers");
  return {
    ok: true,
    message: `Added ${rows.length} paper${rows.length === 1 ? "" : "s"}${
      willPublish ? " and published them" : " as drafts for review"
    }.`,
  };
}
