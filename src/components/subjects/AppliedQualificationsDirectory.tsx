import { DocumentLink } from "@/components/shared/DocumentLink";
import { tLevelSupplementalResources } from "@/lib/tLevelSupplementalResources";
import Link from "next/link";
import { appliedFamily } from "@/lib/qualificationFamilies";
import { addedQualifications } from "@/lib/qualificationAdditions";
import { examBoardsFor, slugify } from "@/lib/subjects";

const copy = {
  "t-levels": {
    title: "T Levels",
    description: "Browse the T Levels covered on ElevateU. If you started under an older specification, check the legacy-cohort section.",
    source: "https://www.tlevels.gov.uk/students/subjects",
    sourceLabel: "Official T Level subject list",
  },
  btecs: {
    title: "BTECs",
    description: "Browse the Pearson BTECs covered on ElevateU by level, subject and qualification code. Course pages link to official specifications and any public assessment resources listed here.",
    source: "https://qualifications.pearson.com/en/qualifications/btec.html",
    sourceLabel: "Official Pearson BTEC qualifications",
  },
} as const;

export function AppliedQualificationsDirectory({family}: {family: keyof typeof copy}) {
  const {title, description, source, sourceLabel} = copy[family];
  const rows = addedQualifications.flatMap(row => {
    if ((row.level !== "level-2" && row.level !== "level-3") || appliedFamily(row.subject) !== family) return [];
    const slug = slugify(row.subject);
    if (!examBoardsFor(row.level, row.subject).some(board => board.code === row.board.code)) return [];
    return [{...row, href: `/${row.level}/${slug}/${row.board.code}`}];
  });
  const unique = [...new Map(rows.map(row => [row.href, row])).values()]
    .sort((a, b) => a.subject.localeCompare(b.subject, "en-GB"));
  const groups = family === "t-levels" ? [
    { title: "Current courses", rows: unique.filter(row => !row.subject.endsWith("(legacy cohort)")) },
    { title: "Legacy cohorts", rows: unique.filter(row => row.subject.endsWith("(legacy cohort)")) },
  ] : [
    { title: "Level 2", rows: unique.filter(row => row.level === "level-2") },
    { title: "Level 3", rows: unique.filter(row => row.level === "level-3") },
  ];
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:py-16">
      <h1 className="brand-underline text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm text-secondary sm:text-base">{description}</p>
      <a href={source} className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">{sourceLabel}</a>
      <div className="mt-8 space-y-8">
        {groups.filter(group => group.rows.length).map(group => (
          <section key={group.title}>
            <h2 className="text-lg font-bold text-foreground">{group.title}</h2>
            <ul className="mt-3 divide-y divide-[var(--surface-border)] rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)]">
              {group.rows.map(row => (
                <li key={row.href}>
                  <Link href={row.href} className="flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-lg px-4 py-3 text-sm font-medium text-foreground hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-accent">
                    <span className="min-w-0"><span>{row.subject.replace(/^T Level:\s*/, "").replace(/ \(legacy cohort\)$/, "")}</span>{row.note && <span className="mt-1 block text-xs font-normal text-secondary">{row.note}</span>}</span>
                    <span className="text-xs text-secondary">{row.board.name}{row.format ? ` · ${row.format}` : ""}{row.syllabusCode ? ` · ${row.syllabusCode}` : ""}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {family === "t-levels" && tLevelSupplementalResources.length > 0 && (
        <section className="mt-10" aria-labelledby="additional-t-level-resources">
          <h2 id="additional-t-level-resources" className="text-lg font-bold">More official T Level resources</h2>
          <p className="mt-1 text-sm text-secondary">Specifications and public assessment support for other pathways. Check the edition against your teaching cohort.</p>
          <div className="mt-3 space-y-2">
            {tLevelSupplementalResources.map(course => (
              <details key={course.slug} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-4">
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent">{course.title}{course.code ? " · " + course.code : ""}</summary>
                <a href={course.source} className="text-sm text-accent underline">Official {course.board} course page</a>
                <ul className="my-2 divide-y divide-[var(--surface-border)]">
                  {course.docs.map(doc => <li key={doc.url}>
                    <DocumentLink href={doc.url} className="inline-flex min-h-11 items-center text-sm text-accent underline">{doc.label}</DocumentLink>
                  </li>)}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
