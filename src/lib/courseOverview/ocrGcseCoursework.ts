import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";

const ocr = "https://www.ocr.org.uk";
const updates = ocr + "/administration/support-and-tools/subject-updates/";
const ocrSources = (slug: string, pdf: string) => [
  { label: "Cambridge OCR specification at a glance", href: `${ocr}/qualifications/gcse/${slug}/specification-at-a-glance/` },
  { label: "Cambridge OCR full specification", href: `${ocr}/Images/${pdf}` },
];
const paper = (id: string, label: string, code: string, minutes: number | undefined, marks: number, weight: string, summary: string): OverviewAssessment =>
  ({ id, label, code, minutes, marks, weight, summary });
const topics = (titles: string[], ...assessedIn: string[]): OverviewTopic[] =>
  titles.map(title => ({ title, assessedIn }));
const withdrawal = { label: "Cambridge OCR qualification withdrawal dates", href: updates + "qual-withdrawals-757190/" };

const artTitles = ["Art, Craft and Design", "Fine Art", "Graphic Communication", "Photography", "Textile Design", "Three-Dimensional Design", "Critical and Contextual Studies"];
const art: CourseOverviewVariant[] = artTitles.map((title, i) => {
  const code = "J" + (170 + i);
  return {
    id: code.toLowerCase(), code, name: title,
    summary: "Two non-exam assessment components: a portfolio and an externally set task. There is no written exam.",
    assessments: [
      paper("portfolio", "Component 1: Portfolio", code + "/01", undefined, 120, "60%", "Build a portfolio documenting a personal response to a starting point. Evidence all four assessment objectives."),
      paper("task", "Component 2: Externally set task", code + "/02", 600, 80, "40%", "Choose one of five themes, research and develop ideas, then realise your response in a ten-hour supervised period."),
    ],
    topics: topics(["Investigate and develop ideas", "Experiment with and refine approaches", "Record observations and insights", "Present a personal response"], "portfolio", "task"),
    requirements: [
      { label: "Your chosen title", text: "Work in the areas of study and media suited to " + title + ". Both components are marked by your centre and moderated by OCR." },
      ...(i === 6 ? [{ label: "Final assessment", text: "Critical and Contextual Studies has its final assessment in June 2028. This does not remove the other six Art and Design titles." }] : []),
    ],
    sources: [
      ...ocrSources("art-and-design-j170-j176-from-2016", "220463-specification-accredited-gcse-art-and-design-j170-j176.pdf"),
      ...(i === 6 ? [withdrawal] : []),
    ],
  };
});

const designTopics = ["Identifying requirements", "Learning from existing products and practice", "Implications of wider issues", "Design thinking and communication", "Material considerations", "Technical understanding", "Manufacturing processes and techniques", "Viability of design solutions"];
const dramaTexts = ["Blood Brothers — Willy Russell", "Death of a Salesman — Arthur Miller", "Find Me — Olwen Wymark", "Gizmo — Alan Ayckbourn", "Kindertransport — Diane Samuels", "Missing Dan Nolan — Mark Wheeller", "Misterman — Enda Walsh"];
export const ocrGcseCoursework: Record<string, CourseOverviewVariant[]> = {
  "gcse/art-and-design/ocr": art,
  "gcse/design-and-technology/ocr": [{
    id: "ocr-j310", name: "Cambridge OCR GCSE Design and Technology", code: "J310",
    summary: "One written exam and one equally weighted design project, including a portfolio and final prototype.",
    assessments: [
      paper("exam", "Component 1: Principles of design and technology", "J310/01", 120, 100, "50%", "Core design and technical knowledge and application of in-depth knowledge of materials or systems."),
      paper("nea", "Iterative Design Challenge", "J310/02 or 03", undefined, 100, "50%", "Spend approximately 40 hours exploring needs, creating and evaluating solutions, and documenting a final prototype in a chronological portfolio."),
    ],
    topics: topics(designTopics, "exam", "nea"),
    requirements: [
      { label: "Core and in-depth study", text: "Study the common specification and focus in depth on at least one material category or design engineering. The project is not restricted to that material or process." },
      { label: "Coursework submission", text: "Choose a contextual challenge from those set by OCR for your assessment year, then define your own design brief in that context. Codes 02 and 03 are alternative submission routes, not two different projects." },
    ],
    sources: ocrSources("design-and-technology-j310-from-2017", "304658-specification-accredited-gcse-design-and-technology-j310.pdf"),
  }],
  "gcse/drama/ocr": [{
    id: "ocr-j316", name: "Cambridge OCR GCSE Drama", code: "J316",
    summary: "Two practical components and one written exam. Perform or take a design role in the practical work.",
    assessments: [
      paper("devising", "Devising drama", "J316/01 or 02", undefined, 60, "30%", "Collaboratively create drama from a stimulus, document your process, present the work and evaluate your contribution."),
      paper("texts", "Presenting and performing texts", "J316/03", undefined, 60, "30%", "Present two extracts from one performance text. An OCR visiting examiner assesses the work."),
      paper("exam", "Drama: Performance and response", "J316/04", 90, 80, "40%", "Respond to one studied performance text and analyse and evaluate a live theatre performance."),
    ],
    topics: [...topics(["Devising, performance or design, portfolio and evaluation"], "devising"), ...topics(["Acting or design for two extracts"], "texts"), ...topics(["Practical study of a set text", "Live theatre evaluation"], "exam")],
    options: [{ label: "Written exam · set text", intro: "Study one with your centre. OCR has confirmed its previously proposed replacements will not be made before withdrawal.", choices: dramaTexts.map((title, i) => ({ code: String(i + 1), title })) }],
    requirements: [
      { label: "Practical roles", text: "Choose performance, or design for lighting, sound, set or costume. Keep one role within each component; you can change roles between components." },
      { label: "Live theatre and final assessment", text: "The live performance you evaluate cannot use the same text as your Section A set text. The qualification’s final assessment is in June 2028." },
    ],
    sources: [...ocrSources("drama-j316-from-2016", "242630-specification-accredited-gcse-drama-j316.pdf"), withdrawal, { label: "OCR confirmation of the final set-text list", href: updates + "gcse-drama-texts-update-757683/" }],
  }],
  "gcse/food-preparation-and-nutrition/ocr": [{
    id: "ocr-j309", name: "Cambridge OCR GCSE Food Preparation and Nutrition", code: "J309",
    summary: "One written exam, one food science investigation and one practical food preparation task.",
    assessments: [
      paper("exam", "Food preparation and nutrition", "J309/01", 90, 100, "50%", "Written exam on the whole specification. OCR scales the raw 100 marks to 150 for grading."),
      paper("investigation", "Food investigation task", "J309/02 or 03", undefined, 45, "15%", "Carry out research, a practical food science investigation, and analysis and evaluation of the results. OCR recommends no more than 10 hours."),
      paper("preparation", "Food preparation task", "J309/04 or 05", undefined, 105, "35%", "Plan and produce three dishes, with preparation, cooking and presentation in a three-hour assessed practical. OCR recommends no more than 20 hours for the whole task."),
    ],
    topics: [
      { number: "A", title: "Nutrition", assessedIn: ["exam", "investigation", "preparation"], subtopics: ["Diet and health", "Dietary needs and energy balance", "Nutrients and food commodities"] },
      { number: "B", title: "Food provenance and food choice", assessedIn: ["exam", "investigation", "preparation"], subtopics: ["Food supply, processing and security", "Technology and food production", "Cuisines and factors influencing food choices"] },
      { number: "C", title: "Cooking and food preparation", assessedIn: ["exam", "investigation", "preparation"], subtopics: ["Food science", "Sensory properties", "Food safety"] },
      { number: "D", title: "Food preparation and cooking techniques", assessedIn: ["exam", "investigation", "preparation"], subtopics: ["Tools and knife skills", "Cooking methods", "Sauces, dough and raising agents"] },
    ],
    requirements: [{ label: "Coursework route", text: "Complete both non-exam tasks. Your centre uses codes 02 and 04 for repository submission, or 03 and 05 for postal submission." }],
    sources: [...ocrSources("food-preparation-and-nutrition-j309-from-2016", "234806-specification-accredited-gcse-food-preparation-and-nutrition-j309.pdf"), { label: "OCR assessed food preparation timing", href: ocr + "/administration/general-qualifications/preparation/access-arrangements/applying-food-preparation-extra-time/" }],
  }],
  "gcse/media-studies/ocr": [{
    id: "ocr-j200", name: "Cambridge OCR GCSE Media Studies", code: "J200",
    summary: "Two written exams and a media production task, following the specification taught from September 2023.",
    assessments: [
      paper("tv", "Television and promoting media", "J200/01", 105, 70, "35%", "Contemporary and historical television products plus promotion across film, advertising and marketing, and video games. Includes 30 minutes of viewing time."),
      paper("music-news", "Music and news", "J200/02", 75, 70, "35%", "Music magazines, videos and radio; online news and historical and contemporary newspaper front pages."),
      paper("production", "Creating media", "J200/03 or 04", undefined, 30, "30%", "Create an original media product in response to an OCR-set brief. The 30 raw marks are scaled to 60 for grading."),
    ],
    topics: [...topics(["Television", "Promoting media"], "tv"), ...topics(["Music media", "News and its contexts"], "music-news"), ...topics(["Media language and representation", "Communicating meaning to an intended audience"], "production")],
    requirements: [{ label: "Use the correct brief", text: "Choose one of OCR’s production briefs for the year of assessment. Codes 03 and 04 are alternate submission routes, not separate coursework tasks." }],
    sources: ocrSources("media-studies-j200-from-2023", "687701-specification-accredited-gcse-media-studies-j200.pdf"),
  }],
  "gcse/music/ocr": [{
    id: "ocr-j536", name: "Cambridge OCR GCSE Music", code: "J536",
    summary: "Solo and ensemble performance, two compositions and one listening and appraising exam.",
    assessments: [
      paper("portfolio", "Integrated portfolio", "J536/01 or 02", undefined, 60, "30%", "Perform on your own instrument or voice and compose to a brief you set."),
      paper("practical", "Practical component", "J536/03 or 04", undefined, 60, "30%", "Perform as part of an ensemble and compose in response to an OCR-set brief."),
      paper("listening", "Listening and appraising", "J536/05", 90, 80, "40%", "Appraise music from Areas of Study 2–5, including musical elements, language and contexts."),
    ],
    topics: [{ number: "1", title: "My music", assessedIn: ["portfolio"] }, ...["The concerto through time", "Rhythms of the world", "Film music", "Conventions of pop"].map((title, i) => ({ number: String(i + 2), title, assessedIn: ["listening"], note: "The set-brief composition draws on one relevant area of study." }))],
    requirements: [{ label: "Performance and composition lengths", text: "The performances total at least four minutes, with at least one minute for the ensemble performance. The two compositions together total at least three minutes." }],
    sources: [...ocrSources("music-j536-from-2016", "219378-specification-accredited-gcse-music-j536.pdf"), { label: "OCR performance and composition requirements", href: ocr + "/administration/general-qualifications/assessment/gcse-music-performing-composing/" }],
  }],
  "gcse/physical-education/ocr": [{
    id: "ocr-j587", name: "Cambridge OCR GCSE Physical Education", code: "J587",
    summary: "Two written exams worth 60% and practical performance plus performance analysis worth 40%.",
    assessments: [
      paper("physical", "Physical factors affecting performance", "J587/01", 60, 60, "30%", "Applied anatomy and physiology, and physical training."),
      paper("social", "Socio-cultural issues and sports psychology", "J587/02", 60, 60, "30%", "Socio-cultural influences, sports psychology, and health, fitness and well-being."),
      paper("performance", "Practical performances", "J587/04", undefined, 60, "30%", "Perform in three activities from the approved list, demonstrating effective skills and applying relevant rules or tactics."),
      paper("analysis", "Analysis and evaluation of performance", "J587/05", undefined, 20, "10%", "Analyse and evaluate your own or a peer’s practical performance and devise an action plan for improvement."),
    ],
    topics: [...topics(["Applied anatomy and physiology", "Physical training"], "physical"), ...topics(["Socio-cultural influences", "Sports psychology", "Health, fitness and well-being"], "social"), ...topics(["Performance in three approved activities"], "performance"), ...topics(["Performance analysis and improvement planning"], "analysis")],
    requirements: [{ label: "Activity selection", text: "Choose one approved team activity, one approved individual activity, and a third approved activity from either list. Use OCR’s rules on which activities or combinations count." }],
    sources: [...ocrSources("physical-education-j587-from-2016", "234822-specification-accredited-gcse-physical-education-j587.pdf"), { label: "OCR non-exam assessment guidance", href: ocr + "/Images/234827-gcse-guide-to-non-exam-assessment.pdf" }],
  }],
};
