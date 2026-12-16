import { prioritiseQualificationSuggestions } from "@/lib/qualificationPriority";

const topCount = 12;
const date = new Intl.DateTimeFormat("en-GB", { day:"numeric", month:"short", year:"numeric", timeZone:"UTC" });

export function QualificationRequestPriorities({ submissions }: {
  submissions: Parameters<typeof prioritiseQualificationSuggestions>[0];
}) {
  const groups = prioritiseQualificationSuggestions(submissions);
  return <section aria-labelledby="qualification-request-title" className="mt-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5">
    <h2 className="text-lg font-bold" id="qualification-request-title">Qualification requests to review</h2>
    <p className="mt-1 text-sm text-secondary">
      Ranked by distinct reasons people submitted, with newer requests first when tied. Repeat text is counted once.
      These are anonymous submissions, not verified student or vote counts.
    </p>
    <p className="mt-1 text-sm text-secondary">Check the exam board, level and whether the course is already offered before deciding what to add. BTECs are out of scope. Nothing is added automatically.</p>
    {groups.length === 0 ? <p className="mt-4 text-sm text-secondary">No eligible qualification requests yet.</p> :
      <ol className="mt-3 divide-y divide-[var(--surface-border)]">
        {groups.slice(0, topCount).map(group => <li key={group.exampleId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
          <div className="min-w-0 flex-1">
            <p className="break-words font-semibold">{group.qualification}</p>
            <p className="text-sm text-secondary">{group.distinctReasons} distinct {group.distinctReasons === 1 ? "reason" : "reasons"} · Last request {date.format(group.lastRequested)}</p>
          </div>
          <a className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline" href={`#suggestion-${group.exampleId}`}>View latest distinct request</a>
        </li>)}
      </ol>}
    {groups.length > topCount && <p className="mt-2 text-sm text-secondary">Showing the top {topCount} of {groups.length} requested qualifications. See all original suggestions below.</p>}
  </section>;
}
