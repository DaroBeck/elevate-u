import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";

const ib = "https://www.ibo.org/";
const dp = ib + "programmes/diploma-programme/curriculum/";
const docs = ib + "globalassets/new-structure/";
const guides = docs + "university-admission/pdfs/subject-guides/";
const p = (id: string, label: string, weight: number, summary: string, minutes?: number, marks?: number): OverviewAssessment =>
  ({ id, label, weight: weight + "%", summary, minutes, marks });
const t = (title: string, assessedIn: string[], subtopics?: string[], number?: string): OverviewTopic => ({ title, assessedIn, subtopics, number });

const musicBrief = docs + "programmes/dp/pdfs/dp-subject-brief-music-2020-en.pdf";
function music(hl: boolean): CourseOverviewVariant {
  const level = hl ? "HL" : "SL";
  return {
    id: "music-" + level.toLowerCase(), name: "IB Music " + level, code: "Music",
    summary: hl ? "Four assessed submissions, including the contemporary music-maker project. No timed exam papers." : "Three assessed submissions combining research, creation and performance. No timed exam papers.",
    assessments: [
      p("explore", "Exploring music in context · external", hl ? 20 : 30, "Submit a portfolio showing research, practical exploration and work as a creator and performer."),
      p("experiment", "Experimenting with music · internal", hl ? 20 : 30, "Document and reflect on practical experiments in creating and performing, informed by research."),
      p("present", "Presenting music · external", hl ? 30 : 40, "Present a selection of works and explain the choices behind your own creating and performing."),
      ...(hl ? [p("maker", "The contemporary music-maker · internal", 30, "Plan and realise a music project with collaborators and document your process and results.")] : []),
    ],
    topics: [
      t("Personal, local and global contexts", ["explore", "experiment", "present"]),
      t("Musical areas of inquiry", ["explore", "experiment", "present"], ["Socio-cultural and political expression", "Listening and performance", "Drama, movement and entertainment", "Music technology"]),
      ...(hl ? [t("Real-life collaboration and project management", ["maker"])] : []),
    ],
    requirements: [{ label: "Creating and performing", text: "Build practical evidence in both roles, not just written analysis. Check your session’s guide for recording and portfolio limits." }],
    sources: [{ label: "IB Music subject page", href: dp + "the-arts/music/" }, { label: "IB Music subject brief", href: musicBrief }],
  };
}

function visual(hl: boolean, revised: boolean): CourseOverviewVariant {
  const level = hl ? "HL" : "SL";
  const assessments = revised ? [
    p("portfolio", "Art-making inquiries portfolio · external", hl ? 30 : 40, "Document how investigation, experimentation, reflection and refinement informed your art-making.", undefined, 32),
    hl ? p("connect", "Artist project · external", 30, "Develop and situate a project artwork in response to a line of inquiry, showing links to relevant contexts and artists.", undefined, 40)
      : p("connect", "Connections study · external", 20, "Choose one of your resolved artworks and explain how it connects to your context and to artworks by other artists.", undefined, 24),
    hl ? p("works", "Selected resolved artworks · internal", 40, "Submit five works and justify the selection, with three non-selected examples and written context for the selected works.", undefined, 40)
      : p("works", "Resolved artworks · internal", 40, "Submit a coherent body of five resolved artworks with the supporting rationale.", undefined, 32),
  ] : [
    p("compare", "Comparative study · external", 20, "Compare at least three artworks by at least two artists; at HL, connect the research to your own art-making."),
    p("process", "Process portfolio · external", 40, "Select evidence of experimentation and development across art-making forms."),
    p("exhibit", "Exhibition · internal", 40, hl ? "Select 8–11 resolved artworks, with exhibition texts and a curatorial rationale." : "Select 4–7 resolved artworks, with exhibition texts and a curatorial rationale."),
  ];
  return {
    id: revised ? "visual-2027" : "visual-through-2026", name: `IB Visual Arts ${level} · ${revised ? "from 2027 assessment" : "through 2026 assessment"}`, code: "Visual arts",
    summary: "Three coursework submissions; no timed exam papers. Choose the edition matching your assessment session.",
    assessments,
    topics: revised ? [t("Art-making as inquiry", ["portfolio"]), t("Connecting work to artists, contexts and audiences", ["connect"]), t("Developing and presenting resolved artwork", ["works"])]
      : [t("Visual arts in context", ["compare", "process"]), t("Visual arts methods", ["process", "exhibit"]), t("Communicating visual arts", ["exhibit"])],
    requirements: [{ label: "Coursework", text: revised ? "Both levels submit five resolved works. The HL artist project and SL connections study are different tasks and should not be interchanged." : "The older edition uses an exhibition rather than the new resolved-artworks submission. Capture images of the exhibition and document each selected work." }],
    sources: [{ label: "IB Visual Arts subject page", href: dp + "the-arts/visual-arts/" },
      { label: revised ? "IB guide, first assessment 2027" : "IB examiner instructions, 2026 edition", href: revised ? guides + "visual-arts-first-assessment-2027-guide-sbs.pdf" : "https://ibpublishing.ibo.org/exinst/apps/exinst/index.html?chapter=5&doc=EX_instructions_2026_e&part=13" }],
  };
}

function design(hl: boolean, revised: boolean): CourseOverviewVariant {
  const hlLevel = hl ? "HL" : "SL";
  const core = ["Human factors and ergonomics", "Resource management and sustainable production", "Modelling", "Raw material to final product", "Innovation and design", "Classic design"];
  const extension = ["User-centred design", "Sustainability", "Innovation and markets", "Commercial production"];
  const assessments = revised ? [
    p("p1", "Paper 1 · Multiple choice", hl ? 25 : 20, "Multiple-choice questions on design in theory, practice and context.", hl ? 90 : 60, hl ? 40 : 30),
    p("p2", "Paper 2 · Product analysis", hl ? 45 : 40, "Short and extended responses combining design skills, concepts and knowledge in a product context.", hl ? 150 : 90),
    p("ia", "Design project · internal", hl ? 30 : 40, "Develop a portfolio through the stages of the design process. Both levels use the same criteria.", undefined, 33),
  ] : [
    p("p1", "Paper 1 · Multiple choice", hl ? 20 : 30, hl ? "Core and HL extension content." : "Questions across the six core topics.", hl ? 60 : 45),
    p("p2", "Paper 2 · Written responses", hl ? 20 : 30, "Data-based, short and extended responses across the core.", 90),
    ...(hl ? [p("p3", "Paper 3 · HL extension", 20, "Structured questions on the HL extension topics.", 90)] : []),
    p("ia", "Design project · internal", 40, hl ? "Build and evaluate a design, then consider detailed development and commercial production." : "Identify a design opportunity, develop a solution, model it, test it and evaluate it."),
  ];
  return {
    id: revised ? "dt-2027" : "dt-through-2026", name: `IB Design Technology ${hlLevel} · ${revised ? "from 2027 assessment" : "through 2026 assessment"}`, code: "Design technology",
    summary: revised || !hl ? "Two written papers and a design project." : "Three written papers and a design project.",
    assessments,
    topics: revised
      ? [t("Design in theory", ["p1", "p2"], undefined, "A"), t("Design in practice", ["p1", "p2", "ia"], undefined, "B"), t("Design in context", ["p1", "p2"], undefined, "C")]
      : [...core.map((s, i) => t(s, ["p1", "p2"], undefined, String(i + 1))), ...(hl ? extension.map((s, i) => t(s, ["p1", "p3"], undefined, String(i + 7))) : [])],
    requirements: [{ label: "Design project and practical work", text: revised ? "The design project is allocated 50 hours at both levels. The collaborative sciences project is separate from this assessed component." : `The individual design project is allocated ${hl ? "60" : "40"} hours. The 2027 edition changes both this requirement and the written assessments.` }],
    sources: [{ label: "IB Design Technology subject page", href: dp + "sciences/design-technology/" },
      { label: revised ? "IB guide, first assessment 2027" : "IB subject brief for assessment through 2026", href: revised ? guides + "design-technology-first-assessment-2027-guide-sbs.pdf" : docs + "programmes/dp/pdfs/" + (hl ? "design-technology--hl.pdf" : "design-technology---sl.pdf") }],
  };
}

const lap: CourseOverviewVariant = {
  id: "lap-2024", name: "IB Literature and Performance SL", code: "Literature and performance",
  summary: "One written paper, one externally marked assignment and a practical assessment with an oral.",
  assessments: [
    p("p1", "Paper 1 · Comparative essay", 30, "Choose one of four questions and compare two literary works from the course.", 105, 30),
    p("essay", "Written assignment · external", 30, "Analyse an extract from a dramatic work you explored through performance; explain your own staging choices in up to 2,000 words.", undefined, 26),
    p("ia", "Transformative performance and individual oral · internal", 40, "Transform a non-dramatic literary text into a performed piece and analyse the transformation in an individual oral.", undefined, 32),
  ],
  topics: [t("Engaging with literary texts", ["p1", "essay", "ia"]), t("Transforming texts", ["ia"]), t("Performing texts", ["essay", "ia"])],
  requirements: [{ label: "Works and performance", text: "Do not reuse a work from the written assignment or internal assessment in Paper 1. The transformative performance is limited to 10 minutes and the separate oral to 15 minutes." }],
  sources: [{ label: "IB Literature and Performance subject page", href: dp + "language-and-literature/literature-and-performance/" },
    { label: "Official IB guide", href: guides + "literature-performance-guide.pdf" }],
};

export const ibRemainingArtsAndDesign: Record<string, CourseOverviewVariant[]> = {
  "ib/music/sl": [music(false)], "ib/music/hl": [music(true)],
  "ib/visual-arts/sl": [visual(false, true), visual(false, false)], "ib/visual-arts/hl": [visual(true, true), visual(true, false)],
  "ib/design-technology/sl": [design(false, true), design(false, false)], "ib/design-technology/hl": [design(true, true), design(true, false)],
  "ib/literature-and-performance/sl": [lap],
};
