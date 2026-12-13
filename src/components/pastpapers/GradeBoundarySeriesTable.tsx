import type { getGradeBoundarySeries } from "@/lib/gradeBoundarySeries";
import { Download } from "lucide-react";

type Series = NonNullable<ReturnType<typeof getGradeBoundarySeries>>;

export function GradeBoundarySeriesTable({ series }: { series: Series }) {
  const tiered = series.sittings.some(row => "marks" in row && row.tier);
  const groups = tiered ? (["Foundation", "Higher"] as const).map(tier => ({ tier, rows: series.sittings.filter(row => "marks" in row && row.tier === tier) })) : [{ tier: undefined, rows: series.sittings }];
  const variableMax = series.sittings.some(row => "marks" in row && row.maxMark !== undefined && row.maxMark !== series.maxMark);
  return (
    <section aria-labelledby="grade-boundary-table" className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="grade-boundary-table" className="text-lg font-semibold text-foreground">{series.title}</h2>
          <p className="mt-1 text-sm text-secondary">{series.code} · {series.scope === "qualification" ? (variableMax ? "Minimum overall marks (see each sitting’s maximum)" : `Minimum overall marks out of ${series.maxMark}`) : `Minimum raw marks out of ${series.maxMark}`}</p>
        </div>
        <a href={series.summaryPdf} download className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-foreground hover:border-accent hover:text-accent">
          <Download className="size-4" aria-hidden="true" /> Download PDF summary
        </a>
      </div>
      {groups.filter(group => group.rows.length > 0).map(({tier, rows}) => (
        <div key={tier ?? "all"} className="mt-4">
          {tier && <h3 className="mb-2 font-semibold text-foreground">{tier} tier</h3>}
          <div aria-label={tier ? `${tier} grade boundaries` : "Scrollable grade boundaries"} role="region" tabIndex={0} className="overflow-x-auto rounded-xl border border-white/10 focus-visible:outline-2 focus-visible:outline-accent">
            <table className="w-full min-w-[32rem] text-sm">
              <caption className="sr-only">Minimum {series.scope === "qualification" ? "overall" : "raw"} marks by exam sitting and grade</caption>
              <thead className="bg-white/5 text-foreground">
                <tr>
                  <th scope="col" className="px-3 py-3 text-left">Sitting</th>
                  {variableMax && <th scope="col" className="px-2 py-3 text-center">Max</th>}
                  {series.grades.map(grade => <th key={grade} scope="col" className="whitespace-nowrap px-2 py-3 text-center">{grade}</th>)}
                  <th scope="col" className="px-3 py-3 text-left">Source</th>
                </tr>
              </thead>
              <tbody className="tabular-nums text-secondary">
                {rows.map(row => (
                  <tr key={row.sitting} className="border-t border-white/10">
                    <th scope="row" className="whitespace-nowrap px-3 py-3 text-left font-medium text-foreground">{row.sitting}</th>
                    {"marks" in row ? (
                      <>
                        {variableMax && <td className="px-2 py-3 text-center">{row.maxMark ?? series.maxMark}</td>}
                        {row.marks.map((mark, i) => <td key={series.grades[i]} className="px-2 py-3 text-center">{mark ?? "—"}</td>)}
                        <td className="px-3 py-3"><a href={row.source} target="_blank" rel="noreferrer" aria-label={`OCR PDF for ${row.sitting} (new tab)`} className="whitespace-nowrap text-accent underline-offset-2 hover:underline">OCR PDF</a></td>
                      </>
                    ) : <td colSpan={series.grades.length + 1 + Number(variableMax)} className="px-3 py-3">{row.unavailable}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      {series.notes?.length ? <div className="mt-5 text-sm text-secondary"><h3 className="mb-1 font-semibold text-foreground">Notes</h3><ul className="list-disc space-y-1 pl-5">{series.notes.map(note => <li key={note}>{note}</li>)}</ul></div> : null}
    </section>
  );
}
