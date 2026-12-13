import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";

const base = "https://www.ocr.org.uk";
const sources = (slug: string, pdf: string) => [
  { label: "Cambridge OCR specification at a glance", href: `${base}/qualifications/gcse/${slug}/specification-at-a-glance/` },
  { label: "Cambridge OCR full specification", href: `${base}/Images/${pdf}` },
];
const paper = (id: string, label: string, code: string | undefined, minutes: number, marks: number, weight: string, summary: string): OverviewAssessment =>
  ({ id, label, code, minutes, marks, weight, summary });
const topics = (id: string, titles: string[]): OverviewTopic[] => titles.map(title => ({ title, assessedIn: [id] }));
const option = (label: string, intro: string, titles: string[]) => ({
  label, intro, choices: titles.map((title, index) => ({ code: String(index + 1), title })),
});
const fieldwork = {
  label: "Fieldwork",
  text: "Carry out fieldwork on at least two occasions, covering physical and human geography. Your centre must submit a fieldwork statement. Fieldwork skills are assessed in the written papers, not separately graded as coursework.",
};
const aGeo = ["Landscapes of the UK", "People of the UK", "UK environmental challenges"];
const aWorld = ["Ecosystems of the planet", "People of the planet", "Environmental threats to our planet"];
const bNature = ["Global hazards", "Changing climate", "Distinctive landscapes", "Sustaining ecosystems"];
const bPeople = ["Urban futures", "Dynamic development", "UK in the 21st century", "Resource reliance"];
const historyA = [
  ["Migration to Britain, c.1000–2010", "The impact of empire on Britain, 1688–c.1730; urban environments and migration"],
  ["Power: monarchy and democracy in Britain, c.1000–2014", "The English Reformation, c.1520–c.1550; Castles, c.1000–1750"],
  ["War and British society, c.790–2010", "Personal rule to restoration, 1629–1660; Castles, c.1000–1750"],
];
const historyB = [
  "The people’s health, c.1250 to the present", "Crime and punishment, c.1250 to the present", "Migrants to Britain, c.1250 to the present",
];
const britDepth = ["The Norman Conquest, 1065–1087", "The Elizabethans, 1580–1603", "Britain in peace and war, 1900–1918"];
const worldPeriod = ["Viking expansion, c.750–c.1050", "The Mughal Empire, 1526–1707", "The making of America, 1789–1900"];
const worldDepth = ["The First Crusade, c.1070–1100", "Aztecs and the Spanish conquest, 1519–1535", "Living under Nazi rule, 1933–1945"];
const rsSlug = "religious-studies-j625-j125-from-2016";
export const ocrGcseHumanities: Record<string, CourseOverviewVariant[]> = {
  "gcse/geography/ocr-a": [{
    id: "ocr-j383", name: "Cambridge OCR GCSE Geography A (Geographical Themes)", code: "J383",
    summary: "Three compulsory written exams: UK geography, global geography, and geographical and fieldwork skills.",
    assessments: [
      paper("uk", "Component 1: Living in the UK today", "J383/01", 60, 60, "30%", "UK landscapes, people and environmental challenges."),
      paper("world", "Component 2: The world around us", "J383/02", 60, 60, "30%", "Global ecosystems, populations and environmental threats."),
      paper("skills", "Component 3: Geographical skills", "J383/03", 90, 80, "40%", "Fieldwork and geographical skills; questions can draw on one or both of the first two components."),
    ],
    topics: [...topics("uk", aGeo), ...topics("world", aWorld), ...topics("skills", ["Physical and human fieldwork", "Cartographic, graphical, numerical and statistical skills"])],
    requirements: [fieldwork],
    sources: sources("geography-a-geographical-themes-j383-from-2016", "207306-specification-accredited-gcse-geography-a-j383.pdf"),
  }],
  "gcse/geography/ocr-b": [{
    id: "ocr-j384", name: "Cambridge OCR GCSE Geography B (Geography for Enquiring Minds)", code: "J384",
    summary: "Three written exams: physical geography, human geography, and a synoptic decision-making and skills paper.",
    assessments: [
      paper("nature", "Component 1: Our natural world", "J384/01", 75, 70, "35%", "Physical geography and fieldwork in a physical geography context."),
      paper("people", "Component 2: People and society", "J384/02", 75, 70, "35%", "Human geography and fieldwork in a human geography context."),
      paper("exploration", "Component 3: Geographical exploration", "J384/03", 90, 60, "30%", "Geographical skills and a decision-making exercise linking material from the first two components."),
    ],
    topics: [...topics("nature", bNature), ...topics("people", bPeople), ...topics("nature", ["Physical fieldwork"]), ...topics("people", ["Human fieldwork"]), ...topics("exploration", ["Decision making and cartographic, graphical, numerical and statistical skills"])],
    requirements: [fieldwork],
    sources: sources("geography-b-geography-for-enquiring-minds-j384-from-2016", "737448-specification-accredited-gcse-geography-b-j384.pdf"),
  }],
  "gcse/history/ocr-a": [{
    id: "ocr-j410", name: "Cambridge OCR GCSE History A (Explaining the Modern World)", code: "J410",
    summary: "Three written exams, including compulsory international relations and linked British thematic, depth and historic environment studies.",
    assessments: [
      paper("world", "Group 1: Period study and non-British depth study", "J410/01–07", 105, 105, "50%", "Study the changing international order from 1918 to 2001 and one non-British depth option. Includes 5 spelling, punctuation and grammar marks."),
      paper("theme", "Group 2: Thematic study", "J410/08–10", 60, 50, "25%", "Take one of three themes, paired with its corresponding British depth and historic environment study."),
      paper("britain", "Group 3: British depth and historic environment", "J410/11–13", 75, 55, "25%", "Take the option linked to your thematic study. Includes 5 spelling, punctuation and grammar marks."),
    ],
    topics: [...topics("world", ["International relations: the changing international order, 1918–2001", "Non-British depth study"]), ...topics("theme", ["British thematic study"]), ...topics("britain", ["British depth study", "Historic environment"])],
    options: [
      option("Group 1 · Non-British depth study", "Choose one alongside the compulsory international relations study.", ["China, 1950–1981", "Germany, 1925–1955", "South Africa, 1960–1994", "USA, 1919–1948", "USA, 1945–1974"]),
      option("Groups 2 and 3 · Matched study options", "Each theme must be taken with its matching depth study and historic environment.", historyA.map(([a,b]) => a + " → " + b)),
    ],
    requirements: [{ label: "Mark totals and option entry", text: "The weightings are calculated on 200 content marks. The 10 additional marks for spelling, punctuation and grammar are shown in the paper maximums. Use the current entry table for the correct option codes." }],
    sources: sources("history-a-explaining-the-modern-world-j410-from-2016", "207163-specification-accredited-gcse-history-a-first-teaching-2019-with-first-assessment-2021-j410.pdf"),
  }],
  "gcse/history/ocr-b": [{
    id: "ocr-j411", name: "Cambridge OCR GCSE History B (Schools History Project)", code: "J411",
    summary: "Three written exams cover British history, the history of a chosen site, and world history.",
    assessments: [
      paper("british", "Group 1: British history", undefined, 105, 80, "40%", "One thematic study and one British depth study."),
      paper("local", "Group 2: History around us", undefined, 60, 50, "20%", "Study one local historic site. 40 content marks plus 10 for spelling, punctuation and grammar."),
      paper("world", "Group 3: World history", undefined, 105, 80, "40%", "One period study and one world depth study."),
    ],
    topics: [...topics("british", ["Thematic study", "British depth study"]), ...topics("local", ["History of a local site"]), ...topics("world", ["World period study", "World depth study"])],
    options: [
      option("Group 1 · Theme", "Choose one of these long-term British themes.", historyB),
      option("Group 1 · British depth study", "Choose one and check it can be paired with your world depth study.", britDepth),
      option("Group 3 · World period study", "Choose one.", worldPeriod),
      option("Group 3 · World depth study", "Choose one and check it can be paired with your British depth study.", worldDepth),
    ],
    requirements: [
      { label: "Depth-study pairings", text: "The two depth studies must come from different eras: do not pair the Norman Conquest with the First Crusade, the Elizabethans with Aztecs and the Spanish conquest, or Britain in peace and war with Living under Nazi rule." },
      { label: "Historic site and marks", text: "The local historic site must be approved by OCR and cannot link directly to another chosen topic. The 10 additional spelling, punctuation and grammar marks are not included when calculating the component weightings." },
    ],
    sources: sources("history-b-schools-history-project-j411-from-2016", "207164-specification-accredited-gcse-history-b-.pdf"),
  }],
  "gcse/religious-studies/ocr": [{
    id: "ocr-j625", name: "Cambridge OCR GCSE Religious Studies (Full Course)", code: "J625",
    summary: "Three written papers: two religion-specific exams and a longer religion, philosophy and ethics exam.",
    assessments: [
      paper("religion-1", "Beliefs, teachings and practices: first religion", "J625/01–05", 60, 63, "25%", "One chosen religion; includes 3 marks for spelling, punctuation and grammar."),
      paper("religion-2", "Beliefs, teachings and practices: second religion", "J625/01–05", 60, 63, "25%", "A different chosen religion; includes 3 marks for spelling, punctuation and grammar."),
      paper("ethics", "Religion, philosophy and ethics in the modern world", "J625/06–10", 120, 126, "50%", "Four modern-world themes studied from one of your two religions; includes 6 marks for spelling, punctuation and grammar."),
    ],
    topics: topics("ethics", ["Relationships and families", "The existence of God, gods or ultimate reality", "Religion, peace and conflict", "Dialogue within and between religious and non-religious beliefs"]),
    options: [option("Choose two religions", "Your ethics paper must use one of these two religious perspectives.", ["Christianity", "Islam", "Judaism", "Buddhism", "Hinduism"])],
    requirements: [],
    sources: sources(rsSlug, "240547-specification-accredited-gcse-religious-studies-j625.pdf"),
  }, {
    id: "ocr-j125", name: "Cambridge OCR GCSE Religious Studies (Short Course)", code: "J125",
    summary: "One compulsory written paper covers the beliefs of two religions and two modern-world themes.",
    assessments: [paper("short", "Religion, philosophy and ethics in the modern world", "J125/01", 120, 126, "100%", "Beliefs and teachings (60 marks), relationships and families (30), and dialogue between religious and non-religious beliefs (30), plus 6 for spelling, punctuation and grammar.")],
    topics: topics("short", ["Beliefs and teachings", "Relationships and families", "Dialogue between religious and non-religious beliefs and attitudes"]),
    options: [option("Choose two religions for Section A", "Sections B and C use one of those religious perspectives.", ["Christianity", "Islam", "Judaism"])],
    requirements: [],
    sources: sources(rsSlug, "240624-specification-accredited-gcse-religious-studies-short-course-j125.pdf"),
  }],
};
