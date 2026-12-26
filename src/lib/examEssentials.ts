import timetable from "./examRunway2027.json";
import type { BoardExam } from "./examRunway";
import type { CourseOverviewVariant } from "./courseOverview/model";
import type { PastPaper } from "./pastPapers";

import { officialTimetableLink, timetableVerification } from "./examTimetableSources";

const timetableSources: Record<string, string> = timetable.sources;
const officialHosts = [
  "aqa.org.uk", "ocr.org.uk", "pearson.com", "cambridgeinternational.org", "cambridge.org",
  "wjec.co.uk", "eduqas.co.uk", "ccea.org.uk", "oxfordaqa.com", "ibo.org", "collegeboard.org",
  "sqa.org.uk", "ncfe.org.uk", "cityandguilds.com",
];
export function isOfficialEssentialsSource(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      officialHosts.some(host => url.hostname === host || url.hostname.endsWith("." + host));
  } catch {
    return false;
  }
}

export function officialExamsForPath(path: string) {
  return (timetable.exams as BoardExam[])
    .filter(exam => exam.subjectPath === path && isOfficialEssentialsSource(timetableSources[exam.source] ?? ""))
    .map(exam => ({ ...exam, sourceUrl: officialTimetableLink(exam) ?? timetableSources[exam.source], sourceVerification:timetableVerification(exam.source) }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.session.localeCompare(b.session) || (a.publishedStart??"").localeCompare(b.publishedStart??"") || a.title.localeCompare(b.title));
}

const matchingRequirement = /\b(?:equipment|materials|calculators?|formulae?|booklets?|coursework|nea|practicals?|practical endorsement|fieldwork|oral|speaking|performance|portfolio|assignments?)\b/i;
const materialLabel = /\b(?:formulae? (?:sheet|booklet)|(?:data|statistics|statistical|equation) (?:sheet|booklet|tables)|(?:formulae?|formulae? and statistical) tables|formulae? and statistical tables booklet)\b/i;
const aqa2027Sheets = "https://www.aqa.org.uk/news/gcse-maths-sciences-formulae-equation-sheets-2027-28";
const ocr2027Sheets = "https://www.ocr.org.uk/administration/support-and-tools/subject-updates/formulae-equation-sheets-763224/";
const currentSheetByCode: Record<string, { label: string; url: string; sitting: string }> = {
  "8300": { label: "AQA formula sheets (Foundation and Higher)", url: aqa2027Sheets, sitting: "2027 exams" },
  "8365": { label: "AQA Further Maths formula sheet", url: aqa2027Sheets, sitting: "2027 exams" },
  "8463": { label: "AQA Physics equations sheet", url: aqa2027Sheets, sitting: "2027 exams" },
  "8464": { label: "AQA Trilogy physics equations sheet", url: aqa2027Sheets, sitting: "2027 exams" },
  "8465": { label: "AQA Synergy equations sheet", url: aqa2027Sheets, sitting: "2027 exams" },
  "J560": { label: "Cambridge OCR formula sheets (Foundation and Higher)", url: ocr2027Sheets, sitting: "June and November 2027" },
  "6993": { label: "Cambridge OCR FSMQ extra formula sheet", url: ocr2027Sheets, sitting: "June 2027" },
  "J249": { label: "Cambridge OCR Gateway Physics equation sheet", url: ocr2027Sheets, sitting: "June 2027" },
  "J259": { label: "Cambridge OCR Twenty First Century Physics equation sheet", url: ocr2027Sheets, sitting: "June 2027" },
  "J250": { label: "Cambridge OCR Gateway Combined Science data and equation sheets", url: ocr2027Sheets, sitting: "June 2027" },
  "J260": { label: "Cambridge OCR Twenty First Century Combined Science data and equation sheets", url: ocr2027Sheets, sitting: "June 2027" },
};

export function examEssentials(path: string, variants: readonly CourseOverviewVariant[], papers: readonly PastPaper[]) {
  const officialExams = officialExamsForPath(path);
  const briefs = variants.flatMap(variant => {
    const sources = variant.sources.filter(source => isOfficialEssentialsSource(source.href));
    if (!sources.length) return [];
    const requirements = variant.requirements.filter(r => matchingRequirement.test(r.label) || matchingRequirement.test(r.text));
    return requirements.length ? [{ id: variant.id, name: variant.name, code: variant.code, sources, requirements }] : [];
  });
  const links = new Map<string, { label: string; url: string; sitting: string; paper: string; code?: string }>();
  const level = path.split("/")[1];
  for (const paper of [...papers].sort((a, b) => b.year - a.year || Number(/Nov|Oct|Dec/i.test(b.session)) - Number(/Nov|Oct|Dec/i.test(a.session)))) {
    if (paper.legacy || paper.modified || (paper.kind && paper.kind !== "past")) continue;
    if (paper.qualificationLevel && paper.qualificationLevel !== level) continue;
    for (const file of paper.extras ?? []) {
      if (!materialLabel.test(file.label) || !isOfficialEssentialsSource(file.url) || links.has(file.url)) continue;
      links.set(file.url, { ...file, sitting: paper.session, paper: paper.title, code: paper.code });
    }
  }
  const board = path.split("/")[3];
  const currentMaterials = [...new Set(variants.map(variant => variant.code.trim().toUpperCase()))].flatMap(code => {
    const sheet = currentSheetByCode[code];
    if (!sheet) return [];
    const issuer = sheet.url.startsWith(aqa2027Sheets) ? "aqa" : "ocr";
    return board === issuer || (issuer === "ocr" && (board === "ocr-a" || board === "ocr-b")) ? [{ ...sheet, code }] : [];
  });
  return { officialExams, briefs, materials: [...links.values()].slice(0, 5), currentMaterials };

}

/** Earliest future date on the published timetable for this exact course. */
export function nextOfficialSitting(path: string, now: Date = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone:"Europe/London", year:"numeric", month:"2-digit", day:"2-digit" }).format(now);
  return officialExamsForPath(path).find(exam => exam.date >= today);
}
