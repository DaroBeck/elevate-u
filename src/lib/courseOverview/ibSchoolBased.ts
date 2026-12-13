import type { CourseOverviewVariant, OverviewAssessment, OverviewTopic } from "./model";
const ib = "https://www.ibo.org/";
const guides = ib + "globalassets/new-structure/university-admission/pdfs/subject-guides/";
const listing = ib + "programmes/diploma-programme/curriculum/other-dp-subjects-offered-by-the-ib/";
const p = (id: string, label: string, minutes: number | undefined, weight: number, summary: string, marks?: number): OverviewAssessment =>
  ({ id, label, minutes, weight: weight + "%", summary, marks });
const notes = (titles: string[], ids: string[]): OverviewTopic[] => titles.map((title, i) => ({ title, number: String(i + 1), assessedIn: ids }));
function course(slug: string, title: string, summary: string, assessments: OverviewAssessment[], topics: OverviewTopic[], requirements: CourseOverviewVariant["requirements"]): CourseOverviewVariant {
  return {
    id: slug + "-sbs", name: `IB ${title} SL · School-based syllabus`, code: title,
    summary, assessments, topics,
    requirements: [{ label: "Limited availability", text: "This school-based syllabus is only available at participating IB schools. Confirm the examination session and availability with your school." }, ...requirements],
    sources: [{ label: "Official IB syllabus guide", href: guides + slug + "-guide-sbs.pdf" }, { label: "IB information on other DP subjects", href: listing }],
  };
}
const artTopics = ["Ancient Greece", "Ancient Rome", "Christendom before 1400", "South and Southeast Asia before 1300", "Americas before 1600", "China and Japan c.1000–1600", "Islamic world c.600–1600", "Renaissance", "Baroque", "Rococo to Realism", "Modern art in Europe and America", "Global contemporary art"];
const art = course("art-history", "Art History", "Two written papers and a comparative investigation.",
  [p("p1","Paper 1 · Image analysis",90,30,"Answer two stimulus questions from different studied topics. The prescribed image list changes by session.",40),
   p("p2","Paper 2 · Thematic essays",90,40,"Write essays on two of the six core themes, each using a different syllabus topic.",30),
   p("ia","Comparative investigation · internal",undefined,30,"Submit an illustrated art-historical comparison.",34)],
  [...notes(artTopics,["p1","p2"]),{title:"Research and comparison of artworks",assessedIn:["ia"]}],
  [{label:"Topic choice",text:"Select two of the twelve topics. Work through the core themes in both selected topics and use the current prescribed list for Paper 1."}]);
art.options = [{ label: "Study options", intro: "Select two. Cover each of the six core themes across the topics.", choices: artTopics.map((title,i)=>({title,code:String(i+1)})) }];

const astro = course("astronomy","Astronomy","Two written exams and an individual investigation.",
  [p("p1","Paper 1 · Short answers",45,30,"Answer all short-answer questions."),
   p("p2","Paper 2 · Written answers",90,50,"Answer all questions, including shorter and extended responses."),
   p("ia","Individual investigation · internal",undefined,20,"Plan and report an independently researched astronomical investigation.")],
  [...notes(["Stars","The planets","Galaxies","Cosmology"],["p1","p2"]), {title:"Practical work and astronomical investigation",assessedIn:["ia"]}],
  [{label:"Practical scheme",text:"Take part in the practical programme and group 4 project as well as completing the individual investigation."}]);

const food = course("food-science-technology","Food Science and Technology","Two written papers and an individual food investigation.",
  [p("p1","Paper 1 · Short and extended responses",60,30,"Answer compulsory questions from across the four core topics.",40),
   p("p2","Paper 2 · Written responses",120,50,"Answer four multi-part questions, one on each core topic.",80),
   p("ia","Food investigation · internal",undefined,20,"Use scientific methods to conduct and communicate a food investigation.",24)],
  [
    {title:"Nutrition",assessedIn:["p1","p2"],number:"1",subtopics:["Nutrients, dietary needs and nutritional status"]},
    {title:"Materials, components and their properties",assessedIn:["p1","p2"],number:"2",subtopics:["Roles of proteins, fats, carbohydrates and other ingredients"]},
    {title:"Food quality and safety",assessedIn:["p1","p2"],number:"3",subtopics:["Spoilage and food poisoning","Safe handling, sensory properties and packaging"]},
    {title:"Food process engineering",assessedIn:["p1","p2"],number:"4",subtopics:["Processing and preservation","Colour, flavour and texture"]},
    {title:"Food investigation skills",assessedIn:["ia"]},
  ],[{label:"Practical scheme",text:"Complete practical activities and the group 4 project in addition to the investigation submitted for assessment."}]);

const literary = course("literary-arts","Literary Arts","Three submitted pieces of coursework, with no timed exam.",
  [p("portfolio","Literary arts inquiries portfolio · external",undefined,35,"Demonstrate two lines of creative inquiry using excerpts in at least two literary forms, plus critical reflections."),
   p("manuscript","Manuscript · external",undefined,35,"Select finished original writing for publication, up to 15 pages and 3,750 words, with a declaration of intent."),
   p("essay","Connections essay · internal",undefined,30,"In up to 3,000 words, connect literary works and creative techniques to the development of your own practice.")],
  [{title:"Literary cultures, reading and creative inquiry",assessedIn:["portfolio","essay"]},
   {title:"Literary arts creative practice",assessedIn:["portfolio","manuscript","essay"]},
   {title:"Expression and communication",assessedIn:["manuscript","essay"]}],
  [{label:"Portfolio evidence",text:"Use no more than 110 lines of creative excerpts and 1,500 words of reflections across both lines of inquiry; keep a separate source list."}]);

const brazilTitles=["Agricultural and industrial development and territory","Demographic change and urbanisation","Brazil and the New World Order","Environment and society","Portuguese colonisation in America","Citizenship and the Brazilian state, 1822–1930","Modernisation of Brazil, 1930–1964","Civil–military dictatorship and democratic construction"];
const brazil = course("brazilian-social-studies","Brazilian Social Studies","Two exams covering Brazilian history and geography, and a research investigation.",
  [p("p1","Paper 1 · Core source questions",90,35,"Answer structured questions on core topics 3 and 7.",40),
   p("p2","Paper 2 · Essays",90,40,"Answer two essays on different topics from the six non-core areas.",30),
   p("ia","Research investigation · internal",undefined,25,"Complete a historical or geographical investigation on a topic you choose.",28)],
  brazilTitles.map((title,i)=>({title,number:String(i+1),assessedIn:i===2||i===6?["p1"]:["p2"]})),
  [{label:"Research focus",text:"Choose a question grounded in Brazilian history or geography and use appropriate historical or geographical evidence."}]);

const turkeyTitles=["Turkey at the dawn of the twentieth century","The Republic: change and transformation, 1923–1945","Interwar global change and its effects on Turkey","The Second World War and Turkey, 1939–1945","Reconstruction, democracy and regional developments, 1945–1991","Globalisation and Turkey’s relations with the world and Europe since 1991"];
const turkey = course("turkey-20th-century","Turkey in the 20th Century","Two written papers and one investigative project.",
  [p("p1","Paper 1 · Rotating source topic",60,30,"Answer four structured questions on the year’s selected topic from Topics 1–5.",24),
   p("p2","Paper 2 · Essays",90,45,"Write two essays on different topics. Topic 6 is included; the topic assessed in Paper 1 is excluded.",30),
   p("ia","Investigative project · internal",undefined,25,"Research and present a focused investigation.",25)],
  turkeyTitles.map((title,i)=>({title,number:String(i+1),assessedIn:i===5?["p2"]:["p1","p2"],
    note:i===5?"Always eligible for Paper 2.":"Eligible for only one paper per sitting."})),
  [{label:"Topic rotation",text:"The Paper 1 topic is not disclosed in advance. Prepare all six topics rather than using a past year's Paper 1 as a forecast."}]);

const marineGuide = "https://xmltwo.ibo.org/publications/EAD/2026_EN/SBS/SBS_MarineScience_EN.pdf";
const marine = course("marine-science", "Marine Science",
  "First assessed in 2026. Two written papers assess the full syllabus, alongside an individual scientific investigation.",
  [
    p("p1", "Paper 1 · Short answers and data", 90, 40, "Both sections are compulsory: short answers (25 marks), then questions on data and experimental work (25 marks).", 50),
    p("p2", "Paper 2 · Written responses", 90, 40, "Complete the compulsory data and short-answer questions (34 marks), then choose one of two extended-response questions (16 marks).", 50),
    p("ia", "Scientific investigation · internal", undefined, 20, "Investigate a research question and submit a report of up to 3,000 words. Your school marks the work and the IB moderates it.", 24),
  ],
  [
    { number: "1", title: "Ocean basin formation, structure and change", assessedIn: ["p1", "p2"], subtopics: [
      "Origins of the oceans", "Basin structure and features", "Mapping and describing ocean basins", "Plate tectonics and earthquakes", "Coastal landforms and processes", "Living on changing coastlines",
    ] },
    { number: "2", title: "Physical and chemical properties of seawater", assessedIn: ["p1", "p2"], subtopics: [
      "Physical properties of water", "Seawater chemistry", "Acidification", "How ocean water properties vary with depth",
    ] },
    { number: "3", title: "Water movement", assessedIn: ["p1", "p2"], subtopics: [
      "Surface currents", "Waves driven by wind", "Tsunamis and wave hazards", "Tides", "Density-driven circulation and upwelling",
    ] },
    { number: "4", title: "The ocean, atmosphere and climate", assessedIn: ["p1", "p2"], subtopics: [
      "Ocean–atmosphere interactions", "The water cycle", "Storms over the ocean", "Ice and climate", "Past climate records and climate change",
    ] },
    { number: "5", title: "Energy, productivity and life in the sea", assessedIn: ["p1", "p2"], subtopics: [
      "Energy and biological productivity", "The role of plankton", "Life on and near the seabed", "Life in the water column",
    ] },
    { number: "6", title: "Marine ecosystems", assessedIn: ["p1", "p2"], subtopics: [
      "Ecosystems built around plants and algae", "Life between the tides", "Open-ocean ecosystems",
    ] },
    { title: "Individual scientific investigation", assessedIn: ["ia"] },
  ],
  [
    { label: "Practical programme", text: "Allow 20 hours for practical work, 10 for the collaborative sciences project and 10 for the individual investigation." },
    { label: "Calculators", text: "Calculators are allowed on both papers, subject to the IB’s rules for the examination session." },
    { label: "Paper 2 choice", text: "The choice is between extended-response questions, not between optional topics to study. There is no fixed topic split between the two papers." },
  ],
);
marine.sources = [
  { label: "IB Marine Science guide · first assessment 2026", href: marineGuide },
  { label: "IB Examiner Instructions · school-based syllabuses", href: "https://ibpublishing.ibo.org/exinst/apps/exinst/index.html?chapter=1&doc=EX_instructions_2026_e&part=16" },
];

export const ibSchoolBased: Record<string, CourseOverviewVariant[]> = {
  "ib/marine-science/sl": [marine], "ib/art-history/sl": [art], "ib/astronomy/sl": [astro], "ib/food-science-and-technology/sl": [food],
  "ib/literary-arts/sl": [literary], "ib/brazilian-social-studies/sl": [brazil], "ib/turkey-in-the-20th-century/sl": [turkey],
};
