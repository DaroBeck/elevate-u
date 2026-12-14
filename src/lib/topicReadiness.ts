import type { BoardExam } from "./examRunway";

export const confidenceOptions = [
  ["not-started", "Not started"],
  ["needs-practice", "Needs practice"],
  ["confident", "Confident"],
] as const;
export type Confidence = typeof confidenceOptions[number][0];
export type Ratings = Record<string, Confidence>;
type Topic = readonly [id: string, title: string, examples?: string];
type PaperTopics = { groups: readonly Topic[]; scope: string; source: string };

const aqa = "/gcse/biology/aqa";
const edexcel = "/gcse/mathematics/edexcel";
const biologyPaper1: readonly Topic[] = [
  ["cell-biology","Cell biology","Cell structure, cell division and transport"],
  ["organisation","Organisation","Digestion, the circulatory system and plant transport"],
  ["infection","Infection and response","Communicable diseases, immunity and medicines"],
  ["bioenergetics","Bioenergetics","Photosynthesis and respiration"],
];
const biologyPaper2: readonly Topic[] = [
  ["homeostasis","Homeostasis and response","Nervous and hormonal coordination"],
  ["inheritance","Inheritance, variation and evolution","Reproduction, genetics and natural selection"],
  ["ecology","Ecology","Ecosystems, biodiversity and human impacts"],
];
const biologyShared: readonly Topic[] = [
  ["biology-key-ideas","Key ideas and practical skills","Applying core biology and interpreting evidence"],
];
const mathematics: readonly Topic[] = [
  ["number","Number","Fractions, decimals, indices and standard form"],
  ["algebra","Algebra","Expressions, equations, graphs and sequences"],
  ["ratio","Ratio, proportion and rates of change","Percentages, scale and proportional reasoning"],
  ["geometry","Geometry and measures","Angles, shapes, area, volume and trigonometry"],
  ["probability","Probability","Events, combined outcomes and tree diagrams"],
  ["statistics","Statistics","Collecting, displaying and interpreting data"],
];

export function topicsForPaper(exam?: BoardExam): PaperTopics | undefined {
  if (!exam) return;
  if (exam.subjectPath === aqa) {
    const paper1 = exam.codes.some(code => /^8461\/1[FH]$/.test(code));
    const paper2 = exam.codes.some(code => /^8461\/2[FH]$/.test(code));
    if (paper1 === paper2) return;
    return {
      groups:[...(paper1 ? biologyPaper1 : biologyPaper2), ...biologyShared],
      scope:"These are the main topics for this paper. Key ideas can be applied in either paper. Check the specification for your tier.",
      source:"https://www.aqa.org.uk/subjects/biology/gcse/biology-8461/specification/specification-at-a-glance",
    };
  }
  if (exam.subjectPath === edexcel) {
    const paper1 = exam.codes.some(code => /^1MA1\/1[FH]$/.test(code));
    const paper23 = exam.codes.some(code => /^1MA1\/[23][FH]$/.test(code));
    if(paper1 === paper23) return;
    return {
      groups:mathematics,
      scope:`This is a ${paper1 ? "non-calculator" : "calculator"} paper. Any topic in your tier can appear on any paper, so these ratings are shared across all three.`,
      source:"https://qualifications.pearson.com/content/dam/pdf/GCSE/mathematics/2015/specification-and-sample-assesment/gcse-maths-2015-specification.pdf",
    };
  }
}
export function confidenceKey(subjectPath:string, topic:string) {
  return `${subjectPath}:${topic}`;
}
export function parseConfidence(value:unknown): Ratings {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).filter(([key, rating]) =>
    /^\/gcse\/(biology\/aqa|mathematics\/edexcel):[a-z-]{1,40}$/.test(key) &&
    confidenceOptions.some(([id]) => rating === id)));
}
export function nextTopic(exam:BoardExam|undefined, ratings:Ratings) {
  if (!exam) return;
  const topics=topicsForPaper(exam)?.groups;
  const status=(topic:Topic)=>ratings[confidenceKey(exam.subjectPath,topic[0])];
  return topics?.find(t=>status(t)==="needs-practice") ??
    topics?.find(t=>status(t)==="not-started") ??
    topics?.find(t=>!status(t));
}
