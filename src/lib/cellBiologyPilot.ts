export const cellBiologyPilotPath = "/gcse/biology/aqa/topical-questions";

export const cellBiologyTopics = {
  structure: "Cell structure and microscopy",
  division: "Cell division and stem cells",
  transport: "Transport in cells",
} as const;

export type CellBiologyQuestion = {
  id: string;
  topic: keyof typeof cellBiologyTopics;
  title: string;
  marks: readonly string[];
  prompt: string;
  answer: string;
  options?: readonly string[];
  correctIndex?: number;
};

// Original ElevateU questions. AQA Biology 8461, specification sections 4.1.1–4.1.3.
export const cellBiologyQuestions = [
  { id: "q1", topic: "structure", title: "Making proteins",
    prompt: "Which cell structure is the site of protein synthesis?",
    options: ["Cell membrane", "Ribosome", "Nucleus", "Mitochondrion"], correctIndex: 1,
    marks: ["Ribosome."],
    answer: "Ribosomes assemble proteins. The nucleus contains the genetic instructions; it is not where ribosomes assemble proteins." },
  { id: "q2", topic: "structure", title: "Comparing two cell types",
    prompt: "Give two differences between where DNA is found in a typical bacterium and in a typical animal cell.",
    marks: ["The bacterium’s main DNA is in the cytoplasm, not enclosed in a nucleus; most animal cell DNA is enclosed in a nucleus.", "A bacterium may contain additional small DNA circles called plasmids; these are not a usual feature of animal cells."],
    answer: "The main bacterial chromosome is not inside a nucleus. Bacteria may also carry plasmids, separate small rings of DNA; animal cells do not usually have these." },
  { id: "q3", topic: "structure", title: "Microscope magnification",
    prompt: "An onion cell measures 27 mm across in an image. Its actual width is 90 µm. Calculate the magnification and show your working.",
    marks: ["Convert 27 mm to 27,000 µm (or 90 µm to 0.09 mm).", "Divide image size by actual size, using the same units.", "Give ×300."],
    answer: "There are 1,000 µm in 1 mm, so 27 mm = 27,000 µm. Magnification = 27,000 ÷ 90 = ×300. Magnification has no units." },
  { id: "q4", topic: "structure", title: "Using a light microscope",
    prompt: "A student puts an onion epidermis slide on a light microscope. Explain why they should start with the lowest-power objective and why they might use a stain.",
    marks: ["Low power gives a wider field of view, making it easier to find the sample or centre a cell.", "A stain increases contrast so cell structures are easier to distinguish."],
    answer: "Start at low power to see more of the slide and locate a useful group of cells. Staining helps distinguish transparent structures; it does not increase magnification." },
  { id: "q5", topic: "structure", title: "A specialised root hair cell",
    prompt: "A root hair cell has a long extension and many mitochondria. Explain how each feature helps it absorb substances from soil.",
    marks: ["The extension increases the surface area in contact with the soil.", "A larger surface area allows more exchange, such as water uptake by osmosis.", "Mitochondria carry out aerobic respiration, supplying energy for active uptake of mineral ions."],
    answer: "The extension provides more membrane for exchange, so more water can enter by osmosis. Respiration in mitochondria supplies energy for active transport of mineral ions from the soil, even against a concentration gradient." },
  { id: "q6", topic: "division", title: "Replacing damaged skin",
    prompt: "Cells at the edge of a small graze divide. Describe the three main stages of the cell cycle that produce two genetically identical cells.",
    marks: ["The cell grows and copies its DNA before mitosis.", "One set of chromosomes moves to each end and the nucleus divides.", "The cytoplasm and cell membrane divide to produce two genetically identical daughter cells."],
    answer: "First the cell grows and duplicates its DNA. During mitosis, one copy of each chromosome goes to each end and the nucleus divides. Finally the cell splits its cytoplasm and membrane between the two daughter cells." },
  { id: "q7", topic: "division", title: "Chromosomes before and after division",
    prompt: "A body cell has 16 chromosomes before it copies its DNA. After mitosis and cell division, how many daughter cells are formed and how many chromosomes does each contain?",
    options: ["Two cells with 8 each", "Two cells with 16 each", "Four cells with 8 each", "Four cells with 16 each"], correctIndex: 1,
    marks: ["Two daughter cells, each with 16 chromosomes."],
    answer: "DNA is copied before division, so both new cells receive a complete set of 16 chromosomes." },
  { id: "q8", topic: "division", title: "A stem-cell treatment",
    prompt: "Researchers propose replacing damaged nerve cells with cells made from stem cells in a lab. Explain one potential benefit and one reason to evaluate the treatment carefully.",
    marks: ["Stem cells can differentiate into specialised nerve cells that could replace damaged cells.", "Replacing those cells might restore a lost function.", "A valid concern, such as unwanted cell division or rejection if the transplanted cells are not a good match."],
    answer: "Stem cells can differentiate into nerve cells. If those cells survive and function in the body, they may restore some lost function. Researchers must check for harmful effects such as uncontrolled division, and must test whether the treatment works in patients." },
  { id: "q9", topic: "transport", title: "Oxygen entering a cell",
    prompt: "The oxygen concentration outside a cell is higher than inside. Which process causes the net movement of oxygen into the cell?",
    options: ["Osmosis", "Active transport", "Diffusion", "Cell division"], correctIndex: 2,
    marks: ["Diffusion."],
    answer: "Oxygen moves down its concentration gradient. Osmosis describes the movement of water, not oxygen." },
  { id: "q10", topic: "transport", title: "Potato osmosis results",
    prompt: "Each potato cylinder starts at 2.50 g. After 30 minutes the final masses are 2.75 g at 0.0 mol/dm³, 2.50 g at 0.4 mol/dm³, and 2.20 g at 0.8 mol/dm³. Calculate the percentage mass change at 0.8 mol/dm³, explain the decrease, and identify the concentration showing no net change. State one variable to control other than time.",
    marks: ["(2.20 − 2.50) ÷ 2.50 × 100 = −12% (or 12% decrease).", "Water moved out of the potato cells through partially permeable membranes by osmosis.", "The surrounding solution was more concentrated than the solution inside the cells.", "0.4 mol/dm³ showed no net change.", "One valid control, such as the cylinders’ starting dimensions, the temperature, or the potato variety."],
    answer: "Mass fell by 0.30 g, which is 12% of the original mass. The more concentrated external solution drew water out by osmosis. At 0.4 mol/dm³, mass did not change, which suggests no net water movement. Cut cylinders to equal dimensions so their surface area does not vary." },
  { id: "q11", topic: "transport", title: "Uptake against a gradient",
    prompt: "A root cell contains a higher nitrate ion concentration than the soil. It still absorbs nitrate ions. Name the process, explain why diffusion alone cannot account for the uptake, and say where the energy comes from.",
    marks: ["Active transport.", "Uptake goes from lower concentration outside to higher concentration inside, against the concentration gradient.", "Energy comes from respiration."],
    answer: "The cell uses active transport to take nitrate ions from dilute soil into its more concentrated interior. Diffusion would give net movement down the gradient, in the opposite direction. Respiration supplies the energy." },
  { id: "q12", topic: "transport", title: "Surface area and cell size",
    prompt: "Two cube-shaped model cells are 1 mm and 3 mm along each edge. Calculate surface area to volume ratio for both, then explain which has more surface available for exchange per unit of volume.",
    marks: ["Small cube: 6 mm² ÷ 1 mm³ = 6:1.", "Large cube: 54 mm² ÷ 27 mm³ = 2:1.", "The smaller cube has more surface available per unit of volume, which helps exchange meet the cell’s needs."],
    answer: "The small cube has six 1 mm² faces and a volume of 1 mm³. The large cube has six 9 mm² faces and a volume of 27 mm³. The large cube has more surface in total, but the small cube has three times as much surface per unit volume." },
] as const satisfies readonly CellBiologyQuestion[];
