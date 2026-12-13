import type { getGradeBoundarySeries } from "@/lib/gradeBoundarySeries";
import { Download } from "lucide-react";

type Series = NonNullable<ReturnType<typeof getGradeBoundarySeries>>;

export function GradeBoundarySeriesTable({ series }: { series: Series }) {
  return (
    <section aria-labelledby="grade-boundary-table" className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="grade-boundary-table" className="text-lg font-semibold text-foreground">{series.title}</h2>
          <p className="mt-1 text-sm text-secondary">{series.code} · Minimum raw marks out of {series.maxMark}</p>
        </div>
        <a href={series.summaryPdf} download className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-foreground hover:border-accent hover:text-accent">
          <Download className="size-4" aria-hidden="true" /> Download PDF summary
        </a>
      </div>
      <div aria-label="Scrollable grade boundaries" role="region" tabIndex={0} className="overflow-x-auto rounded-xl border border-white/10 focus-visible:outline-2 focus-visible:outline-accent">
        <table className="w-full min-w-[32rem] text-sm">
          <caption className="sr-only">Minimum raw marks by exam sitting and grade</caption>
          <thead className="bg-white/5 text-foreground">
            <tr>
              <th scope="col" className="px-3 py-3 text-left">Sitting</th>
              {series.grades.map(grade => <th key={grade} scope="col" className="px-2 py-3 text-center">{grade}</th>)}
              <th scope="col" className="px-3 py-3 text-left">Source</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-secondary">
            {series.sittings.map(row => (
              <tr key={row.sitting} className="border-t border-white/10">
                <th scope="row" className="whitespace-nowrap px-3 py-3 text-left font-medium text-foreground">{row.sitting}</th>
                {"marks" in row ? (
                  <>
                    {row.marks.map((mark, i) => <td key={series.grades[i]} className="px-2 py-3 text-center">{mark}</td>)}
                    <td className="px-3 py-3"><a href={row.source} target="_blank" rel="noreferrer" aria-label={`OCR PDF for ${row.sitting} (new tab)`} className="whitespace-nowrap text-accent underline-offset-2 hover:underline">OCR PDF</a></td>
                  </>
                ) : <td colSpan={series.grades.length + 1} className="px-3 py-3">{row.unavailable}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
