import timetable from "./examRunway2027.json";
import type { BoardExam } from "./examRunway";
import type { CourseOverviewVariant } from "./courseOverview/model";
import type { PastPaper } from "./pastPapers";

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
    .map(exam => ({ ...exam, sourceUrl: timetableSources[exam.source] }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.session.localeCompare(b.session) || a.title.localeCompare(b.title));
}

const matchingRequirement = /\b(?:equipment|materials|calculators?|formulae?|booklets?|coursework|nea|practicals?|practical endorsement|fieldwork|oral|speaking|performance|portfolio|assignments?)\b/i;
const materialLabel = /\b(?:formulae? (?:sheet|booklet)|(?:data|statistics|statistical|equation) (?:sheet|booklet|tables)|(?:formulae?|formulae? and statistical) tables|formulae? and statistical tables booklet)\b/i;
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
  return { officialExams, briefs, materials: [...links.values()].slice(0, 5) };
}

/** Earliest future date on the published timetable for this exact course. */
export function nextOfficialSitting(path: string, now: Date = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone:"Europe/London", year:"numeric", month:"2-digit", day:"2-digit" }).format(now);
  return officialExamsForPath(path).find(exam => exam.date >= today);
}
