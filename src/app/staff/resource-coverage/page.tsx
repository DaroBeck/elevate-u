import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaffRole } from "@/lib/roles.server";
import { getDisplayPastPapers } from "@/lib/pastPapersStore";
import { getSpecificationDocs } from "@/lib/specifications";
import { getQualificationNote } from "@/lib/currentQualifications";
import { levelLabels, resolveSubjectForLevel, examBoardsFor, type Level } from "@/lib/subjects";
import { summariseCoverage } from "@/lib/staffCoverage";
import { pastPaperKey } from "@/lib/pastPapers";

export const metadata: Metadata = { title: "Resource coverage | Staff | ElevateU", robots: { index: false, follow: false } };

// Editorial starter list, not a claim about visits or entries. Every route is resolved through public catalogue rules.
const starter = [
  ["gcse","mathematics","edexcel"], ["gcse","mathematics","aqa"], ["gcse","english-language","aqa"],
  ["gcse","english-language","edexcel"], ["gcse","english-literature","aqa"],
  ["gcse","biology","aqa"], ["gcse","chemistry","aqa"], ["gcse","physics","aqa"],
  ["gcse","combined-science","aqa"], ["gcse","computer-science","ocr"], ["gcse","history","edexcel"],
  ["gcse","geography","aqa"], ["igcse","mathematics","edexcel-a"], ["igcse","mathematics","cambridge"],
  ["igcse","biology","cambridge"], ["igcse","chemistry","edexcel"], ["igcse","english-first-language","edexcel"],
  ["a-level","mathematics","edexcel"], ["a-level","mathematics","ocr-b"],
  ["a-level","further-mathematics","edexcel"], ["a-level","biology","ocr-a"],
  ["a-level","biology","aqa"], ["a-level","chemistry","edexcel"], ["a-level","chemistry","aqa"],
  ["a-level","physics","aqa"], ["a-level","psychology","aqa"], ["a-level","economics","edexcel-a"],
] as const satisfies readonly (readonly [Level,string,string])[];

const panel = "rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5";
const linkStyle = "inline-flex min-h-10 items-center font-semibold text-accent underline underline-offset-4";
const coveragePath = "/staff/resource-coverage";

export default async function ResourceCoveragePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  if (!(await getStaffRole())) notFound();
  const params = await searchParams;
  const filter = typeof params.level === "string" ? params.level : "";
  const view = params.view === "all" ? "all" : "review";
  const year = new Date().getUTCFullYear();
  const validRoutes = starter.flatMap(([level,subject,board], rank) => {
    const name = resolveSubjectForLevel(level,subject);
    const examBoard = name && examBoardsFor(level,name).find(candidate => candidate.code === board);
    return name && examBoard ? [{level,subject,board,name,examBoard,rank}] : [];
  });
  async function loadRow(route: typeof validRoutes[number]) {
      const { level, subject, board } = route;
      const archive = await getDisplayPastPapers(level,subject,board);
      const docs = getSpecificationDocs(level,subject,board);
      const papers = (archive?.papers ?? []).filter(paper => level !== "a-level" || paper.qualificationLevel !== "as-level");
      const coverage = summariseCoverage(docs,papers,year);
      const note = getQualificationNote(level,subject,board)?.text ?? archive?.archiveNote;
      return { ...route, ...coverage, note, key:`/${level}/${subject}/${board}` };
  }
  const rows: Awaited<ReturnType<typeof loadRow>>[] = [];
  // Limit concurrent catalogue reads on small database pools.
  for (let offset = 0; offset < validRoutes.length; offset += 6) {
    rows.push(...await Promise.all(validRoutes.slice(offset, offset + 6).map(loadRow)));
  }
  const matches = rows.filter(row => !filter || row.level === filter);
  const needsReview = (row:typeof rows[number]) => !row.spec || !row.recentCount || row.missingSchemes.length > 0 || row.missingPapers.length > 0;
  const visible = matches.filter(row => view === "all" || needsReview(row)).sort((a,b) => Number(needsReview(b)) - Number(needsReview(a)) || a.rank - b.rank);
  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Staff tools</p>
        <h1 className="mt-1 text-3xl font-extrabold">Resource coverage</h1>
        <p className="mt-2 max-w-3xl text-sm text-secondary">See what ElevateU links for {rows.length} core GCSE, IGCSE and A Level courses. This is an editorial shortlist, not a traffic ranking.</p>
      </header>
      <p className={panel + " text-sm text-secondary"}>Recent means {year-2} onward. The check uses learner-facing catalogue links, not an exam-board release calendar or link-health scan. It excludes specimens, legacy and modified papers, and does not assume an unlisted sitting has been released. A course page instead of a direct PDF may be intentional.</p>
      <form action={coveragePath} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-semibold">Qualification
          <select name="level" defaultValue={filter} className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base">
            <option value="">All qualifications</option>
            {[...new Set(validRoutes.map(row=>row.level))].map(level=><option key={level} value={level}>{levelLabels[level]}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">Show
          <select name="view" defaultValue={view} className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-3 text-base">
            <option value="review">Needs review</option><option value="all">All checked courses</option>
          </select>
        </label>
        <button className="min-h-11 rounded-xl border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent">Apply filters</button>
      </form>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[[matches.length,"Courses checked"],[matches.filter(x=>!x.spec).length,"No direct PDF identified"],[matches.filter(x=>x.missingSchemes.length).length,"Courses with missing schemes"],[matches.filter(x=>!x.recentCount).length,"No recent papers linked"]].map(([count,label])=>
          <div key={label} className={panel}><strong className="block text-2xl tabular-nums">{count}</strong><span className="text-sm text-secondary">{label}</span></div>)}
      </div>
      <h2 className="font-bold">{view === "all" ? "Checked courses" : "Review queue"} · {visible.length}</h2>
      {visible.length ? <ul className="grid gap-3">{visible.map(row=>{
        const queue = [
          ...row.missingSchemes.map(paper => ({ paper, missing: "Mark scheme not linked" })),
          ...row.missingPapers.map(paper => ({ paper, missing: "Question paper not linked" })),
        ];
        return <li key={row.key} className={panel}>
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <div>
              <p className="text-xs font-semibold text-accent">{levelLabels[row.level]} · {row.examBoard.name}</p>
              <h3 className="text-lg font-bold">{row.name}</h3>
            </div>
            <span className="text-xs text-secondary">{needsReview(row) ? "Needs review" : "No gaps flagged by this check"}</span>
          </div>
          <div className="mt-2 grid gap-2 text-sm text-secondary sm:grid-cols-3">
            <p><strong className="block text-foreground">Specification</strong>{row.spec ? "Direct PDF linked" : row.specCount ? "No direct PDF identified" : "No syllabus link listed"}</p>
            <p><strong className="block text-foreground">Latest linked sitting</strong>{row.latest ?? "None found"} · {row.recentCount} recent {row.recentCount === 1 ? "paper" : "papers"}</p>
            <p><strong className="block text-foreground">Known recent file gaps</strong>{row.missingSchemes.length} mark scheme{row.missingSchemes.length === 1 ? "" : "s"} · {row.missingPapers.length} question paper{row.missingPapers.length === 1 ? "" : "s"}</p>
          </div>
          {row.note && <p className="mt-2 text-xs text-secondary">{row.note}</p>}
          {queue.length > 0 && <details className="mt-2 text-sm">
            <summary className="min-h-10 cursor-pointer py-2 font-semibold">See exact files to check ({queue.length})</summary>
            <ul className="space-y-1 pl-4 list-disc">
              {queue.map(({paper,missing})=><li key={pastPaperKey(paper)+missing}>{paper.session} · {paper.title}{paper.code ? ` · ${paper.code}` : ""} · {missing}</li>)}
            </ul>
          </details>}
          <div className="mt-2 flex flex-wrap gap-x-4">
            <Link href={row.key} className={linkStyle}>Course and specification</Link>
            <Link href={row.key+"/past-papers"} className={linkStyle}>Public papers</Link>
            <Link href={"/staff/past-papers?"+new URLSearchParams({level:row.level, subject:row.subject, board:row.board})} className={linkStyle}>Manage papers</Link>
          </div>
        </li>;
      })}</ul> : <p className={panel+" text-sm text-secondary"}>No courses match these filters. Choose “All checked courses” to see coverage.</p>}
    </div>
  );
}
