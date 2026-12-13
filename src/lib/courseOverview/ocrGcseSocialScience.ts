import type { CourseOverviewVariant, OverviewTopic } from "./model";

function course(
  name: string,
  code: string,
  pdf: string,
  marks: number,
  papers: [string, string],
  descriptions: [string, string],
  topics: OverviewTopic[],
  otherRequirements: CourseOverviewVariant["requirements"],
): CourseOverviewVariant[] {
  return [{
    id: "standard", name: `GCSE ${name}`, code,
    summary: "Two compulsory written papers of equal length and weighting.",
    assessments: papers.map((label, i) => ({
      id: `p${i + 1}`, label, code: `${code}/0${i + 1}`,
      minutes: 90, marks, weight: "50%", summary: descriptions[i],
    })),
    topics,
    requirements: [{ label: "Assessment route", text: "Both papers are required. There are no optional components or graded coursework." }, ...otherRequirements],
    sources: [
      { label: "Official specification PDF", href: `https://www.ocr.org.uk/Images/${pdf}.pdf` },
      { label: "OCR qualification and assessment summary", href: `https://www.ocr.org.uk/qualifications/gcse/${name.toLowerCase()}-${code.toLowerCase()}-from-2017/specification-at-a-glance/` },
    ],
  }];
}

const topic = (number: string, title: string, assessedIn: string[], subtopics?: string[]): OverviewTopic => ({ number, title, assessedIn, subtopics });

export const ocrGcseSocialScience: Record<string, CourseOverviewVariant[]> = {
  "gcse/business/ocr": course(
    "Business", "J204", "304213-specification-accredited-gcse-business-j204", 80,
    ["Business activity, marketing and people", "Operations, finance and influences on business"],
    ["Business planning and growth, how firms reach customers, and how they organise and develop their workforce.", "Production and service, finance, external influences and how different business functions work together."],
    [
      topic("1", "Business activity", ["p1"], ["Enterprise and entrepreneurship", "Planning and ownership", "Aims, objectives, stakeholders and growth"]),
      topic("2", "Marketing", ["p1"], ["Role of marketing", "Market research and segmentation", "Marketing mix"]),
      topic("3", "People", ["p1"], ["Human resources and organisational structures", "Communication and recruitment", "Motivation, training and employment law"]),
      topic("4", "Operations", ["p2"], ["Production and quality", "Sales, customer service and consumer law", "Location and suppliers"]),
      topic("5", "Finance", ["p2"], ["Sources of finance", "Revenue, costs, profit and loss", "Break-even and cash flow"]),
      topic("6", "Influences on business", ["p2"], ["Ethics and the environment", "Economic climate", "Globalisation"]),
      topic("7", "Interdependence across the business", ["p2"]),
    ],
    [{ label: "Synoptic assessment", text: "Paper 2 can draw on understanding from across the course. Quantitative business skills account for at least 10% of the total marks." }],
  ),
  "gcse/economics/ocr": course(
    "Economics", "J205", "306377-specification-accredited-gcse-economics-j205", 80,
    ["Introduction to economics", "National and international economics"],
    ["Economic agents and choices, markets and money.", "Government objectives and policies, international trade and the global economy."],
    [
      topic("1", "Introduction to economics", ["p1"], ["Consumers, producers and government", "Scarcity, choice and opportunity cost"]),
      topic("2", "The role of markets and money", ["p1"], ["Demand, supply and prices", "Competition, production and the labour market", "Money and financial markets"]),
      topic("3", "Economic objectives and the role of government", ["p2"], ["Growth, unemployment, income distribution and inflation", "Fiscal, monetary and supply-side policies", "Externalities and constraints on intervention"]),
      topic("4", "International trade and the global economy", ["p2"], ["Trade and the balance of payments", "Exchange rates", "Globalisation"]),
    ],
    [{ label: "Synoptic assessment", text: "Both papers can connect ideas from across the course. Expect to interpret economic data and use calculations as well as written arguments." }],
  ),
  "gcse/psychology/ocr": course(
    "Psychology", "J203", "309306-specification-accredited-gcse-psychology-j203", 90,
    ["Studies and applications in psychology 1", "Studies and applications in psychology 2"],
    ["Criminal psychology, development and psychological problems. The research methods section assesses planning an investigation.", "Social influence, memory, and sleep and dreaming. The research methods section asks students to respond to an unseen source."],
    [
      topic("", "Criminal psychology", ["p1"]),
      topic("", "Development", ["p1"]),
      topic("", "Psychological problems", ["p1"]),
      topic("", "Social influence", ["p2"]),
      topic("", "Memory", ["p2"]),
      topic("", "Sleep and dreaming", ["p2"]),
      topic("", "Brain and neuropsychology", ["p1", "p2"], ["Biological content is integrated into the topics, not a separate paper."]),
      topic("", "Research methods", ["p1", "p2"], ["Research design, ethics and sampling", "Data analysis and mathematical skills"]),
    ],
    [{ label: "Studies and research methods", text: "Study the named research and its applications. Research methods appear on both papers; at least 10% of total marks target maths relevant to psychological research." }],
  ),
};
