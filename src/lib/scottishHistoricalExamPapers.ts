import examIndex from "./paperArchives/addons/nls-scottish-exam-index.json";
import type { ArchiveResource, WithdrawalCollection } from "./withdrawnQualificationCatalogue";

type Volume = readonly [year: number, source: string, pageCount: number];
type PaperReference = readonly [volumeId: string, page: number, heading: string, companion: 0 | 1];
type ExamIndex = Readonly<{
  volumes: Readonly<Record<string, Volume>>;
  subjects: Readonly<Record<string, Readonly<Record<string, readonly PaperReference[]>>>>;
}>;
const index = examIndex as unknown as ExamIndex;
const nlsDataset = "https://data.nls.uk/data/digitised-collections/scottish-exams/";
const publicDomain = "https://creativecommons.org/publicdomain/mark/1.0/";
const ccBy = "https://creativecommons.org/licenses/by/4.0/";
const hostedVolumes = new Set(["143841024", "129599930", "129599931", "129599932"]);

const categories: Record<string, { title: string; summary: string }> = {
  "scottish-leaving-certificate": {
    title: "Scottish Leaving Certificate",
    summary: "Original public exam scans from the National Library of Scotland. Each link opens the exact paper page in a historical exam volume.",
  },
  "scottish-day-school-certificate": {
    title: "Scottish Day School Certificate",
    summary: "The Day School Certificate's general papers, identified separately within digitised Scottish examination volumes.",
  },
  "scottish-certificate-of-education-historical": {
    title: "Scottish Certificate of Education (1962–63)",
    summary: "Early Scottish Certificate of Education papers, including the Ordinary and Higher grades. These are not current Scottish qualifications.",
  },
};

export const scottishHistoricalExamPapers: readonly WithdrawalCollection[] =
  Object.entries(index.subjects).flatMap(([id, subjects]) => {
    const category = categories[id];
    if (!category) return [];
    return [{
      id, scope: "Scotland · Historical examinations", ...category,
      sources: [
        { label: "National Library of Scotland · Scottish School Exam Papers", href: nlsDataset },
        { label: "Rights: up to 1948, no known copyright restrictions", href: publicDomain },
        { label: "Rights: from 1949, Creative Commons Attribution 4.0", href: ccBy },
      ],
      records: Object.entries(subjects).map(([title, references]) => ({
        title, detail: "Scans supplied by the National Library of Scotland. Paper links open the relevant page in a complete exam volume.",
        resources: references.flatMap<ArchiveResource>(([id, page, heading, companion]) => {
          const volume = index.volumes[id];
          if (!volume) return [];
          const [year, volumeUrl, pageCount] = volume;
          if (!Number.isInteger(page) || page < 1 || page > pageCount) return [];
          const source = `${volumeUrl}#page=${page}`;
          const label = companion ? `${year} paper insert or companion · ${heading}` : `${year} question paper · ${heading}`;
          if (!hostedVolumes.has(id)) return [{ label, href: source }];
          return [{
            label, href: `/archive-documents/nls/${id}.pdf#page=${page}`,
            attribution: {
              source, licence: year < 1949 ? publicDomain : ccBy,
              licenceLabel: year < 1949 ? "Public Domain Mark 1.0" : "CC BY 4.0",
              notice: "National Library of Scotland, Scottish School Exam Papers, 2019. Unaltered scan.",
            },
          }];
        }),
      })),
    }];
  });
