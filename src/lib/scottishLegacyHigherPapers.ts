import arrangements from "./paperArchives/addons/scottish-pre-cfe-course-arrangements.json";
import papers from "./paperArchives/addons/scottish-pre-cfe-legacy-papers.json";
import type { ArchiveResource, WithdrawalCollection } from "./withdrawnQualificationCatalogue";

const qualifications = {
  "scottish-higher-legacy": { title: "Scottish Higher (legacy specification)", scope: "Scotland · SQA Higher · Pre-CfE" },
  "scottish-advanced-higher-legacy": { title: "Scottish Advanced Higher (legacy specification)", scope: "Scotland · SQA Advanced Higher · Pre-CfE" },
} as const;
const records = papers as Readonly<Record<keyof typeof qualifications, Readonly<Record<string, readonly ArchiveResource[]>>>>;
const legacyArrangements = arrangements as Readonly<Partial<Record<keyof typeof qualifications, Readonly<Record<string, readonly ArchiveResource[]>>>>>;
const scopeSource = "https://www.gov.scot/publications/oecd-independent-review-curriculum-excellence-2020-2021-initial-evidence-pack/pages/4/";

export const scottishLegacyHigherPapers: readonly WithdrawalCollection[] =
  (Object.keys(qualifications) as (keyof typeof qualifications)[]).map((id) => ({
    id, ...qualifications[id],
    classification: "superseded-specification",
    summary: "Course arrangements, papers and marking instructions from superseded specifications. Current Higher and Advanced Higher courses still exist and are not represented in this section.",
    sources: [
      { label: "Scottish Government · Curriculum for Excellence qualification changes", href: scopeSource },
      { label: "Education Scotland · Transition to new qualifications (2014)", href: "https://education.gov.scot/media/hqxjg2dz/sqacfeparentsguidejun14.pdf#page=6" },
    ],
    records: Array.from(new Set([...Object.keys(records[id] ?? {}), ...Object.keys(legacyArrangements[id] ?? {})])).map(title => ({
      title,
      detail: "Verified historical Scottish Qualifications Authority documents. Course arrangements open on the awarding body’s site. Papers and marking instructions may be originals retained in a public archive.",
      resources: [...(legacyArrangements[id]?.[title] ?? []), ...(records[id]?.[title] ?? [])],
    })),
  }));
