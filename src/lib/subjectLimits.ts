export const SUBJECT_LIMIT = 15;
export const SUBJECT_CHANGE_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
export const SUBJECT_SUPPORT_HREF = "/contact";
const courseKey = /^\/(?:gcse|igcse|o-level|as-level|a-level|ib|ap|level-2|level-3|national-5|higher|advanced-higher)\/[a-z0-9-]+\/[a-z0-9-]+$/;
export type SubjectRemoval = { path: string; at: number };
export type SubjectAddBlock = { reason: "limit" } | { reason: "cooldown"; until: number };

export function cleanRecentSubjectRemovals(value: unknown): SubjectRemoval[] {
  if (!Array.isArray(value)) return [];
  const unique = new Map<string, SubjectRemoval>();
  for (const row of value.slice(0, 48)) {
    if (!row || typeof row.path !== "string" || row.path.length > 210 || !courseKey.test(row.path) ||
        !Number.isSafeInteger(row.at) || row.at <= 0 || row.at > 4_102_444_800_000) continue;
    if ((unique.get(row.path)?.at ?? 0) < row.at) unique.set(row.path,{path:row.path,at:row.at});
  }
  return [...unique.values()];
}

export function subjectAddBlock(paths: readonly string[], removed: readonly SubjectRemoval[], path: string, now: number): SubjectAddBlock | undefined {
  const current = new Set(paths);
  if (current.has(path)) return; // editing options on an existing course never spends a slot
  if (current.size >= SUBJECT_LIMIT) return { reason: "limit" };
  const active = removed.filter(row => row.at <= now && now < row.at + SUBJECT_CHANGE_COOLDOWN_MS);
  if (active.some(row => row.path === path)) return; // undo a removal, not a switch
  if (active.length) return { reason: "cooldown", until: Math.max(...active.map(row => row.at)) + SUBJECT_CHANGE_COOLDOWN_MS };
}

export function subjectAddBlockText(block: SubjectAddBlock) {
  return block.reason === "limit" ? `Your desk can hold up to ${SUBJECT_LIMIT} subjects.` :
    `You can add a different subject from ${new Intl.DateTimeFormat("en-GB",{
      dateStyle:"medium",timeStyle:"short",timeZone:"Europe/London",
    }).format(block.until)} UK time. You can still restore the same subject or change your tier and format.`;
}


// Clerk's public metadata is written by the server and support, not the browser.
// Use the same exact course identity for the roster UI and private downloads.
export function accountSubjectPaths(rows: unknown): string[] {
  if (!Array.isArray(rows)) return [];
  return [...new Set(rows.flatMap(row => {
    if (!row || typeof row.level !== "string" || typeof row.subject !== "string" || typeof row.board !== "string") return [];
    const path = `/${row.level}/${row.subject}/${row.board}`;
    return path.length <= 210 && courseKey.test(path) ? [path] : [];
  }))];
}
