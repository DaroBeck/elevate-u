"use server";

import { clerkClient, currentUser } from "@clerk/nextjs/server";
import {
  isOtherLevel,
  OTHER_SUBJECT_LIMIT,
  parseSelections,
  selectionsChanged,
  subjectChangeStatus,
  trackById,
  trackForLevels,
  type SelectedSubject,
} from "@/lib/onboarding";
import { SUBJECT_LIMIT } from "@/lib/subjectLimits";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, slugify, type Level } from "@/lib/subjects";

export type SaveResult = { ok: boolean; message?: string };

// Persists the user's chosen subjects on Clerk public metadata after enforcing
// the rules server-side (never trust the client):
//   - "core" subjects all sit within ONE main stage, within its cap;
//   - "other" subjects (Level 2 / Level 3) can join any stage, up to 3;
//   - every subject+board is a real, offered combination.
export async function saveSubjectSelections(input: {
  selections: SelectedSubject[];
  trackId?: string;
}): Promise<SaveResult> {
  const user = await currentUser();
  if (!user) return { ok: false, message: "Please sign in first." };

  const selections = parseSelections(input.selections).flatMap(s => {
    if (!Object.hasOwn(levelLabels,s.level)) return [];
    const subjectName = resolveSubjectForLevel(s.level,slugify(s.subjectName));
    const board = subjectName && examBoardsFor(s.level,subjectName).find(b=>b.code===s.board);
    return subjectName && board ? [{...s,subject:slugify(subjectName),subjectName,boardName:board.name}] : [];
  });

  // De-duplicate.
  const seen = new Set<string>();
  const unique = selections.filter((s) => {
    const k = `${s.level}/${s.subject}/${s.board}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  if (unique.length > SUBJECT_LIMIT) return {ok:false,message:`You can select up to ${SUBJECT_LIMIT} subjects. Contact support if you need more.`};

  const core = unique.filter((s) => !isOtherLevel(s.level));
  const other = unique.filter((s) => isOtherLevel(s.level));

  // "Other" (Level 2 / Level 3) bucket cap.
  if (other.length > OTHER_SUBJECT_LIMIT) {
    return {
      ok: false,
      message: `You can add up to ${OTHER_SUBJECT_LIMIT} Other subjects. Contact support if you need more.`,
    };
  }

  // Main-stage bucket: one track, within its cap.
  const coreLevels = [...new Set(core.map((s) => s.level))] as Level[];
  const track =
    (input.trackId ? trackById(input.trackId) : undefined) ??
    trackForLevels(coreLevels);
  if (core.length > 0) {
    if (!track || !coreLevels.every((l) => track.levels.includes(l))) {
      return {
        ok: false,
        message:
          "Main subjects must all be from the same stage. To mix stages, contact support.",
      };
    }
    if (core.length > track.limit) {
      return {
        ok: false,
        message: `You can pick up to ${track.limit} subjects for ${track.label}. Contact support if you need more.`,
      };
    }
  }

  // Validate every combination is real, and normalise board names.
  const clean: SelectedSubject[] = [];
  for (const s of unique) {
    const board = examBoardsFor(s.level, s.subjectName).find(
      (b) => b.code === s.board,
    );
    if (!board) continue;
    clean.push({ ...s, boardName: board.name });
  }

  // No-op if nothing actually changed — don't restart the cooldown clock.
  const existing = parseSelections(user.publicMetadata?.subjects);
  if (!selectionsChanged(existing, clean)) return { ok: true };

  // Enforce the seven-day change cooldown server-side (the first pick is free).
  const updatedAt = user.publicMetadata?.subjectsUpdatedAt;
  const status = subjectChangeStatus(
    typeof updatedAt === "number" ? updatedAt : undefined,
  );
  if (status.locked && status.nextChangeAt) {
    const when = new Date(status.nextChangeAt).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return {
      ok: false,
      message: `You can change your subjects again on ${when}. Contact support if you need to change them sooner.`,
    };
  }

  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(user.id, {
      publicMetadata: {
        subjects: clean,
        subjectTrack: track?.id ?? null,
        onboardedAt: user.publicMetadata?.onboardedAt ?? Date.now(),
        subjectsUpdatedAt: Date.now(),
      },
    });
    return { ok: true };
  } catch {
    return { ok: false, message: "Couldn't save — please try again." };
  }
}
