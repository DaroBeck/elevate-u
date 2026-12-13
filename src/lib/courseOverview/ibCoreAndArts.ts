import type { CourseOverviewVariant, OverviewAssessment, OverviewLink, OverviewTopic } from "./model";

const ibo = "https://www.ibo.org";
const curriculum = ibo + "/programmes/diploma-programme/curriculum/";
const guide = ibo + "/globalassets/new-structure/university-admission/pdfs/subject-guides/";
const p = (id: string, label: string, weight: string, summary: string, marks?: number): OverviewAssessment => ({ id, label, weight, summary, marks });
const t = (title: string, ...assessedIn: string[]): OverviewTopic => ({ title, assessedIn });
const src = (name: string, href: string): OverviewLink => ({ label: name, href });

const ee = (future: boolean): CourseOverviewVariant => ({
  id: future ? "from-2027" : "through-2026", name: future ? "First assessed 2027" : "Through 2026", code: "EE",
  summary: "An independent research essay of up to 4,000 words. No exam papers.",
  assessments: [p("essay", "Extended Essay and required reflection", "Externally assessed", future
    ? "Submit a focused academic essay and the required reflection on the reflection and progress form (RPF)."
    : "Submit a focused academic essay and the reflections on the Reflections on Planning and Progress Form (RPPF).")],
  topics: [t("Research question and methodology", "essay"), t("Knowledge and understanding of the chosen field", "essay"),
    t("Analysis, line of argument and evaluation", "essay"), t("Reflecting on your research and learning", "essay")],
  requirements: [
    { label: "Research pathway", text: future ? "Choose a subject-focused essay or an interdisciplinary research question that integrates two DP subjects." : "Choose an approved subject for the session, or follow an approved interdisciplinary option such as World Studies where eligible." },
    { label: "Supervision and core points", text: "Work with a supervisor and complete the required reflection sessions. The overall EE grade combines with TOK for up to three Diploma points." },
  ],
  sources: [src("IB Extended Essay subject page", curriculum + "dp-core/extended-essay/"), future
    ? src("Official IB guide, first assessment 2027", guide + "extended-essay-first-assessment-2027-guide-sbs.pdf")
    : src("IB guide for the previous assessment model", "https://ibpublishing.ibo.org/extendedessay/apps/dpapp/guide.html?chapter=1&doc=d_0_eeyyy_gui_1602_1_e&part=2")],
});
const tok: CourseOverviewVariant = {
  id: "tok", name: "Theory of Knowledge", code: "TOK",
  summary: "No written exam. TOK is assessed by an exhibition and an essay.",
  assessments: [
    p("exhibition", "Exhibition · internal", "33%", "Choose one prescribed exhibition prompt and use three objects to show how TOK appears in the world. Submit commentary of no more than 950 words.", 10),
    p("essay", "Essay · external", "67%", "Write up to 1,600 words on one of the six prescribed titles issued for your session.", 10),
  ],
  topics: [
    t("Knowledge and the knower", "exhibition", "essay"),
    t("Areas of knowledge: history, human sciences, natural sciences, mathematics and the arts", "essay"),
  ],
  options: [{ label: "Optional themes", intro: "Study two of these themes alongside the core theme.", choices: ["Technology", "Language", "Politics", "Religion", "Indigenous societies"].map((title, i) => ({ code: String(i + 1), title: "Knowledge and " + title.toLowerCase() })) }],
  requirements: [{ label: "Core points", text: "TOK and the Extended Essay jointly contribute up to three points to the Diploma. The exhibition is internally marked and IB moderated." }],
  sources: [src("IB Theory of Knowledge subject page", curriculum + "dp-core/theory-of-knowledge/"), src("IB Theory of Knowledge subject brief", ibo + "/globalassets/new-structure/programmes/dp/pdfs/tok-sb-english.pdf")],
};
const cas: CourseOverviewVariant = {
  id: "cas", name: "Creativity, Activity, Service", code: "CAS",
  summary: "A required part of the DP core, assessed for completion by the school rather than by exam or points.",
  assessments: [
    p("portfolio", "CAS experiences and portfolio", "Completion requirement", "Keep evidence and reflections that demonstrate the seven CAS learning outcomes."),
    p("project", "CAS project", "Completion requirement", "Plan and carry out at least one collaborative project over a period of at least one month."),
  ],
  topics: [
    t("Creativity: creating or interpreting something original", "portfolio", "project"),
    t("Activity: physical effort supporting a healthy lifestyle", "portfolio", "project"),
    t("Service: voluntary engagement with a community need", "portfolio", "project"),
  ],
  requirements: [
    { label: "Duration and balance", text: "Engage regularly for at least 18 months, balancing the three strands. The CAS project itself may use one strand or combine them." },
    { label: "Seven learning outcomes", text: "Show evidence across the programme rather than across every individual experience.", items: [
      { text: "Recognise strengths and areas for growth." }, { text: "Take on challenges and develop skills." },
      { text: "Initiate and plan a CAS experience." }, { text: "Show commitment and perseverance." },
      { text: "Work collaboratively." }, { text: "Engage with an issue of global significance." },
      { text: "Recognise and consider the ethics of choices and actions." },
    ] },
  ],
  sources: [src("IB CAS subject page", curriculum + "dp-core/creativity-activity-and-service"), src("Official CAS guide", guide + "cas-guide.pdf")],
};

function arts(subject: "film" | "theatre", higher: boolean): CourseOverviewVariant {
  const level = higher ? "HL" : "SL";
  const film = subject === "film";
  const assessments = film ? [
    p("analysis", "Textual analysis · external", higher ? "20%" : "30%", "Analyse how a chosen extract of up to five minutes from a prescribed film constructs meaning, considering the film’s cultural context."),
    p("comparative", "Comparative study · external", higher ? "20%" : "30%", "Compare two films in a recorded multimedia study built around a common area of film focus."),
    p("portfolio", "Film portfolio · internal", higher ? "25%" : "40%", "Build evidence across three production roles and produce at least one completed film."),
    ...(higher ? [p("project", "Collaborative film project · external", "35%", "Work in a core production team to create an original completed film and document your individual contribution.")] : []),
  ] : [
    p("proposal", "Production proposal · internal", higher ? "20%" : "30%", "Choose a published play not studied before and propose how to stage it for a live audience."),
    p("research", "Research presentation · external", higher ? "20%" : "30%", "Research a world theatre tradition and physically explore a relevant performance convention."),
    p("collab", "Collaborative project · external", higher ? "25%" : "40%", "Devise and perform an original 7–10 minute ensemble production, documenting your individual artistic contribution."),
    ...(higher ? [p("solo", "Solo theatre piece · external", "35%", "Apply an aspect of a chosen theatre theorist’s work to a 4–7 minute solo performance.")] : []),
  ];
  return {
    id: subject + "-" + level.toLowerCase(), name: "IB " + (film ? "Film" : "Theatre") + " " + level, code: film ? "Film" : "Theatre",
    summary: `${assessments.length} assessed submissions and no conventional timed written paper.`,
    assessments,
    topics: film ? [
      t("Reading film", "analysis"), t("Contextualising film", "comparative"), t("Exploring film production roles", "portfolio"),
      ...(higher ? [t("Collaboratively producing film", "project")] : []),
    ] : [
      t("Staging play texts", "proposal"), t("Exploring world theatre traditions", "research"), t("Collaboratively creating original theatre", "collab"),
      ...(higher ? [t("Performing theatre theory", "solo")] : []),
    ],
    requirements: [{ label: "Assessment evidence", text: film ? "Keep planning and production records and identify your own contribution where the work is collaborative." : "Submit the specified recordings, paperwork and source lists. Every ensemble member performs in the collaborative project." }],
    sources: [
      src("IB " + (film ? "Film" : "Theatre") + " subject page", curriculum + "the-arts/" + subject + "/"),
      film ? src("IB assessment instructions", "https://ibpublishing.ibo.org/exinst/apps/exinst/index.html?chapter=2&doc=EX_instructions_2026_e&part=13")
        : src("Official IB Theatre guide", guide + "theatre-guide.pdf"),
    ],
  };
}

export const ibCoreAndArts: Record<string, CourseOverviewVariant[]> = {
  "ib/extended-essay/core": [ee(true), ee(false)],
  "ib/theory-of-knowledge/core": [tok],
  "ib/creativity-activity-service/core": [cas],
  "ib/film/sl": [arts("film", false)],
  "ib/film/hl": [arts("film", true)],
  "ib/theatre/sl": [arts("theatre", false)],
  "ib/theatre/hl": [arts("theatre", true)],
};

function dance(hl: boolean, future: boolean): CourseOverviewVariant {
  const level = hl ? "HL" : "SL";
  const assessments = future ? [
    p("investigate", "Investigating dance · external", hl ? "20%" : "30%", "Investigate a dance form and show its movement characteristics in a written report and practical video.", 22),
    p("experiment", "Experimenting with dance · external", hl ? "20%" : "30%", "Present three successive experiments from one creative process and justify artistic decisions.", 32),
    p("present", "Presenting dance · internal", hl ? "25%" : "40%", "Submit two resolved works and an artistic statement: one dance performed and one choreographed.", 40),
    ...(hl ? [p("project", "Dance project · external", "35%", "Plan, develop and realise a self-directed dance project, documenting the work and presenting it to an audience.", 27)] : []),
  ] : [
    p("compose", "Composition and analysis · external", hl ? "35%" : "40%", "Choreograph dance work and explain the development of your artistic intentions in an analytical statement."),
    p("investigate", "Dance investigation · external", hl ? "25%" : "20%", "Investigate and compare dances from different cultures or traditions."),
    p("present", "Dance performance · internal", "40%", "Submit performed dance works with the required programme notes."),
  ];
  return {
    id: future ? "dance-2029" : "dance-current",
    name: future ? `Dance ${level} · first assessed May 2029` : `Dance ${level} · current assessment`,
    code: "Dance",
    summary: future ? "This is the revised course for first teaching in August 2027 and first assessment in May 2029." : "The current course centres on dance-making, research and performance. No timed written papers.",
    assessments,
    topics: future ? [
      t("Dance forms and movement characteristics", "investigate"), t("Iterative creative practice", "experiment"),
      t("Choreography and performance", "present"), ...(hl ? [t("Developing and producing a dance project", "project")] : []),
    ] : [
      t("Composition and analysis", "compose"), t("World dance studies", "investigate"), t("Performance and interpretation", "present"),
    ],
    requirements: [{ label: "Portfolio and recordings", text: "Plan and retain the written and video evidence required for each assessment. Use the guide for your examination session as the syllabus changes in 2029." }],
    sources: future ? [
      src("IB dance curriculum update", ibo + "/university-admission/latest-curriculum-updates/dance-updates/"),
      src("IB Dance subject brief for May 2029", ibo + "/globalassets/new-structure/programmes/dp/pdfs/sb_dance_en.pdf"),
    ] : [
      src("IB Dance subject page", curriculum + "the-arts/dance/"),
      src("IB current examination instructions", "https://ibpublishing.ibo.org/exinst/apps/exinst/index.html?chapter=1&doc=EX_instructions_2026_e&part=13"),
    ],
  };
}
ibCoreAndArts["ib/dance/sl"] = [dance(false, false), dance(false, true)];
ibCoreAndArts["ib/dance/hl"] = [dance(true, false), dance(true, true)];
