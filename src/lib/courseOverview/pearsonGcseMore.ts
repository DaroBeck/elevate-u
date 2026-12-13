import type { CourseOverviewVariant, OverviewTopic } from "./model";

const root = "https://qualifications.pearson.com";
const pdf = root + "/content/dam/pdf/GCSE/";
function sources(slug: string, path: string) {
  return [
    { label: "Official specification PDF", href: pdf + path },
    { label: "Pearson qualification page", href: `${root}/en/qualifications/edexcel-gcses/${slug}.html` },
  ];
}
function topics(titles: string[], assessedIn: string[], start = 1): OverviewTopic[] {
  return titles.map((title, i) => ({ title, assessedIn, number: String(start + i) }));
}
const business: CourseOverviewVariant = {
  id: "standard", name: "GCSE Business", code: "1BS0",
  summary: "Two compulsory written papers. The course moves from starting a small business to managing a growing business.",
  assessments: [
    { id: "p1", label: "Investigating small business", code: "1BS0/01", minutes: 105, marks: 90, weight: "50%", summary: "Business opportunities, start-up decisions, finance and outside influences." },
    { id: "p2", label: "Building a business", code: "1BS0/02", minutes: 105, marks: 90, weight: "50%", summary: "Growth and decisions about marketing, operations, finance and people. Draw on ideas from both themes." },
  ],
  topics: [
    ...["Enterprise and entrepreneurship", "Spotting a business opportunity", "Putting a business idea into practice", "Making the business effective", "Understanding external influences on business"].map((title, i) => ({ title, number: `1.${i + 1}`, assessedIn: ["p1"] })),
    ...["Growing the business", "Making marketing decisions", "Making operational decisions", "Making financial decisions", "Making human resource decisions"].map((title, i) => ({ title, number: `2.${i + 1}`, assessedIn: ["p2"] })),
  ],
  requirements: [{ label: "Assessment", text: "There is no coursework or optional unit. Paper 2 can draw on knowledge from Theme 1." }],
  sources: sources("business-2017", "Business/2017/specification-and-sample-assessments/gcse-business-spec-2017.pdf"),
};
const astronomy: CourseOverviewVariant = {
  id: "standard", name: "GCSE Astronomy", code: "1AS0",
  summary: "Two equally weighted papers, with both aided and unaided observing during the course.",
  assessments: [
    { id: "p1", label: "Naked-eye Astronomy", code: "1AS0/01", minutes: 105, marks: 100, weight: "50%", summary: "Earth, Moon and Sun, observing the sky, and planetary motion." },
    { id: "p2", label: "Telescopic Astronomy", code: "1AS0/02", minutes: 105, marks: 100, weight: "50%", summary: "Exploring the Moon, Sun and Solar System, from starlight and stellar evolution to cosmology." },
  ],
  topics: [
    ...topics(["Planet Earth", "The lunar disc", "The Earth–Moon–Sun system", "Time and the Earth–Moon–Sun cycles", "Solar System observation", "Celestial observation", "Early models of the Solar System", "Planetary motion and gravity"], ["p1"]),
    ...topics(["Exploring the Moon", "Solar astronomy", "Exploring the Solar System", "Formation of planetary systems", "Exploring starlight", "Stellar evolution", "Our place in the Galaxy", "Cosmology"], ["p2"], 9),
  ],
  requirements: [{ label: "Observations", text: "Complete at least one unaided observation and one aided observation from the approved list. The centre confirms completion; both papers can assess observational skills." }],
  sources: sources("astronomy-2017", "Astronomy/2017/Specification%20and%20sample%20assessments/gcse-astronomy-specification.pdf"),
};
const computing: CourseOverviewVariant = {
  id: "standard", name: "GCSE Computer Science", code: "1CP2",
  summary: "A written theory paper and a practical onscreen programming examination.",
  assessments: [
    { id: "p1", label: "Principles of Computer Science", code: "1CP2/01", minutes: 90, marks: 75, weight: "50%", summary: "Five compulsory questions, one on each of Topics 1–5." },
    { id: "p2", label: "Application of Computational Thinking", code: "1CP2/02", minutes: 120, marks: 75, weight: "50%", summary: "Six compulsory practical questions on breaking down problems and reading, writing, refining and testing programs." },
  ],
  topics: [...topics(["Computational thinking", "Data", "Computers", "Networks", "Issues and impact"], ["p1"]), ...topics(["Problem solving with programming"], ["p2"], 6)],
  requirements: [{ label: "Onscreen programming", text: "Use Python 3 in an integrated development environment for Paper 2. Pearson supplies the programming language subset and starter files. This is an exam, not coursework." }],
  sources: sources("computer-science-2020", "Computer%20Science/2020/specification-and-sample-assessments/GCSE_L1_L2_Computer_Science_2020_Specification.pdf"),
};
function statistics(higher: boolean): CourseOverviewVariant {
  const suffix = higher ? "H" : "F";
  return {
    id: suffix.toLowerCase(), name: `GCSE Statistics · ${higher ? "Higher" : "Foundation"}`, code: "1ST0",
    summary: "Two calculator papers. Either can assess any content for the selected tier.",
    assessments: [1, 2].map(i => ({ id: `p${i}`, label: `Paper ${i}`, code: `1ST0/${i}${suffix}`, minutes: 90, marks: 80, weight: "50%", summary: "Apply data collection, data analysis and probability to familiar and unfamiliar contexts." })),
    topics: topics(["The collection of data", "Processing, representing and analysing data", "Probability"], ["p1", "p2"]),
    requirements: [{ label: "Statistical enquiry", text: "Apply the enquiry cycle from planning and collecting data to interpreting and evaluating findings. Both papers must be at the same tier. There is no coursework." }],
    sources: sources("statistics-2017", "Statistics/2017/specification-and-sample-assessments/gcse-9-1-statistics-specification.pdf"),
  };
}

const languages = [
  ["French", "1FR1", "gq000023"],
  ["German", "1GN1", "gq000025"],
  ["Spanish", "1SP1", "gq000027"],
] as const;

function language([name, code, doc]: typeof languages[number], higher: boolean): CourseOverviewVariant {
  const suffix = higher ? "H" : "F";
  const slug = name.toLowerCase();
  const parts = [
    { id: "p1", label: "Speaking", summary: `Read aloud, role play, and a picture task with conversation. ${higher ? "10–12" : "7–9"} minutes plus 15 minutes of preparation.` },
    { id: "p2", label: "Listening and understanding", minutes: higher ? 60 : 45, summary: "Listening questions and dictation. Timing includes five minutes to read the questions." },
    { id: "p3", label: "Reading and understanding", minutes: higher ? 60 : 45, summary: "Reading questions and a translation into English." },
    { id: "p4", label: "Writing", minutes: higher ? 80 : 75, summary: `${higher ? "" : "Picture task, "}formal and informal responses, and translation into ${name}. Each open response offers a choice of two prompts.` },
  ];
  return {
    id: suffix.toLowerCase(), name: `GCSE ${name} · ${higher ? "Higher" : "Foundation"}`, code,
    summary: "The 2024 specification (first exams in 2026), with four equally weighted language skills.",
    assessments: parts.map((p, i) => ({ ...p, code: `${code}/${i + 1}${suffix}`, marks: 50, weight: "25%" })),
    topics: topics(["My personal world", "Lifestyle and wellbeing", "My neighbourhood", "Media and technology", "Studying and my future", "Travel and tourism"], parts.map(p => p.id)),
    topicNote: "The six contexts support vocabulary and grammar across the course. Speaking uses different contexts for different tasks; the role play uses transactional settings.",
    requirements: [{ label: "Speaking choices and tier", text: "Use the same tier for all four assessments. In the picture task, choose from two contexts and then two pictures on the allocated card. The teacher conducts the speaking assessment and Pearson marks it." }],
    sources: sources(`${slug}-2024`, `${name}/2024/specification-and-sample-assessments/${doc}-gcse-${slug}-specification-2024-issue-2.pdf`),
  };
}

export const pearsonGcseMore: Record<string, CourseOverviewVariant[]> = {
  "gcse/business/edexcel": [business],
  "gcse/astronomy/edexcel": [astronomy],
  "gcse/computer-science/edexcel": [computing],
  "gcse/statistics/edexcel": [statistics(false), statistics(true)],
  ...Object.fromEntries(languages.map(entry => [`gcse/${entry[0].toLowerCase()}/edexcel`, [language(entry, false), language(entry, true)]])),
};
