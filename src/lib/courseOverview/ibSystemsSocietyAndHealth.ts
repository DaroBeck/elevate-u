import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";

const root = "https://www.ibo.org";
const programme = root + "/programmes/diploma-programme/curriculum/";
const p = (id: string, label: string, weight: number, summary: string, minutes?: number, marks?: number): OverviewAssessment =>
  ({ id, label, weight: weight + "%", summary, minutes, marks });
const t = (number: string, title: string, assessedIn: string[], subtopics?: string[]): OverviewTopic => ({ number, title, assessedIn, subtopics });

function ess(hl: boolean): CourseOverviewVariant {
  return {
    id: "ess-2026-" + (hl ? "hl" : "sl"), name: `IB Environmental Systems and Societies ${hl ? "HL" : "SL"} · first assessed 2026`, code: "ESS",
    summary: "Two written examinations and one independently researched inquiry. Both papers can draw across syllabus topics.",
    assessments: [
      p("p1","Paper 1 · Case study",hl ? 30 : 25,"Interpret data and answer questions using an unfamiliar case study and resource booklet.",hl ? 120 : 60,hl ? 70 : 35),
      p("p2","Paper 2 · Short answers and essays",50,hl ? "Answer compulsory short/data questions and two structured essays from three." : "Answer compulsory short/data questions and one structured essay from two.",hl ? 150 : 120,hl ? 80 : 60),
      p("ia","Individual investigation · internal",hl ? 20 : 25,"Investigate a focused environmental issue using primary or secondary data and discuss a strategy with relevant perspectives.",undefined,30),
    ],
    topics: [
      t("1","Foundation",["p1","p2"],["Perspectives, systems and sustainability"]),
      t("2","Ecology",["p1","p2"],["Organisms and ecosystems","Energy and cycling of matter","Biomes and changes in ecosystems"]),
      t("3","Biodiversity and conservation",["p1","p2"],["Biodiversity and evolution","Threats and conservation strategies"]),
      t("4","Water",["p1","p2"],["Water systems and access","Aquatic food production and pollution"]),
      t("5","Land",["p1","p2"],["Soils","Terrestrial food production"]),
      t("6","Atmosphere and climate change",["p1","p2"],["Atmosphere, climate change and ozone"]),
      t("7","Natural resources",["p1","p2"],["Use of resources, energy, waste and environmental management"]),
      t("8","Human populations and urban systems",["p1","p2"],["Human population dynamics and urban planning","Urban pollution"]),
      ...(hl ? [t("HL","HL lenses",["p1","p2"],["Environmental law","Environmental economics","Environmental ethics"])] : []),
    ],
    requirements: [{ label: "Practical programme", text: "Complete practical work, the collaborative sciences project and an individual investigation. Bring an approved calculator to both written papers." }],
    sources: [
      { label: "IB Environmental Systems and Societies subject page", href: programme + "sciences/environmental-systems-and-societies/" },
      { label: "IB official guide (first assessment 2026)", href: root + "/globalassets/new-structure/university-admission/pdfs/subject-guides/environmental-systems-societies-guide.pdf" },
    ],
  };
}

function sehs(hl: boolean): CourseOverviewVariant {
  return {
    id: "sehs-2026-" + (hl ? "hl" : "sl"), name: `IB Sports, Exercise and Health Science ${hl ? "HL" : "SL"} · first assessed 2026`, code: "SEHS",
    summary: "Two written papers and an individually assessed scientific investigation. Paper 1 is split into two sections.",
    assessments: [
      p("p1","Paper 1 · Multiple choice and data",36,"Section A tests multiple-choice questions; section B uses data and experimental work.",hl ? 105 : 90),
      p("p2","Paper 2 · Written responses",40,"Short and extended written responses combine topics and scientific skills in applied contexts.",hl ? 150 : 90),
      p("ia","Scientific investigation · internal",24,"Frame an individual research question, gather and analyse evidence and report your findings in up to 3,200 words."),
    ],
    topics: [
      t("A","Exercise physiology and nutrition of the human body",["p1","p2"],["Communication in the body","Hydration and nutrition","Responses to exercise"]),
      t("B","Biomechanics",["p1","p2"],["Generating movement","Forces and motion","Injury"]),
      t("C","Sports psychology and motor learning",["p1","p2"],["Individual differences","Motor learning","Motivation","Stress and coping","Psychological skills"]),
      t("","Scientific inquiry and practical skills",["p1","p2","ia"],["Experimental design","Data collection and analysis","Conclusions and evaluation"]),
    ],
    requirements: [{ label: "Experimental programme", text: "Complete the practical programme and collaborative sciences project as well as the individual investigation. The HL syllabus extends content within the same three themes." }],
    sources: [
      { label: "IB Sports, Exercise and Health Science subject page", href: programme + "sciences/sports-exercise-and-health-science/" },
      { label: "IB subject brief (first assessment 2026)", href: root + "/globalassets/new-structure/university-admission/pdfs/sports-exercise-health-science-september-session-en.pdf" },
    ],
  };
}

function digital(hl: boolean): CourseOverviewVariant {
  return {
    id: "digital-society-" + (hl ? "hl" : "sl"), name: "IB Digital Society " + (hl ? "HL" : "SL"), code: "Digital society",
    summary: hl ? "Three written papers and an inquiry project. Paper 3 uses a pre-released brief." : "Two written papers and an inquiry project.",
    assessments: [
      p("p1","Paper 1 · Integrated syllabus questions",hl ? 35 : 40,hl ? "Apply course concepts, content and contexts to real examples, including the HL work on challenges and interventions." : "Connect concepts, content, contexts and real-world examples.",hl ? 135 : 90),
      p("p2","Paper 2 · Source questions",hl ? 20 : 30,"Analyse and evaluate provided sources using ideas from across the course.",75),
      ...(hl ? [p("p3","Paper 3 · Pre-release",25,"Respond to a challenge and assess a related intervention using the pre-released brief.",75)] : []),
      p("ia","Inquiry project · internal",hl ? 20 : 30,"Investigate the effects and implications of a digital system for people and communities."),
    ],
    topics: [
      t("2","Concepts",["p1","p2"],["Change","Expression","Identity","Power","Space","Systems","Values and ethics"]),
      t("3","Content",["p1","p2"],["Data and algorithms","Computers and networks","Media","Artificial intelligence","Robotics and autonomy"]),
      t("4","Contexts",["p1","p2"],["Culture","Economy","Environment","Health","Human knowledge","Politics","Society"]),
      ...(hl ? [t("HL","Challenges and interventions",["p1","p3"],["Global wellbeing","Governance and human rights","Sustainable development"])] : []),
      t("","Digital inquiry and evaluating evidence",["p1","p2","ia"]),
    ],
    requirements: [{ label: "Inquiry project", text: "Pick a specific real-world digital system and use sources to support a focused inquiry. The project requirements are shared across SL and HL." }],
    sources: [
      { label: "IB Digital Society subject page", href: programme + "individuals-and-societies/digital-society/" },
      { label: "IB Digital Society subject brief", href: root + "/globalassets/new-structure/recognition/pdfs/digital-society-subject-brief-en.pdf" },
    ],
  };
}

export const ibSystemsSocietyAndHealth: Record<string, CourseOverviewVariant[]> = {
  "ib/environmental-systems-and-societies/sl": [ess(false)],
  "ib/environmental-systems-and-societies/hl": [ess(true)],
  "ib/sports-exercise-and-health-science/sl": [sehs(false)],
  "ib/sports-exercise-and-health-science/hl": [sehs(true)],
  "ib/digital-society/sl": [digital(false)],
  "ib/digital-society/hl": [digital(true)],
};
