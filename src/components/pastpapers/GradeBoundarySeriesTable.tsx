"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { useState } from "react";
import { groupGradeBoundarySittings, type GradeBoundaryScale, type GradeBoundarySeries } from "@/lib/gradeBoundaryModel";
import { TableDensityControl, useTableDensity } from "@/components/ui/TableDensity";
import { Download } from "lucide-react";

export function GradeBoundarySeriesTable({ series }: { series: GradeBoundarySeries }) {
  const density = useTableDensity();
  const groups = groupGradeBoundarySittings(series);
  const options = [...new Set(groups.flatMap(group => group.option ? [group.option] : []))];
  const [selected, setSelected] = useState("");
  const defaultOption = options.find(option => option.includes("9–1")) ?? options[0];
  // A board may print a different entry code for each tier. Keep those tiers
  // visible together unless there is a genuine choice within a tier.
  const optionGroups = groups.filter(group => group.option);
  const tierOnlyOptions = optionGroups.length > 0 && optionGroups.every(group =>
    group.tier && optionGroups.filter(other => other.tier === group.tier).every(other => other.option === group.option));
  const useSelector = options.length > 1 && !tierOnlyOptions;
  const tierRank = { Foundation: 0, Intermediate: 1, Higher: 2 } as const;
  const shownGroups = useSelector
    ? groups.filter(group => !group.option || group.option === (selected || defaultOption))
    : tierOnlyOptions
      ? [...groups].sort((a, b) => (a.tier ? tierRank[a.tier] : -1) - (b.tier ? tierRank[b.tier] : -1))
      : groups;
  const distinctScales = new Set(groups.map(group => group.scale));
  const scaleLabel = (scale: GradeBoundaryScale) => scale === "ums" ? "UMS (uniform marks)" : scale === "scaled" ? "scaled qualification marks" : scale === "points" ? "qualification grade points" : series.scope === "qualification" ? "overall marks" : "raw marks";
  const variableMax = series.sittings.some(row => "marks" in row && (row.maxMarkUnavailable || (row.maxMark !== undefined && row.maxMark !== series.maxMark)));
  const showMax = variableMax || distinctScales.size > 1;
  const description = distinctScales.size > 1
    ? "Overall boundaries by mark scale"
    : `Minimum ${scaleLabel(groups[0]?.scale ?? "raw")}${showMax ? " (see each sitting’s maximum)" : ` out of ${series.maxMark}`}`;
  return (
    <section aria-labelledby="grade-boundary-table" className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="grade-boundary-table" className="text-lg font-semibold text-foreground">{series.title}</h2>
          <p className="mt-1 text-sm text-secondary">{series.code ? `${series.code} · ` : ""}{description}</p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3"><TableDensityControl value={density} />
        <a href={series.summaryPdf} download className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-medium text-foreground hover:border-accent hover:text-accent">
          <Download className="size-4" aria-hidden="true" /> Download PDF summary
        </a></div>
      </div>
      {useSelector && (
        <label className="my-4 flex max-w-xl flex-col gap-2 text-sm font-semibold text-foreground">
          Entry option
          <select className="rounded-xl border border-white/15 min-h-11 max-w-full bg-background px-3 py-2 text-sm font-normal text-foreground"
            value={selected || defaultOption} onChange={event => setSelected(event.target.value)}>
            {options.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      )}
      <p className="text-xs text-secondary">On a narrow screen, scroll the table sideways to see every grade and its source.</p>
      {shownGroups.map(({scale, tier, option, grades, rows}) => {
        const heading = [tier ? `${tier} tier` : undefined, option, distinctScales.size > 1 ? scaleLabel(scale) : undefined].filter(Boolean).join(" · ");
        const showEntryCode = rows.some(row => "marks" in row && row.entryCode);
        return (
          <div key={JSON.stringify([scale, tier, option, grades])} className="mt-4">
            {heading && <h3 className="mb-2 font-semibold text-foreground">{heading}</h3>}
            <div aria-label={heading ? `${heading} grade boundaries` : "Scrollable grade boundaries"} role="region" tabIndex={0} className="overflow-x-auto rounded-xl border border-white/10 focus-visible:outline-2 focus-visible:outline-accent">
              <table data-density={density} className={`w-full min-w-[32rem] text-sm ${density === "compact" ? "[&_td]:py-1 [&_th]:py-1" : "[&_td]:py-3 [&_th]:py-3"}`}>
                <caption className="sr-only">Minimum {scaleLabel(scale)} by exam sitting and grade</caption>
                <thead className="bg-white/5 text-foreground">
                  <tr>
                    <th scope="col" className="px-3 text-left">{scale === "ums" || scale === "points" ? "Sitting or reference" : "Sitting"}</th>
                    {showEntryCode && <th scope="col" className="px-2 text-center">Entry</th>}
                    {showMax && <th scope="col" className="px-2 text-center">Max</th>}
                    {grades.map(grade => <th key={grade} scope="col" className="whitespace-nowrap px-2 text-center">{grade}</th>)}
                    <th scope="col" className="px-3 text-left">Source</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums text-secondary">
                  {rows.map(row => (
                    <tr key={"marks" in row && row.entryCode ? `${row.sitting}:${row.entryCode}` : row.sitting} className="border-t border-white/10">
                      <th scope="row" className="whitespace-nowrap px-3 text-left font-medium text-foreground">{row.sitting}</th>
                      {"marks" in row ? (
                        <>
                          {showEntryCode && <td className="px-2 text-center">{row.entryCode ?? "—"}</td>}
                          {showMax && <td className="px-2 text-center">{row.maxMarkUnavailable ? "—" : row.maxMark ?? series.maxMark}</td>}
                          {row.marks.map((mark, i) => <td key={grades[i]} className="px-2 text-center">{mark ?? "—"}</td>)}
                          <td className="px-3"><DocumentLink href={row.source} aria-label={`${row.sourceLabel ?? series.boardName ?? "Exam board"} source for ${row.sitting}`} className="inline-flex min-h-11 items-center whitespace-nowrap text-accent underline-offset-2 hover:underline">{row.sourceLabel ?? (series.boardName ? `${series.boardName} source` : "Official source")}</DocumentLink></td>
                        </>
                      ) : <td colSpan={grades.length + 1 + Number(showMax) + Number(showEntryCode)} className="px-3">{row.unavailable}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
      {series.notes?.length ? <div className="mt-5 text-sm text-secondary"><h3 className="mb-1 font-semibold text-foreground">Notes</h3><ul className="list-disc space-y-1 pl-5">{series.notes.map(note => <li key={note}>{note}</li>)}</ul></div> : null}
    </section>
  );
}
