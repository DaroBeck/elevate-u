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
const scottishLeavingSources = [
  { label: "1917 examination papers · contemporary publication record (scan not yet located)", href: "https://deriv.nls.uk/dcn23/1686/0349/168603496.23.pdf#page=18" },
  { label: "1940 · national written examinations suspended (Hansard)", href: "https://hansard.parliament.uk/Commons/1940-12-17/debates/33ec5ea0-318d-43da-8c12-767d0e497ade/School-LeavingCertificates" },
  { label: "1946 · national written examinations resumed (Hansard)", href: "https://api.parliament.uk/historic-hansard/commons/1946/jun/06/public-education-scotland" },
];
const hostedVolumes = new Set([
  "129599958", "129599959", "129599960", "129599961",
  "129599962", "129599963", "129599964", "129599965",
  "129599966", "129599967", "129599969", "129599972",
  "129599973",
  "129599937", "129599938", "129599939", "129599940",
  "129599941", "129599942", "129599943", "129599944",
  "129599950", "129599951", "129599952", "129599953",
  "129599954", "129599955", "129599956", "129599957",
  "143841024", "129599930", "129599931", "129599932",
  "129599933", "129599934", "129599935", "129599936",
  "143841027", "143841028", "143841029", "143841030",
  "143841031", "143841032", "143841033", "143841034",
  "143841035", "143841036", "143841037", "143841038",
  "143841039",
  "129599968", "129599970", "129599971", "129599974", "129599975", "129599977", "129599978", "129599979", "129599980",
]);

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
        ...(id === "scottish-leaving-certificate" ? scottishLeavingSources : []),
        { label: "Rights: up to 1948, no known copyright restrictions", href: publicDomain },
        { label: "Rights: from 1949, Creative Commons Attribution 4.0", href: ccBy },
      ],
      records: Object.entries(subjects).map(([title, references]) => ({
        title, detail: id === "scottish-leaving-certificate"
          ? "Scans supplied by the National Library of Scotland. The 1917 papers were published, but we haven’t located a scan. The national written examination was suspended in 1940–1945 and resumed in 1946."
          : "Scans supplied by the National Library of Scotland. Paper links open the relevant page in a complete exam volume.",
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
