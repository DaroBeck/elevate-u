import { archivedQualifications, qualificationArchivePath } from "./qualificationArchive";
import { ocrFoundationsSpecification } from "./paperArchives/ocrFsmqRoutes";
import { withdrawalCollections, type ArchiveResource, type WithdrawalRecord } from "./withdrawnQualificationCatalogue";
import { historicalArchiveSubjects, historicalPlaceholderTitles } from "./withdrawnQualificationHistorical";
import { recoveredWithdrawnDocuments, withdrawnDiscoveryFolders } from "./paperArchives/freeExamPapersArchive";
import { additionalArchiveResources, archivedExamCodes } from "./withdrawnQualificationDocuments";

export const archiveSubjectKey = (record: Pick<WithdrawalRecord, "title">) => record.title
  .toLowerCase().normalize("NFKD").replace(/\p{Mark}/gu, "")
  .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const archiveResourcePath = (category: string, subject: string) =>
  `${qualificationArchivePath}/${category}/${subject}/resources`;
export const archiveCategoryPath = (category: string) => `${qualificationArchivePath}?category=${category}#${category}`;

const standalone = {
  id: "fsmq", title: "OCR FSMQ", scope: "Level 2 · OCR",
  summary: "The withdrawn Intermediate FSMQ. The current Level 3 Additional Mathematics qualification is separate.",
  sources: [],
  records: archivedQualifications.map(item => ({
    title: item.title, code: item.code, date: item.lastAssessment, detail: item.summary,
    source: item.source, resources: [
      {label: "OCR 6989 specification (PDF)", href: ocrFoundationsSpecification},
      {label: "Browse all available 6989 past papers", href: item.href},
    ],
  })),
};

export const archiveResourceCollections = [
  standalone,
  ...withdrawalCollections.map(section => section.id === "historical-uk" ? {
    ...section, records: section.records.filter(record => !historicalPlaceholderTitles.has(record.title)),
  } : section),
  ...historicalArchiveSubjects,
];

const index = new Map(archiveResourceCollections.map(group => [
  group.id, { group, subjects: new Map(group.records.map(record => [archiveSubjectKey(record), record])) },
]));

export function getArchiveResourceEntry(category: string, subject: string) {
  const collection = index.get(category);
  const record = collection?.subjects.get(subject);
  if (!collection || !record) return null;
  const { group } = collection;
  const key = `${category}/${subject}`;
  const code = record.code || archivedExamCodes[key];
  const resources = [...(record.resources ?? []), ...(additionalArchiveResources[key] ?? []),
    ...(code && additionalArchiveResources[`${category}/${code}`] || []),
    ...recoveredWithdrawnDocuments(category, subject, code)];
  const seen = new Set<string>();
  const unique = resources.filter(resource => {
    const signature = /^https:\/\/(?:www\.)?cambridgeinternational\.org\/images\//i.test(resource.href)
      ? resource.href.toLowerCase().replace("://www.","://")
      : resource.href;
    if (seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
  return { group, record, code, subject, resources: unique, discovery: withdrawnDiscoveryFolders(category, subject, code), path: archiveResourcePath(category, subject) };
}

export function archiveDirectoryEntries() {
  return archiveResourceCollections.map(group => ({
    id: group.id, title: group.title, summary: group.summary, scope: group.scope,
    records: group.records.map(record => {
      const subject = archiveSubjectKey(record);
      const entry = getArchiveResourceEntry(group.id, subject);
      return { subject, title: record.title, code: entry?.code, date: record.date, detail: record.detail, hasMaterials: !!entry?.resources.length };
    }).sort((a,b)=>a.title.localeCompare(b.title,"en")),
  }));
}

export type ArchiveDirectory = ReturnType<typeof archiveDirectoryEntries>;
export type ArchiveResourceEntry = NonNullable<ReturnType<typeof getArchiveResourceEntry>>;

export function isExamMaterial(resource: ArchiveResource) {
  return /(?:\bpast (?:exam |question )?papers?\b|\bpapers?\b|\bmark(?:ing)? (?:schemes?|instructions)\b|examiner.?s? reports?|exam commentary|free.response questions)/i.test(resource.label)
    && !/past-paper finder/i.test(resource.label);
}
