import { parseQualificationSuggestion } from "./qualificationSuggestion";

type Submission = { id: string; name: string | null; email: string | null; message: string; createdAt: Date };
type Priority = { qualification: string; distinctReasons: number; lastRequested: Date; exampleId: string };
const collapse = (value: string) => value.normalize("NFKC").toLocaleLowerCase("en-GB").replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();

/**
 * Read the typed, anonymous intake only. An exact duplicate reason within a
 * normalized qualification is one signal, not a new vote/verified person.
 * Never merge different boards or route levels based on guesses.
 */
export function prioritiseQualificationSuggestions(rows: readonly Submission[]): Priority[] {
  const groups = new Map<string, Priority & { seenReasons: Set<string> }>();
  const chronological = [...rows]
    .filter(row => row.name === null && row.email === null && Number.isFinite(row.createdAt.getTime()))
    .sort((a, b) => +a.createdAt - +b.createdAt || a.id.localeCompare(b.id));
  for (const row of chronological) {
    const parsed = parseQualificationSuggestion(row.message);
    if (!parsed) continue;
    const key = collapse(parsed.qualification);
    const reason = collapse(parsed.rationale);
    if (!key || !reason) continue;
    const group = groups.get(key) ?? {
      qualification: parsed.qualification, distinctReasons: 0, lastRequested: row.createdAt, exampleId: row.id,
      seenReasons: new Set<string>(),
    };
    if (group.seenReasons.has(reason)) continue;
    group.seenReasons.add(reason);
    group.distinctReasons++;
    group.lastRequested = row.createdAt;
    group.exampleId = row.id;
    groups.set(key, group);
  }
  return [...groups.values()].map(({ qualification, distinctReasons, lastRequested, exampleId }) =>
    ({ qualification, distinctReasons, lastRequested, exampleId }))
    .sort((a, b) => b.distinctReasons - a.distinctReasons || +b.lastRequested - +a.lastRequested ||
      a.qualification.localeCompare(b.qualification, "en-GB"));
}
