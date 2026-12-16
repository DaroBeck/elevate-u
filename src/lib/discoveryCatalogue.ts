import { allSubjectsForLevel, examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL, slugify, type Level } from "./subjects";
import { getCourseOverview } from "./courseOverview";
import { getExactPastPapers } from "./paperCatalog";
import { archiveFamily, archiveFamilyProfile, archiveTier } from "./paperPractice";
import { getSpecificationDocs } from "./specifications";
import { discoveryCode, type ComparedRoute, type DiscoveryCodeResult } from "./discoveryCode";

function describe(level: Level, name: string, board: {code:string; name:string}) {
  const slug = slugify(name);
  const path = "/" + [level, slug, board.code].join("/");
  const variants = getCourseOverview(level, slug, board.code) ?? [];
  const archive = getExactPastPapers(level, slug, board.code);
  const shortcuts = [
    ...(variants.length ? [{label:"Course overview",href:path+"?overview=1"}] : []),
    ...(archive?.papers.length || archive?.source ? [{label:"Past papers",href:path+"/past-papers"}] : []),
    ...getSpecificationDocs(level, slug, board.code).slice(0, 3).map(doc => ({label:doc.label,href:doc.url})),
  ];
  return { path, variants, archive, shortcuts };
}

type CodeRecord = DiscoveryCodeResult & { rank:number };
let index: Map<string, Map<string, CodeRecord>> | undefined;
function catalogueCodes() {
  if (index) return index;
  const next = new Map<string, Map<string, CodeRecord>>();
  for (const level of Object.keys(levelLabels) as Level[]) {
    for (const name of allSubjectsForLevel(level)) {
      if (name === OTHER_SUBJECTS_LABEL) continue;
      for (const board of examBoardsFor(level, name)) {
        const { path, variants, archive, shortcuts } = describe(level, name, board);
        const familyProfile = archiveFamilyProfile(path.slice(1), archive?.papers ?? []);
        const heading = [name, levelLabels[level], board.name].join(" · ");
        function add(value: string | undefined, match: string, rank: number, paperHref?:string) {
          const code = value && discoveryCode(value);
          if (!code) return;
          const routes = next.get(code) ?? new Map<string,CodeRecord>();
          const item = routes.get(path) ?? { path, heading, matches: [], shortcuts, rank };
          if (!item.matches.includes(match)) item.matches.push(match);
          item.rank = Math.min(item.rank, rank);
          if (paperHref && !item.shortcuts.some(link => link.label === "Matching past papers"))
            item.shortcuts = [{label:"Matching past papers",href:paperHref}, ...item.shortcuts];
          routes.set(path,item);
          next.set(code,routes);
        }
        for (const v of variants) {
          add(v.code,v.name + " · " + v.code,0);
          for (const a of v.assessments) {
            for (const code of a.code?.split(/\s*(?:,|;|\bor\b|\band\b|\s+\/\s+)\s*/i) ?? []) {
              add(code,a.label + " · " + v.name,1);
            }
          }
        }
        for (const paper of [...(archive?.papers ?? [])].sort((a,b) => Number(!!a.legacy)-Number(!!b.legacy))) {
          if (paper.modified) continue;
          if (!paper.code || !paper.questionPaper) continue;
          const params = new URLSearchParams({q:paper.code,spec:paper.legacy ? "legacy" : "current",tier:archiveTier(paper,familyProfile)});
          if (familyProfile) params.set("format",archiveFamily(paper,familyProfile.kind));
          if (paper.qualificationLevel) params.set("qualification",paper.qualificationLevel);
          add(paper.code,paper.group + (paper.legacy ? " (legacy)" : ""),paper.legacy ? 3 : 2,path+"/past-papers?"+params);
        }
      }
    }
  }
  index = next;
  return next;
}

export function searchExactCodes(input: string): DiscoveryCodeResult[] {
  const code = discoveryCode(input);
  if (!code) return [];
  return Array.from(catalogueCodes().get(code)?.values() ?? [])
    .sort((a,b) => a.rank-b.rank || a.heading.localeCompare(b.heading))
    .slice(0,25)
    .map(({ path, heading, matches, shortcuts }) => ({ path, heading, matches, shortcuts }));
}

const comparisonScience = new Set(["biology", "chemistry", "physics", "combined-science", "combined-double-science", "co-ordinated-sciences"]);
export function comparisonFor(level: Level, slug: string): ComparedRoute[] {
  const subjects = allSubjectsForLevel(level);
  const name = subjects.find(name => name !== OTHER_SUBJECTS_LABEL && slugify(name) === slug);
  if (!name) return [];
  const rows = (target: Level, subject: string, boardFilter?: Set<string>): ComparedRoute[] =>
    examBoardsFor(target, subject).filter(board => !boardFilter || boardFilter.has(board.code)).map(board => {
      const { path, variants, shortcuts } = describe(target, subject, board);
      return { path, board: board.name, level: levelLabels[target], subject, shortcuts, variants: variants.map(v => ({
        name: v.name, code: v.code, summary: v.summary,
        assessments: v.assessments.map(({ label, code, minutes, weight }) => ({ label, code, minutes, weight })),
        requirements: v.requirements.map(({ label, text }) => ({ label, text })),
      })) };
    });
  const base = rows(level, name);
  const boards = new Set(examBoardsFor(level, name).map(board => board.code));
  if (level === "as-level" || level === "a-level") {
    const other = level === "as-level" ? "a-level" : "as-level";
    const companion = allSubjectsForLevel(other).find(item => slugify(item) === slug);
    if (companion) base.push(...rows(other, companion, boards));
  }
  if ((level === "gcse" || level === "igcse") && comparisonScience.has(slug)) {
    const isCombined = !["biology", "chemistry", "physics"].includes(slug);
    for (const other of subjects) {
      const key = slugify(other);
      if (!comparisonScience.has(key) || key === slug) continue;
      const otherIsCombined = !["biology", "chemistry", "physics"].includes(key);
      if (isCombined !== otherIsCombined) base.push(...rows(level, other, boards));
    }
  }
  return base;
}
