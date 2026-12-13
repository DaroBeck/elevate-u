import type { CourseOverviewVariant, OverviewOption } from "./model";
const dp = "https://www.ibo.org/programmes/diploma-programme/curriculum/individuals-and-societies/";
const docs = "https://www.ibo.org/globalassets/new-structure/university-admission/pdfs/subject-guides/";
const examiner = "https://ibpublishing.ibo.org/exinst/apps/exinst/index.html?";
const choices = (list: string[]): OverviewOption[] => list.map((title, i) => ({ title, code: String(i + 1) }));

function anthropology(hl: boolean): CourseOverviewVariant {
  return {
    id: hl ? "anthropology-hl" : "anthropology-sl", name: "IB Social and Cultural Anthropology " + (hl ? "HL" : "SL"), code: "Social and cultural anthropology",
    summary: "Two written examinations and a fieldwork-based internal assessment.",
    assessments: [
      { id: "p1", label: "Paper 1 · Engaging with anthropology", minutes: hl ? 120 : 90, marks: hl ? 40 : 30, weight: hl ? "30%" : "40%",
        summary: hl ? "Answer questions on an unseen text and one big anthropological question. An additional section applies anthropological ethics to a stimulus." : "Answer three questions on an unseen text and one question on a big anthropological theme." },
      { id: "p2", label: "Paper 2 · Engaging with ethnography", minutes: hl ? 150 : 90, marks: hl ? 45 : 30, weight: hl ? "45%" : "40%",
        summary: hl ? "Connect a key concept and ethnography to a contemporary issue, then answer two questions from different areas of inquiry studied." : "Connect a key concept and ethnography to a contemporary issue, then answer one question from an area of inquiry studied." },
      { id: "ia", label: "Engaging in anthropological practice · internal", weight: hl ? "25%" : "20%",
        summary: hl ? "Submit a proposal, critical reflection, and a research report with evaluation." : "Submit a first observation, an extension of that fieldwork, a second data collection and analysis, and a critical reflection." },
    ],
    topics: [
      { title: "Engaging with anthropology", subtopics: ["Key concepts", "Six big anthropological questions", "Ethics of research"], assessedIn: ["p1"] },
      { title: "Engaging with ethnography", subtopics: ["Ethnographic evidence", "Areas of inquiry", "Contemporary examples"], assessedIn: ["p2"] },
      { title: "Engaging in anthropological practice", subtopics: ["Fieldwork", "Research ethics", "Critical reflection"], assessedIn: ["ia"] },
    ],
    options: [
      ["Classifying the world", "Health, illness and healing", "The body"],
      ["Belonging", "Communication, expression and technology", "Movement, time and space"],
      ["Conflict", "Development", "Production, exchange and consumption"],
    ].map((group, i) => ({ label: "Paper 2 inquiry group " + (i + 1), intro: hl ? "Choose one from each group, plus one additional inquiry from any group." : "Choose one from each group.", choices: choices(group) })),
    requirements: [{ label: "Ethnographies", text: "Study at least one full-length ethnography per inquiry area, alongside shorter pieces." }, { label: "Fieldwork and ethics", text: "Follow the ethical guidelines throughout fieldwork. SL develops an initial observation in a follow-up exercise; HL includes a sustained fieldwork investigation." }],
    sources: [
      { label: "IB Social and Cultural Anthropology subject page", href: dp + "social-and-cultural-anthropology/" },
      { label: "Official IB guide", href: docs + "social-cultural-anthropology-guide-first-assessment-2019.pdf" },
    ],
  };
}

const world: CourseOverviewVariant = {
  id: "world-religions-sl", name: "IB World Religions SL", code: "World religions",
  summary: "Two exam papers and a research-based internal assessment. This is the World Religions course, not the separately named Religion and Society replacement.",
  assessments: [
    { id: "p1", label: "Paper 1 · Introduction to world religions", marks: 27, weight: "30%", summary: "Use short sources to explain religious ideas. The current examiner instructions require one question from each of three sections." },
    { id: "p2", label: "Paper 2 · In-depth studies", marks: 15, weight: "45%", summary: "Write one extended answer on a religion studied in depth. The current examiner instructions give one question to be answered." },
    { id: "ia", label: "Investigative study · internal", marks: 30, weight: "25%", summary: "Investigate an aspect of religious experience, practice or belief of a group or adherent." },
  ],
  topics: [
    { title: "Introduction to world religions", assessedIn: ["p1"], subtopics: ["Hinduism, Buddhism and Sikhism", "Judaism, Christianity and Islam", "Taoism, Jainism and the Baháʼí Faith"] },
    { title: "In-depth studies", assessedIn: ["p2"], subtopics: ["Religious beliefs and interpretations", "Practices and traditions", "The context of religious experience"] },
    { title: "Independent investigation", assessedIn: ["ia"] },
  ],
  options: [{ label: "In-depth religious traditions", intro: "Paper 2 questions cover these traditions; answer on a religion you studied.", choices: choices(["Hinduism", "Buddhism", "Sikhism", "Judaism", "Christianity", "Islam"]) }],
  requirements: [{ label: "Check your session", text: "The latest examiner instructions modify question counts from the original guide. Check the instructions for your actual sitting rather than assuming that old papers match the current format." }],
  sources: [
    { label: "IB World Religions subject page", href: dp + "world-religions/" },
    { label: "Official IB World Religions guide", href: docs + "world-religions-guide.pdf" },
    { label: "IB 2027 assessment instructions", href: examiner + "chapter=11&doc=EX_instructions_2027_e&part=10" },
  ],
};

export const ibAnthropologyAndWorldReligions: Record<string, CourseOverviewVariant[]> = {
  "ib/social-and-cultural-anthropology/sl": [anthropology(false)],
  "ib/social-and-cultural-anthropology/hl": [anthropology(true)],
  "ib/world-religions/sl": [world],
};

const lang: CourseOverviewVariant = {
  id: "language-culture-sl", name: "IB Language and Culture SL", code: "Language and culture",
  summary: "Two written papers and a reflective ethnographic inquiry.",
  assessments: [
    { id: "p1", label: "Paper 1 · Guided ethnographic analysis", minutes: 90, weight: "35%", summary: "Answer three compulsory questions on an unseen ethnographic extract, drawing on the introductory ideas and another ethnography studied." },
    { id: "p2", label: "Paper 2 · Comparative essay", minutes: 90, marks: 20, weight: "35%", summary: "Choose one of four questions. Compare two studied works, bodies of work or a combination, relating them to theory and their contexts." },
    { id: "ia", label: "Autoethnography · internal", weight: "30%", summary: "Use a language and culture diary to develop your own inquiry about one of the topics studied." },
  ],
  topics: [
    { title: "Introductory unit: language, culture and inquiry", assessedIn: ["p1", "p2"], subtopics: ["Identity", "Context", "Power", "Change"] },
    { title: "Meaning-making", assessedIn: ["p2", "ia"] },
    { title: "Time and space", assessedIn: ["p2", "ia"] },
    { title: "Connections", assessedIn: ["p2", "ia"] },
  ],
  options: [
    { label: "Meaning-making", intro: "Choose two topics overall from two different areas, in addition to the introductory unit.", choices: choices(["Language as social action and cultural resource", "Multifunctionality of language", "Modes and meaning", "Language socialization", "Language, thought and culture", "Language and performance"]) },
    { label: "Time and space", intro: "Topics in the second area.", choices: choices(["Language endangerment and revitalization", "Language, gender and sexuality", "Language, race, ethnicity and class", "Language ideologies", "Language and agency", "Literacy practices"]) },
    { label: "Connections", intro: "Topics in the third area.", choices: choices(["Multilingual and multicultural identities", "Speech communities", "Indexicality", "Translation", "Intertextuality", "Language and belonging"]) },
  ],
  requirements: [{ label: "Evidence and works", text: "Study a full-length ethnography for each selected topic, along with complementary works as defined in the guide. Keep a language and culture diary." }],
  sources: [
    { label: "IB subject brief", href: "https://ibo.org/globalassets/new-structure/programmes/dp/pdfs/language-and-culture_e.pdf" },
    { label: "IB examiner instructions", href: examiner + "chapter=7&doc=EX_instructions_2026_e&part=10" },
  ],
};

const ssst: CourseOverviewVariant = {
  id: "ssst-literature-sl", name: "IB School-Supported Self-Taught Literature SL", code: "Language A: literature SL (SSST)",
  summary: "The two Language A: Literature SL written papers, plus a separate recorded individual oral for self-taught students.",
  assessments: [
    { id: "p1", label: "Paper 1 · Guided literary analysis", minutes: 75, marks: 20, weight: "35%", summary: "Choose one of two unseen literary passages and write a guided analysis." },
    { id: "p2", label: "Paper 2 · Comparative essay", minutes: 105, marks: 30, weight: "35%", summary: "Answer one of four questions by comparing two studied works." },
    { id: "oral", label: "Individual oral · externally assessed", minutes: 15, marks: 40, weight: "30%", summary: "Record a 15-minute prepared response about a global issue using one work in the original language and one studied in translation. There is no teacher question segment." },
  ],
  topics: [
    { title: "Readers, writers and texts", assessedIn: ["p1", "p2", "oral"] },
    { title: "Time and space", assessedIn: ["p1", "p2", "oral"] },
    { title: "Intertextuality: connecting texts", assessedIn: ["p1", "p2", "oral"] },
  ],
  requirements: [{ label: "Reading list", text: "Select at least nine works across the three areas of exploration. The school supports the study plan and confirms the exact Language A literature registration." },
    { label: "Recording", text: "The full oral is prepared and recorded for external assessment, unlike the taught route where the teacher asks follow-up questions." }],
  sources: [
    { label: "IB Language A: Literature subject page", href: "https://www.ibo.org/programmes/diploma-programme/curriculum/language-and-literature/language-a-literature/" },
    { label: "Official IB guide, including the SSST assessment table", href: docs + "language-a-literature-guide.pdf#page=41" },
  ],
};

ibAnthropologyAndWorldReligions["ib/language-and-culture/sl"] = [lang];
ibAnthropologyAndWorldReligions["ib/school-supported-self-taught-ssst-literature/sl"] = [ssst];
