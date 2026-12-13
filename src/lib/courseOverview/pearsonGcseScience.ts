import type { CourseOverviewVariant, OverviewTopic } from "./model";

const pdfBase = "https://qualifications.pearson.com/content/dam/pdf/GCSE/Science/2016/Specification/";
const subjectPage = "https://qualifications.pearson.com/en/qualifications/edexcel-gcses/sciences-2016.html";
const practicalStatement = "https://qualifications.pearson.com/en/forms/gcse-sciences-9-1-practical-science-statement.html";

const science = {
  biology: {
    code: "1BI0", letter: "B", name: "Biology", split: 5, excluded: [] as number[],
    titles: ["Key concepts in biology", "Cells and control", "Genetics", "Natural selection and genetic modification", "Health, disease and the development of medicines", "Plant structures and their functions", "Animal coordination, control and homeostasis", "Exchange and transport in animals", "Ecosystems and material cycles"],
    subtitles: [["Cells and microscopy", "Enzymes", "Transport across membranes"], ["Cell division", "Stem cells", "The nervous system"], ["DNA and inheritance", "Variation"], ["Evolution", "Selective breeding and genetic engineering"], ["Pathogens and immunity", "Treatments and drug development"], ["Photosynthesis", "Water and sugar transport"], ["Hormones", "Blood glucose regulation"], ["Gas exchange and circulation", "Respiration"], ["Ecosystems and populations", "Material cycling"]],
  },
  chemistry: {
    code: "1CH0", letter: "C", name: "Chemistry", split: 5, excluded: [5, 9],
    titles: ["Key concepts in chemistry", "States of matter and mixtures", "Chemical changes", "Extracting metals and equilibria", "Separate chemistry 1", "Groups in the periodic table", "Rates of reaction and energy changes", "Fuels and Earth science", "Separate chemistry 2"],
    subtitles: [["Atomic structure and periodic table", "Bonding and types of substances", "Calculations and formulae"], ["Particle model", "Separation techniques"], ["Acids", "Electrolysis"], ["Reactivity and extraction", "Reversible reactions and equilibrium"], ["Transition metals", "Quantitative analysis", "Chemical cells"], ["Alkali metals, halogens and noble gases"], ["Reaction rate", "Heat transfers and bond energies"], ["Fuels", "Atmospheric chemistry"], ["Chemical tests", "Organic chemistry", "Polymers and materials"]],
  },
  physics: {
    code: "1PH0", letter: "P", name: "Physics", split: 7, excluded: [7, 11],
    titles: ["Key concepts of physics", "Motion and forces", "Conservation of energy", "Waves", "Light and the electromagnetic spectrum", "Radioactivity", "Astronomy", "Energy: forces doing work", "Forces and their effects", "Electricity and circuits", "Static electricity", "Magnetism and the motor effect", "Electromagnetic induction", "Particle model", "Forces and matter"],
    subtitles: [["Units and prefixes"], ["Motion graphs and equations", "Newton’s laws and momentum"], ["Energy stores and transfers", "Efficiency and resources"], ["Wave properties", "Sound"], ["Light and the electromagnetic spectrum"], ["Atomic nuclei", "Decay and half-life"], ["Solar system and orbiting bodies", "Stars and cosmology"], ["Work done and power"], ["Forces and interactions"], ["Circuits, current and potential difference", "Resistance and power"], ["Electric charge and fields"], ["Magnetic fields", "Motor effect"], ["Generator effect"], ["Density", "Heating and changes of state"], ["Elastic deformation"]],
  },
};

type ScienceKey = keyof typeof science;
function make(keys: ScienceKey[], higher: boolean): CourseOverviewVariant {
  const combined = keys.length > 1;
  const code = combined ? "1SC0" : science[keys[0]].code;
  const name = combined ? "Combined Science" : science[keys[0]].name;
  const file = combined ? "combinedscience" : keys[0];
  const tier = higher ? "Higher" : "Foundation";
  const suffix = higher ? "H" : "F";
  const assessments: CourseOverviewVariant["assessments"] = [];
  const topics: OverviewTopic[] = [];
  for (const key of keys) {
    const { letter, name, split, excluded, titles, subtitles } = science[key];
    const ids = [key + "-1", key + "-2"];
    const selected = (index: number) => !combined || !excluded.includes(index + 1);
    titles.forEach((title, index) => {
      if (selected(index)) topics.push({
        number: combined ? `${name} ${index + 1}` : String(index + 1),
        title,
        assessedIn: index === 0 ? ids : [ids[index < split ? 0 : 1]],
        // Combined Science can omit subtopics within shared headings.
        subtopics: combined ? undefined : subtitles[index],
      });
    });
    for (const [index, id] of ids.entries()) {
      const paper = index + 1;
      assessments.push({
        id,
        label: combined ? `Paper ${assessments.length + 1}: ${name} ${paper}` : `Paper ${paper}`,
        code: `${code}/${paper}${combined ? letter : ""}${suffix}`,
        minutes: combined ? 70 : 105,
        marks: combined ? 60 : 100,
        weight: combined ? "16.67%" : "50%",
        summary: titles.filter((_, i) => selected(i) && (i === 0 || (index === 0 ? i < split : i >= split))).join("; ") + ".",
      });
    }
  }
  return {
    id: suffix.toLowerCase(), name: `GCSE ${name} · ${tier}`, code,
    summary: combined
      ? "Six written papers: two each in Biology, Chemistry and Physics. The qualification gives a double grade."
      : "Two equally weighted written papers. The first topic supplies core ideas tested across both papers.",
    assessments, topics,
    topicNote: combined
      ? "Topic numbering follows the specification and skips the separate-science-only topics. Shared headings can also contain less content here than in the individual GCSEs."
      : "This map follows the numbered specification topics. Check the specification for individual Higher-only statements marked in bold.",
    requirements: [
      { label: "Tier entry", text: "Take every paper at the same tier. Calculators are permitted." },
      { label: "Core practicals", text: `Complete the ${combined ? "18" : "eight"} mandatory core practicals. Practical skills are assessed in the written papers, not through a separately graded coursework component. The centre submits the practical science statement.` },
    ],
    sources: [
      { label: "Official specification PDF", href: pdfBase + `gcse-${file}-spec.pdf` },
      { label: "Pearson GCSE Sciences subject page", href: subjectPage },
      { label: "Pearson practical science statement", href: practicalStatement },
    ],
  };
}
export const pearsonGcseScience: Record<string, CourseOverviewVariant[]> = Object.fromEntries(
  (Object.keys(science) as ScienceKey[]).map(key => [`gcse/${key}/edexcel`, [make([key], false), make([key], true)]]),
);
pearsonGcseScience["gcse/combined-science/edexcel"] = [make(["biology", "chemistry", "physics"], false), make(["biology", "chemistry", "physics"], true)];
