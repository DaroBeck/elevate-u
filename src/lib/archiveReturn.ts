// Keep the last view in this tab only. Never carry an attempt, report,
// tracking parameter, or destination received from storage into navigation.
const archiveFilterKeys = [
  "format", "spec", "period", "modified", "view", "tier", "paper", "session",
  "qualification", "sort", "q", "unfinished",
] as const;
export const archiveViewChanged = "elevateu:archive-view-changed";
type SessionReader = Pick<Storage, "getItem">;
type SessionWriter = Pick<Storage, "setItem">;
const filterKey = (coursePath: string) => "elevateu:archive-return:v1:" + coursePath;

function archiveFilterSearch(params: URLSearchParams): string {
  const filters = new URLSearchParams();
  for (const key of archiveFilterKeys) {
    const value = params.get(key)?.slice(0, key === "q" ? 100 : 240);
    if (value && (key !== "unfinished" || value === "1")) filters.set(key, value);
  }
  return filters.toString();
}

export function rememberArchiveView(storage: SessionWriter, coursePath: string, params: URLSearchParams) {
  try { storage.setItem(filterKey(coursePath), archiveFilterSearch(params)); }
  catch { /* A disabled browser setting must not prevent opening an archive. */ }
}

export function archiveReturnHref(storage: SessionReader, coursePath: string): string {
  const archive = coursePath + "/past-papers";
  try {
    const stored = storage.getItem(filterKey(coursePath));
    if (!stored || stored.length > 4000) return archive;
    const filters = archiveFilterSearch(new URLSearchParams(stored));
    return filters ? archive + "?" + filters : archive;
  } catch {
    return archive;
  }
}
