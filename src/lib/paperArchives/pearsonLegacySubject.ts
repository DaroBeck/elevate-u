import data from "./addons/pearson-legacy-subjects.json";
import { pastPaperKey, type PastPaper, type SubjectPastPapers } from "../pastPapers";

const subjects = {
  "BI": [
    "biology",
    "edexcel-a",
    {
      "1": "Lifestyle, Transport, Genes and Health",
      "2": "Development, Plants and the Environment",
      "4": "The Natural Environment and Species Survival",
      "5": "Energy, Exercise and Coordination"
    }
  ],
  "CH": [
    "chemistry",
    "edexcel",
    {
      "1": "Core Principles of Chemistry",
      "2": "Application of Core Principles of Chemistry",
      "4": "General Principles of Chemistry I",
      "5": "General Principles of Chemistry II"
    }
  ],
  "PH": [
    "physics",
    "edexcel",
    {
      "1": "Physics on the Go",
      "2": "Physics at Work",
      "4": "Physics on the Move",
      "5": "Physics from Creation to Collapse"
    }
  ],
  "GE": [
    "geography",
    "edexcel",
    {
      "1": "Global Challenges",
      "2": "Geographical Investigations",
      "3": "Contested Planet",
      "4": "Geographical Research"
    }
  ],
  "EC": [
    "economics",
    "edexcel-a",
    {
      "1": "Competitive Markets",
      "2": "Managing the Economy",
      "3": "Business Economics and Economic Efficiency",
      "4": "The Global Economy"
    }
  ],
  "BS": [
    "business",
    "edexcel",
    {
      "1": "Developing New Business Ideas",
      "2": "Managing the Business",
      "3": "International Business",
      "4": "Making Business Decisions"
    }
  ],
  "PS": [
    "psychology",
    "edexcel",
    {
      "1": "Social and Cognitive Psychology",
      "2": "Understanding the Individual",
      "3": "Applications of Psychology",
      "4": "How Psychology Works"
    }
  ],
  "GP": [
    "politics",
    "edexcel",
    {
      "1": "People and Politics",
      "2": "Governing the UK",
      "3": "Key Themes in Political Analysis",
      "4": "Extended Themes in Political Analysis"
    }
  ]
} as const;

type UnitPrefix = keyof typeof subjects;
type CompactPaper = readonly [
  year: number, month: "January" | "June", code: string, part: string,
  qp: string, ms: string | null, er: string | null, minutes: number | null, marks: number | null,
  extras?: readonly (readonly [string, string])[],
];
function publishedUrl(token: string): string {
  const separator = token.indexOf("|");
  return "https://qualifications.pearson.com/content/dam/pdf/" + data.prefixes[Number(token.slice(0,separator))] + token.slice(separator+1);
}

const catalogue = new Map<string, PastPaper[]>();
const append = (key: string, paper: PastPaper) => {
  const existing = catalogue.get(key) ?? [];
  existing.push(paper);
  catalogue.set(key, existing);
};
for (const [year,month,code,part,qp,ms,er,minutes,marks,extras] of data.rows as unknown as readonly CompactPaper[]) {
  const prefix = code.slice(1,3) as UnitPrefix;
  const [subject,board,units] = subjects[prefix];
  const unit = Number(code.at(-1));
  const group = `Unit ${unit}`;
  const level = unit <= 2 ? "as-level" : "a-level";
  const title = (units as Readonly<Record<number, string>>)[unit];
  if (!title) continue;
  const paper: PastPaper = {
    year, session: `${month} ${year}`, code: `${code}/${part}`, group,
    title: `${group} · ${title}${part === "01R" ? " (regional)" : part === "01" ? "" : ` · ${part}`}`,
    qualificationLevel: level,
    legacy: true,
    questionPaper: publishedUrl(qp),
    ...(ms ? { markScheme: publishedUrl(ms) } : {}),
    ...(er ? { examinerReport: publishedUrl(er) } : {}),
    ...(minutes ? { durationMinutes: minutes } : {}),
    ...(marks ? { maxMarks: marks } : {}),
    ...(extras?.length ? { extras: extras.map(([label,token]) => ({label,url:publishedUrl(token)})) } : {}),
  };
  append(`a-level/${subject}/${board}`,paper);
  if (level === "as-level") append(`as-level/${subject}/${board}`,paper);
}

export function hasPearsonLegacySubject(key: string): boolean { return catalogue.has(key); }

function rowIdentity(paper: PastPaper): string | undefined {
  if (!paper.legacy || paper.modified || (paper.kind && paper.kind !== "past") || !paper.code) return;
  const match = /^(6[A-Z]{2}0[1-6])(?:\/([0-9][A-Z0-9]R?))?$/.exec(paper.code.toUpperCase().trim());
  return match ? `${paper.session.trim().toLowerCase()}|${match[1]}|${match[2] ?? "01"}` : undefined;
}

function useOriginalPublisher(previous: PastPaper, candidate: PastPaper): PastPaper {
  return {
    ...previous,
    savedProgressKey: pastPaperKey(previous),
    group: candidate.group, title: candidate.title,
    qualificationLevel: candidate.qualificationLevel,
    questionPaper: candidate.questionPaper,
    questionPaperLabel: undefined,
    questionPaperOutboundOnly: undefined,
    markScheme: candidate.markScheme ?? previous.markScheme,
    examinerReport: candidate.examinerReport ?? previous.examinerReport,
    extras: [...new Map([...(previous.extras ?? []), ...(candidate.extras ?? [])].map(item => [item.url,item])).values()],
    maxMarks: candidate.maxMarks ?? previous.maxMarks,
    durationMinutes: candidate.durationMinutes ?? previous.durationMinutes,
  };
}

export function addPearsonLegacySubject(
  key: string,
  archive: SubjectPastPapers | undefined,
  fullFallback?: SubjectPastPapers,
): SubjectPastPapers | undefined {
  const candidates = catalogue.get(key);
  if (!candidates?.length) return archive;
  const papers = [...(archive?.papers ?? [])];
  const historic = new Map<string, PastPaper>();
  for (const paper of fullFallback?.papers ?? []) {
    const id = rowIdentity(paper);
    if (id && !historic.has(id)) historic.set(id,paper);
  }
  for (const candidate of candidates) {
    const id = rowIdentity(candidate);
    if (!id) continue;
    const matches = papers.map((row,i) => ({row,i})).filter(({row}) => rowIdentity(row) === id);
    if (matches.length > 1) continue;
    if (matches.length === 1) {
      const {row,i} = matches[0];
      papers[i] = useOriginalPublisher(row,candidate);
    } else if (!papers.some(row => row.questionPaper === candidate.questionPaper)) {
      const prev = historic.get(id);
      papers.push(prev ? useOriginalPublisher(prev,candidate) : candidate);
    }
  }
  return { ...archive, papers };
}
