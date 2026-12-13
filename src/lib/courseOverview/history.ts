import type { CourseOverviewVariant, OverviewOption } from "./model";

const history = "https://www.aqa.org.uk/subjects/history/a-level/history-7042";
const british = new Set(["1C", "1D", "1F", "1G", "1J", "2A", "2B", "2D", "2E", "2M", "2S"]);
function choices(rows: [string, string][]): OverviewOption[] {
  return rows.map(([code, title]) => ({ code, title, british: british.has(code) }));
}

export const aqaALevelHistory: CourseOverviewVariant[] = [{
  id: "a-level",
  name: "A Level History",
  code: "7042",
  summary: "Two written exams and one independently researched coursework investigation. Your centre chooses one breadth option and one depth option; you don’t study every topic listed.",
  assessments: [
    { id: "breadth", label: "Paper 1 · Breadth study", code: "Component 1", minutes: 150, marks: 80, weight: "40%", summary: "Study change across roughly a century. Answer one compulsory question on historical interpretations (30 marks), then two of three essays (25 marks each)." },
    { id: "depth", label: "Paper 2 · Depth study", code: "Component 2", minutes: 150, marks: 80, weight: "40%", summary: "Study one period in depth. Answer one compulsory question on primary or contemporary sources (30 marks), then two of three essays (25 marks each)." },
    { id: "nea", label: "Historical investigation", code: "Component 3 · Coursework", marks: 40, weight: "20%", summary: "An independent 3,500–4,500 word investigation. Your teacher marks it and AQA moderates it." },
  ],
  options: [
    { label: "Paper 1 · Breadth options", intro: "Choose one of these for Component 1. The labels below are shortened; the official specification lists each option’s full content.", choices: choices([
      ["1A", "The Crusades, c.1071–1204"],
      ["1B", "Spain and the Age of Discovery, 1469–1598"],
      ["1C", "Tudor England, 1485–1603"],
      ["1D", "The crisis of monarchy in Stuart Britain, 1603–1702"],
      ["1E", "Absolutism and Enlightenment in Russia, 1682–1796"],
      ["1F", "Industrialisation and society in Britain, c.1783–1885"],
      ["1G", "Change and transformation in Britain, c.1851–1964"],
      ["1H", "Russia under the Tsars and Communists, 1855–1964"],
      ["1J", "The British Empire, c.1857–1967"],
      ["1K", "The USA’s rise as a superpower, 1865–1975"],
      ["1L", "Germany’s search for political stability, 1871–1991"],
    ]) },
    { label: "Paper 2 · Depth options", intro: "Choose one for Component 2. Check the pairing rules below before matching it with your breadth option.", choices: choices([
      ["2A", "Royal authority under the Angevin kings, 1154–1216"],
      ["2B", "The Wars of the Roses, 1450–1499"],
      ["2C", "Europe’s Reformation, c.1500–1564"],
      ["2D", "The Church and religious conflict in England, c.1529–c.1570"],
      ["2E", "The English Revolution, 1625–1660"],
      ["2F", "Louis XIV, France and Europe, 1643–1715"],
      ["2G", "The founding of the USA, 1760–1801"],
      ["2H", "The French Revolution, 1774–1815"],
      ["2J", "A divided America, c.1845–1877"],
      ["2K", "International relations and conflict, c.1890–1941"],
      ["2L", "Fascism and Italy, c.1900–1945"],
      ["2M", "War, welfare and change in Britain, 1906–1957"],
      ["2N", "Russian revolution and dictatorship, 1917–1953"],
      ["2O", "Germany from democracy to Nazism, 1918–1945"],
      ["2P", "China’s transformation, 1936–1997"],
      ["2Q", "The American Dream: ideals and reality, 1945–1980"],
      ["2R", "The Cold War, c.1945–1991"],
      ["2S", "Modern Britain takes shape, 1951–2007"],
      ["2T", "Communism in crisis: the USSR and its empire, 1953–2000"],
    ]) },
  ],
  requirements: [
    { label: "Paper combinations and coverage", text: "Pair one British option with one non-British option. Two otherwise eligible pairs are banned: 1C with 2C, and 1D with 2F. Study more than one country and cover a chronological range of at least 200 years across the two exam topics and the investigation." },
    { label: "Independent investigation", text: "Choose a question set in the context of about a century. It must not duplicate material from either of your exam options. Evaluate three primary sources across at least two different types and compare and evaluate two historical interpretations. Your centre checks the proposed question and handles approval." },
  ],
  sources: [
    { label: "AQA subject page", href: history },
    { label: "AQA specification and full option topics", href: history + "/specification" },
    { label: "AQA exam structure and option rules", href: history + "/specification/specification-at-a-glance" },
    { label: "AQA coursework requirements", href: history + "/specification/subject-content/component-3-historical-investigation-non-exam-assessment" },
  ],
}];
