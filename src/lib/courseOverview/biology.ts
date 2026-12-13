import type { CourseOverviewVariant, OverviewTopic } from "./model";

const aqa = "https://www.aqa.org.uk/subjects/biology/gcse/biology-8461";
const aqaExamFormat = "Multiple choice, structured and short-answer questions, plus some longer written responses.";
const paperOne = "paper-1";
const paperTwo = "paper-2";

export const aqaGcseBiology: CourseOverviewVariant[] = [{
  id: "gcse",
  name: "GCSE Biology",
  code: "8461",
  summary: "Two written exams, taken at the end of the course in the same series. Both are taken at the same tier: Foundation (8461F) or Higher (8461H).",
  assessments: [
    { id: paperOne, label: "Paper 1", code: "8461/1F or 8461/1H", minutes: 105, marks: 100, weight: "50%", summary: "Topics 1–4, with skills and key ideas from across the course. " + aqaExamFormat },
    { id: paperTwo, label: "Paper 2", code: "8461/2F or 8461/2H", minutes: 105, marks: 100, weight: "50%", summary: "Topics 5–7, with skills and key ideas from across the course. " + aqaExamFormat },
  ],
  topicNote: "These are the main topics listed for each paper. Core biological ideas and practical and data skills can be applied in unfamiliar contexts.",
  topics: [
    { number: "1", title: "Cell biology", assessedIn: [paperOne] },
    { number: "2", title: "Organisation", assessedIn: [paperOne] },
    { number: "3", title: "Infection and response", assessedIn: [paperOne] },
    { number: "4", title: "Bioenergetics", assessedIn: [paperOne] },
    { number: "5", title: "Homeostasis and response", assessedIn: [paperTwo] },
    { number: "6", title: "Inheritance, variation and evolution", assessedIn: [paperTwo] },
    { number: "7", title: "Ecology", assessedIn: [paperTwo] },
    { number: "8", title: "Key ideas", assessedIn: [paperOne, paperTwo], note: "These underpin the course and can be applied in either paper. There is no separate paper for this section." },
  ],
  requirements: [
    { label: "Ten required practicals", text: "You must carry out all ten and keep a record of the work. At least 15% of the GCSE marks assess practical knowledge or skills in the written exams. There is no separate practical exam or coursework mark. The labels below show each practical’s main topic, not a prediction of what will appear in a particular paper.", items: [
      { text: "1 · Light microscopy", assessedIn: "Paper 1 topic" },
      { text: "2 · Antimicrobials and bacterial growth (Biology only)", assessedIn: "Paper 1 topic" },
      { text: "3 · Osmosis in plant tissue", assessedIn: "Paper 1 topic" },
      { text: "4 · Food tests", assessedIn: "Paper 1 topic" },
      { text: "5 · How pH affects amylase", assessedIn: "Paper 1 topic" },
      { text: "6 · Light intensity and photosynthesis", assessedIn: "Paper 1 topic" },
      { text: "7 · Human reaction time", assessedIn: "Paper 2 topic" },
      { text: "8 · Seedling responses to light or gravity (Biology only)", assessedIn: "Paper 2 topic" },
      { text: "9 · Sampling population size and distribution", assessedIn: "Paper 2 topic" },
      { text: "10 · Temperature and decay (Biology only)", assessedIn: "Paper 2 topic" },
    ] },
    { label: "Tier and topic choices", text: "Your centre enters you for Foundation or Higher, and both papers must be at that tier. There are no optional topic units. Check the Higher Tier labels in the specification for the extra material." },
  ],
  sources: [
    { label: "AQA subject page", href: aqa },
    { label: "AQA specification and topics", href: aqa + "/specification/subject-content" },
    { label: "AQA exam structure", href: aqa + "/specification/specification-at-a-glance" },
    { label: "AQA practical assessment", href: aqa + "/specification/practical-assessment" },
  ],
}];

const pearson = "https://qualifications.pearson.com/en/qualifications/edexcel-international-gcses/";
const pLinear = "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Biology/2017/specification-and-sample-assessments/international-gcse-biology-2017-specification1.pdf";
const pModular = "https://qualifications.pearson.com/content/dam/pdf/International%20GCSE/Biology/2024/specification-and-sample-assessments/international-gcse-biology-modular-specification.pdf";
const living = ["Characteristics of life", "Variety and classification of living organisms"];
const structure1 = ["Levels of organisation", "Cell structure", "Biological molecules", "Movement across cell membranes", "Nutrition in plants and humans", "Respiration", "Gas exchange in plants and humans"];
const structure2 = ["Transport in plants and humans", "Excretion in plants and humans", "Coordination and response in plants and humans"];
const reproduction = ["Reproduction in plants and humans", "Inheritance: genes, chromosomes, cell division, variation and evolution"];
const ecology = ["Organisms in their environment", "Feeding relationships", "Ecosystem cycles", "Human effects on the environment"];
const resources = ["Food production", "Selective breeding", "Genetic modification", "Cloning"];
const topic = (number: string, title: string, assessedIn: string[], subtopics: string[]): OverviewTopic => ({ number, title, assessedIn, subtopics });
const pearsonPracticals = { label: "Practical skills, no coursework", text: "There is no separately marked practical or coursework submission. Practical skills are assessed in the written papers: for example, choosing variables, planning methods, taking measurements, interpreting results and evaluating a method. The specification shows practical examples in italics." };

export const edexcelInternationalBiology: CourseOverviewVariant[] = [{
  id: "linear",
  name: "Linear",
  code: "4BI1",
  summary: "Two untiered written exams taken together at the end of the course. A calculator is allowed on both papers.",
  assessments: [
    { id: paperOne, label: "Paper 1", code: "4BI1/1B", minutes: 120, marks: 110, weight: "61.1%", summary: "Tests the core (non-bold) statements across all five topics." },
    { id: paperTwo, label: "Paper 2", code: "4BI1/2B", minutes: 75, marks: 70, weight: "38.9%", summary: "Can test all five topics: both the core statements and the bold statements marked B in the specification." },
  ],
  topicNote: "The five broad topics are in scope for both papers. The difference is at the level of individual specification statements: look for the bold B statements, which are only assessed in Paper 2.",
  topics: [
    topic("1", "The nature and variety of living organisms", [paperOne, paperTwo], living),
    topic("2", "Structures and functions in living organisms", [paperOne, paperTwo], [...structure1, ...structure2]),
    topic("3", "Reproduction and inheritance", [paperOne, paperTwo], reproduction),
    topic("4", "Ecology and the environment", [paperOne, paperTwo], ecology),
    topic("5", "Use of biological resources", [paperOne, paperTwo], resources),
  ],
  requirements: [
    pearsonPracticals,
    { label: "Question style and route", text: "Expect multiple choice, short answers, calculations and extended written responses. There are no tiers or optional topics. If your centre has entered you for the modular qualification instead, use the Modular overview above." },
  ],
  sources: [
    { label: "Pearson linear subject page", href: pearson + "international-gcse-biology-2017.html" },
    { label: "Linear specification PDF", href: pLinear },
    { label: "Linear specification topics and B statements", href: pLinear + "#page=15" },
  ],
}, {
  id: "modular",
  name: "Modular",
  code: "4XBI1",
  summary: "Two untiered written units for eligible centres outside the UK. Units are assessed separately and a calculator is allowed on both.",
  assessments: [
    { id: "unit-1", label: "Unit 1", code: "4WBI1/1B", minutes: 100, marks: 90, weight: "50%", summary: "Living organisms and the first part of structure and function, from levels of organisation through gas exchange." },
    { id: "unit-2", label: "Unit 2", code: "4WBI2/1B", minutes: 100, marks: 90, weight: "50%", summary: "The rest of structure and function, plus reproduction and inheritance, ecology and biological resources." },
  ],
  topicNote: "Both units can assess core and bold B statements within their own content. Unlike the linear qualification, the two exams cover different groups of topics.",
  topics: [
    topic("1", "The nature and variety of living organisms", ["unit-1"], living),
    topic("2", "Structures and functions in living organisms, part 1", ["unit-1"], structure1),
    topic("3", "Structures and functions in living organisms, part 2", ["unit-2"], structure2),
    topic("4", "Reproduction and inheritance", ["unit-2"], reproduction),
    topic("5", "Ecology and the environment", ["unit-2"], ecology),
    topic("6", "Use of biological resources", ["unit-2"], resources),
  ],
  requirements: [
    pearsonPracticals,
    { label: "Unit entries and certification", text: "Your centre can enter you for the two units in either order and request certification (cash-in code 4XBI1) when you have the required results. Units may be resat. There are no optional topics." },
  ],
  sources: [
    { label: "Pearson modular subject page", href: pearson + "biology-2024-modular.html" },
    { label: "Modular specification PDF", href: pModular },
    { label: "Modular specification topic split", href: pModular + "#page=15" },
  ],
}];
