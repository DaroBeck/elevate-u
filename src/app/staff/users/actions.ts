"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import {
  isOtherLevel,
  parseSelections,
  trackForLevels,
  type SelectedSubject,
} from "@/lib/onboarding";
import { can } from "@/lib/roles";
import { getStaffRole } from "@/lib/roles.server";
import { examBoardsFor, type Level } from "@/lib/subjects";

export type StaffActionResult = { ok: boolean; message?: string };

// Staff override of a user's subject choices — no cap or cooldown here (that's
// the whole point of the staff tool). Editors and admins only.
export async function staffSetUserSubjects(
  userId: string,
  input: SelectedSubject[],
): Promise<StaffActionResult> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return { ok: false, message: "You don't have permission to edit users." };
  }

  const selections = parseSelections(input);
  const seen = new Set<string>();
  const clean: SelectedSubject[] = [];
  for (const s of selections) {
    const key = `${s.level}/${s.subject}/${s.board}`;
    if (seen.has(key)) continue;
    const board = examBoardsFor(s.level, s.subjectName).find(
      (b) => b.code === s.board,
    );
    if (!board) continue;
    seen.add(key);
    clean.push({ ...s, boardName: board.name });
  }

  const coreLevels = [
    ...new Set(clean.filter((s) => !isOtherLevel(s.level)).map((s) => s.level)),
  ] as Level[];
  const track = trackForLevels(coreLevels);

  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        subjects: clean,
        subjectTrack: track?.id ?? null,
        subjectsUpdatedAt: Date.now(),
      },
    });
    revalidatePath("/staff/users");
    revalidatePath(`/staff/users/${userId}`);
    return { ok: true };
  } catch {
    return { ok: false, message: "Couldn't save — please try again." };
  }
}

// Clears the change cooldown so the user can edit their own subjects again.
export async function staffResetSubjectCooldown(
  userId: string,
): Promise<StaffActionResult> {
  const role = await getStaffRole();
  if (!can(role, "edit")) {
    return { ok: false, message: "You don't have permission to edit users." };
  }
  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { subjectsUpdatedAt: null },
    });
    revalidatePath("/staff/users");
    revalidatePath(`/staff/users/${userId}`);
    return { ok: true };
  } catch {
    return { ok: false, message: "Couldn't reset — please try again." };
  }
}
