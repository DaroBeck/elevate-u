// Content for the branded study sheets (formula sheets and command word
// guides) that open as PDFs from a subject page. Wording is ElevateU's own;
// equation lists follow the DfE subject content that every GCSE / A level
// board in England works from, so one list serves all boards.

export type SheetRow = {
  /** The equation or formula, as plain Unicode. */
  eq: string;
  /** What it means, in words. */
  words?: string;
  /** Only in the full A level, so left off AS sheets. */
  aLevelOnly?: boolean;
  /** Higher tier only (GCSE). */
  higher?: boolean;
};
export type SheetSection = { title: string; note?: string; rows: SheetRow[] };
export type FormulaSheet = { intro: string; sections: SheetSection[]; footnote?: string };
export type CommandWord = { word: string; meaning: string };
export type CommandWordGuide = { area: string; intro: string; words: CommandWord[] };

const physicsRecall: SheetSection = {
  title: "Physics: equations to learn",
  note: "You need to recall these. They are not given in the exam.",
  rows: [
    { eq: "W = mg", words: "weight (N) = mass (kg) × gravitational field strength (N/kg)" },
    { eq: "W = Fs", words: "work done (J) = force (N) × distance moved along the line of the force (m)" },
    { eq: "F = ke", words: "force (N) = spring constant (N/m) × extension (m)" },
    { eq: "M = Fd", words: "moment of a force (Nm) = force (N) × perpendicular distance (m)" },
    { eq: "p = F / A", words: "pressure (Pa) = force normal to a surface (N) ÷ area of that surface (m²)" },
    { eq: "s = vt", words: "distance travelled (m) = speed (m/s) × time (s)" },
    { eq: "a = Δv / t", words: "acceleration (m/s²) = change in velocity (m/s) ÷ time taken (s)" },
    { eq: "F = ma", words: "resultant force (N) = mass (kg) × acceleration (m/s²)" },
    { eq: "p = mv", words: "momentum (kg m/s) = mass (kg) × velocity (m/s)", higher: true },
    { eq: "Ek = ½mv²", words: "kinetic energy (J) = 0.5 × mass (kg) × speed² (m/s)²" },
    { eq: "Ep = mgh", words: "gravitational potential energy (J) = mass (kg) × g (N/kg) × height (m)" },
    { eq: "P = E / t", words: "power (W) = energy transferred (J) ÷ time (s)" },
    { eq: "P = W / t", words: "power (W) = work done (J) ÷ time (s)" },
    { eq: "efficiency = useful output ÷ total input", words: "works for energy transfers or for power; × 100 for a percentage" },
    { eq: "v = fλ", words: "wave speed (m/s) = frequency (Hz) × wavelength (m)" },
    { eq: "Q = It", words: "charge flow (C) = current (A) × time (s)" },
    { eq: "V = IR", words: "potential difference (V) = current (A) × resistance (Ω)" },
    { eq: "P = VI", words: "power (W) = potential difference (V) × current (A)" },
    { eq: "P = I²R", words: "power (W) = current² (A²) × resistance (Ω)" },
    { eq: "E = Pt", words: "energy transferred (J) = power (W) × time (s)" },
    { eq: "E = QV", words: "energy transferred (J) = charge flow (C) × potential difference (V)" },
    { eq: "ρ = m / V", words: "density (kg/m³) = mass (kg) ÷ volume (m³)" },
  ],
};

const physicsGiven: SheetSection = {
  title: "Physics: equations to select and apply",
  note: "These are usually printed on the equation sheet in the exam. Know what each symbol means and when to use it.",
  rows: [
    { eq: "v² − u² = 2as", words: "final velocity² − initial velocity² = 2 × acceleration × distance" },
    { eq: "F = mΔv / Δt", words: "force (N) = change in momentum (kg m/s) ÷ time taken (s)", higher: true },
    { eq: "Ee = ½ke²", words: "elastic potential energy (J) = 0.5 × spring constant (N/m) × extension² (m²)" },
    { eq: "ΔE = mcΔθ", words: "change in thermal energy (J) = mass (kg) × specific heat capacity (J/kg °C) × temperature change (°C)" },
    { eq: "E = mL", words: "energy for a change of state (J) = mass (kg) × specific latent heat (J/kg)" },
    { eq: "T = 1 / f", words: "period (s) = 1 ÷ frequency (Hz)" },
    { eq: "magnification = image height ÷ object height", words: "lenses (separate physics)" },
    { eq: "F = BIl", words: "force on a conductor (N) = magnetic flux density (T) × current (A) × length (m)", higher: true },
    { eq: "Vp / Vs = np / ns", words: "transformer: p.d. ratio = turns ratio (primary / secondary)", higher: true },
    { eq: "Vs Is = Vp Ip", words: "transformer power in = power out (100% efficient)" },
    { eq: "pV = constant", words: "gas at constant temperature: pressure (Pa) × volume (m³)" },
    { eq: "p = hρg", words: "pressure in a liquid (Pa) = height of column (m) × density (kg/m³) × g (N/kg)", higher: true },
  ],
};

const chemistryGcse: SheetSection = {
  title: "Chemistry: calculations",
  rows: [
    { eq: "moles = mass ÷ Mr", words: "n (mol) = m (g) ÷ relative formula mass" },
    { eq: "concentration = mass ÷ volume", words: "g/dm³ = mass of solute (g) ÷ volume of solution (dm³)" },
    { eq: "concentration = moles ÷ volume", words: "mol/dm³ = n (mol) ÷ volume (dm³)", higher: true },
    { eq: "1 dm³ = 1000 cm³", words: "divide cm³ by 1000 to get dm³" },
    { eq: "Avogadro constant = 6.02 × 10²³", words: "particles in one mole of a substance", higher: true },
    { eq: "gas volume = moles × 24 dm³", words: "at room temperature and pressure (separate chemistry)", higher: true },
    { eq: "Rf = distance moved by substance ÷ distance moved by solvent", words: "paper chromatography; Rf is always less than 1" },
    { eq: "atom economy = (Mr of desired product ÷ total Mr of reactants) × 100", words: "as a percentage" },
    { eq: "percentage yield = (actual yield ÷ theoretical yield) × 100", words: "mass actually made compared with the maximum possible" },
    { eq: "mean rate = quantity used or made ÷ time", words: "g/s, cm³/s or mol/s; the gradient of a tangent gives the rate at an instant" },
    { eq: "energy change = bonds broken − bonds made", words: "negative = exothermic, positive = endothermic" },
  ],
};

const biologyGcse: SheetSection = {
  title: "Biology: calculations",
  rows: [
    { eq: "magnification = image size ÷ real size", words: "rearrange for real size = image size ÷ magnification" },
    { eq: "1 mm = 1000 µm, 1 µm = 1000 nm", words: "convert units before you divide" },
    { eq: "percentage change = (change ÷ original value) × 100", words: "osmosis practicals: change in mass" },
    { eq: "rate = change ÷ time", words: "for example 1 ÷ time for an enzyme reaction" },
    { eq: "mean = total ÷ number of values", words: "leave out anomalous results" },
    { eq: "population estimate = (total area ÷ area sampled) × number counted", words: "quadrat sampling" },
    { eq: "cardiac output = stroke volume × heart rate", words: "used by some boards; check your specification" },
  ],
};

const mathsGcse: FormulaSheet = {
  intro: "Formulas you should know by heart. Your exam may give some of them on a formula sheet: check what your board provides.",
  sections: [
    { title: "Number and money", rows: [
      { eq: "percentage change = (change ÷ original) × 100" },
      { eq: "simple interest = P × r × n ÷ 100", words: "P = amount invested, r = % rate, n = years" },
      { eq: "compound interest: A = P(1 + r/100)ⁿ", words: "also used for depreciation with (1 − r/100)" },
      { eq: "speed = distance ÷ time" },
      { eq: "density = mass ÷ volume" },
      { eq: "pressure = force ÷ area" },
    ]},
    { title: "Area and perimeter", rows: [
      { eq: "rectangle: A = lw" },
      { eq: "triangle: A = ½bh" },
      { eq: "parallelogram: A = bh" },
      { eq: "trapezium: A = ½(a + b)h", words: "a and b are the parallel sides" },
      { eq: "circle: C = πd = 2πr, A = πr²" },
      { eq: "arc length = (θ ÷ 360) × 2πr, sector area = (θ ÷ 360) × πr²" },
    ]},
    { title: "Volume and surface area", rows: [
      { eq: "cuboid: V = lwh" },
      { eq: "prism: V = area of cross-section × length" },
      { eq: "cylinder: V = πr²h, curved surface area = 2πrh" },
    ]},
    { title: "Triangles", rows: [
      { eq: "Pythagoras: a² + b² = c²", words: "c is the hypotenuse" },
      { eq: "sin θ = O/H, cos θ = A/H, tan θ = O/A", words: "SOH CAH TOA" },
      { eq: "sine rule: a / sin A = b / sin B = c / sin C", higher: true },
      { eq: "cosine rule: a² = b² + c² − 2bc cos A", higher: true },
      { eq: "area = ½ab sin C", higher: true },
    ]},
    { title: "Algebra", rows: [
      { eq: "quadratic formula: x = (−b ± √(b² − 4ac)) ÷ 2a", words: "solves ax² + bx + c = 0", higher: true },
      { eq: "straight line: y = mx + c", words: "m = gradient = change in y ÷ change in x, c = y-intercept" },
      { eq: "perpendicular gradients multiply to −1", higher: true },
      { eq: "circle centred on the origin: x² + y² = r²", higher: true },
      { eq: "nth term of a linear sequence = dn + (first term − d)", words: "d = common difference" },
    ]},
    { title: "Probability", rows: [
      { eq: "P(not A) = 1 − P(A)" },
      { eq: "P(A or B) = P(A) + P(B)", words: "for mutually exclusive events" },
      { eq: "P(A and B) = P(A) × P(B)", words: "for independent events" },
      { eq: "expected frequency = probability × number of trials" },
    ]},
  ],
};

const mathsALevel: FormulaSheet = {
  intro: "Formulas you need to know that are not in the exam formula booklet. Learn these alongside the booklet itself.",
  sections: [
    { title: "Algebra", rows: [
      { eq: "x = (−b ± √(b² − 4ac)) ÷ 2a", words: "discriminant b² − 4ac: > 0 two roots, = 0 one, < 0 none" },
      { eq: "aˣ × aʸ = aˣ⁺ʸ,  aˣ ÷ aʸ = aˣ⁻ʸ,  (aˣ)ʸ = aˣʸ" },
      { eq: "aⁿ = x  ⇔  n = logₐ x" },
      { eq: "log a + log b = log ab,  log a − log b = log (a/b),  k log a = log aᵏ" },
    ]},
    { title: "Coordinate geometry", rows: [
      { eq: "y − y₁ = m(x − x₁)" },
      { eq: "perpendicular lines: m₁m₂ = −1" },
      { eq: "circle: (x − a)² + (y − b)² = r²", words: "centre (a, b), radius r" },
    ]},
    { title: "Trigonometry", rows: [
      { eq: "tan θ = sin θ ÷ cos θ" },
      { eq: "sin²θ + cos²θ = 1" },
      { eq: "sec²θ = 1 + tan²θ,  cosec²θ = 1 + cot²θ", aLevelOnly: true },
      { eq: "sin 2A = 2 sin A cos A", aLevelOnly: true },
      { eq: "cos 2A = cos²A − sin²A = 2cos²A − 1 = 1 − 2sin²A", aLevelOnly: true },
      { eq: "tan 2A = 2 tan A ÷ (1 − tan²A)", aLevelOnly: true },
      { eq: "arc length s = rθ,  sector area A = ½r²θ", words: "θ in radians", aLevelOnly: true },
      { eq: "area of a triangle = ½ab sin C" },
    ]},
    { title: "Differentiation", rows: [
      { eq: "d/dx (xⁿ) = nxⁿ⁻¹" },
      { eq: "d/dx (eᵏˣ) = keᵏˣ,  d/dx (ln x) = 1/x", aLevelOnly: true },
      { eq: "d/dx (sin kx) = k cos kx,  d/dx (cos kx) = −k sin kx", aLevelOnly: true },
      { eq: "product rule: d/dx (uv) = u dv/dx + v du/dx", aLevelOnly: true },
      { eq: "chain rule: dy/dx = dy/du × du/dx", aLevelOnly: true },
    ]},
    { title: "Integration", rows: [
      { eq: "∫ xⁿ dx = xⁿ⁺¹ ÷ (n + 1) + c,  n ≠ −1" },
      { eq: "∫ eᵏˣ dx = (1/k)eᵏˣ + c,  ∫ 1/x dx = ln |x| + c", aLevelOnly: true },
      { eq: "∫ cos kx dx = (1/k) sin kx + c,  ∫ sin kx dx = −(1/k) cos kx + c", aLevelOnly: true },
    ]},
    { title: "Vectors", rows: [
      { eq: "|xi + yj + zk| = √(x² + y² + z²)" },
    ]},
    { title: "Statistics", rows: [
      { eq: "mean = Σx ÷ n" },
      { eq: "standard deviation = √(Σ(x − mean)² ÷ n) = √(Σx² ÷ n − mean²)" },
      { eq: "P(A ∪ B) = P(A) + P(B) − P(A ∩ B)" },
      { eq: "P(A ∩ B) = P(A) × P(B | A)", aLevelOnly: true },
      { eq: "standardising: z = (x − μ) ÷ σ", aLevelOnly: true },
    ]},
    { title: "Mechanics", rows: [
      { eq: "v = u + at,  s = ut + ½at²,  s = vt − ½at²" },
      { eq: "v² = u² + 2as,  s = ½(u + v)t" },
      { eq: "F = ma,  W = mg" },
      { eq: "moment = force × perpendicular distance", aLevelOnly: true },
      { eq: "friction: F ≤ μR", aLevelOnly: true },
    ]},
  ],
};

const chemistryALevel: FormulaSheet = {
  intro: "Key equations for calculations. Your data booklet gives constants such as R and Avogadro’s number, but not these relationships.",
  sections: [
    { title: "Amount of substance", rows: [
      { eq: "n = m ÷ M", words: "moles = mass (g) ÷ molar mass (g mol⁻¹)" },
      { eq: "n = c × V", words: "V in dm³ (cm³ ÷ 1000), c in mol dm⁻³" },
      { eq: "pV = nRT", words: "p in Pa, V in m³, T in K, R = 8.31 J K⁻¹ mol⁻¹" },
      { eq: "number of particles = n × 6.02 × 10²³" },
      { eq: "percentage yield = (actual ÷ theoretical) × 100" },
      { eq: "atom economy = (M of desired product ÷ total M of reactants) × 100" },
    ]},
    { title: "Energetics", rows: [
      { eq: "q = mcΔT", words: "m = mass of the solution or water heated (g), c = 4.18 J g⁻¹ K⁻¹ for water" },
      { eq: "ΔH = −q ÷ n", words: "convert J to kJ and give a sign" },
      { eq: "ΔH = Σ bonds broken − Σ bonds made", words: "mean bond enthalpies" },
      { eq: "ΔG = ΔH − TΔS", words: "feasible when ΔG ≤ 0; ΔS in J K⁻¹ mol⁻¹, so divide by 1000 for kJ", aLevelOnly: true },
    ]},
    { title: "Kinetics", rows: [
      { eq: "rate = k[A]ᵐ[B]ⁿ", words: "orders m and n come from experiments, not the equation", aLevelOnly: true },
      { eq: "k = Ae^(−Ea/RT),  ln k = −Ea/RT + ln A", words: "Arrhenius; plot ln k against 1/T, gradient = −Ea/R", aLevelOnly: true },
      { eq: "half-life is constant for a first-order reaction", aLevelOnly: true },
    ]},
    { title: "Equilibria", rows: [
      { eq: "aA + bB ⇌ cC + dD:  Kc = [C]ᶜ[D]ᵈ ÷ [A]ᵃ[B]ᵇ" },
      { eq: "partial pressure = mole fraction × total pressure", aLevelOnly: true },
      { eq: "Kp = p(C)ᶜ p(D)ᵈ ÷ p(A)ᵃ p(B)ᵇ", words: "gases only", aLevelOnly: true },
    ]},
    { title: "Acids and bases", rows: [
      { eq: "pH = −log[H⁺],  [H⁺] = 10⁻ᵖᴴ", aLevelOnly: true },
      { eq: "Kw = [H⁺][OH⁻] = 1.0 × 10⁻¹⁴ mol² dm⁻⁶ at 298 K", aLevelOnly: true },
      { eq: "Ka = [H⁺][A⁻] ÷ [HA],  pKa = −log Ka", aLevelOnly: true },
      { eq: "weak acid: [H⁺] = √(Ka × [HA])", aLevelOnly: true },
      { eq: "buffer: [H⁺] = Ka × [HA] ÷ [A⁻]", aLevelOnly: true },
    ]},
    { title: "Electrochemistry and other", rows: [
      { eq: "E°cell = E°(positive electrode) − E°(negative electrode)", aLevelOnly: true },
      { eq: "Rf = distance moved by spot ÷ distance moved by solvent front" },
    ]},
  ],
};

const scienceGcseIntro = "The equations and calculations you need for this course. Higher tier only lines are marked HT.";

/** The formula sheet for a course, or undefined if it has none yet. */
export function formulaSheetFor(level: string, subject: string): FormulaSheet | undefined {
  const gcseLike = level === "gcse" || level === "igcse" || level === "o-level";
  const given = level === "gcse" ? physicsGiven : { ...physicsGiven, title: "Physics: more equations", note: "Check which of these your exam gives you and which you must learn." };
  if (gcseLike && subject === "physics") return { intro: scienceGcseIntro, sections: [physicsRecall, given] };
  if (gcseLike && subject === "chemistry") return { intro: scienceGcseIntro, sections: [chemistryGcse] };
  if (gcseLike && subject === "biology") return { intro: scienceGcseIntro, sections: [biologyGcse] };
  if (gcseLike && /^(combined|co-ordinated)/.test(subject)) {
    return { intro: scienceGcseIntro + " Lines marked as separate science only won’t come up in combined science.", sections: [biologyGcse, chemistryGcse, physicsRecall, given] };
  }
  if (gcseLike && /^mathematics/.test(subject)) return mathsGcse;
  if ((level === "a-level" || level === "as-level") && subject === "mathematics") return trim(mathsALevel, level);
  if ((level === "a-level" || level === "as-level") && subject === "chemistry") return trim(chemistryALevel, level);
  return undefined;
}

function trim(sheet: FormulaSheet, level: string): FormulaSheet {
  if (level !== "as-level") return sheet;
  return { ...sheet, sections: sheet.sections.map(s => ({ ...s, rows: s.rows.filter(r => !r.aLevelOnly) })).filter(s => s.rows.length) };
}

const general: CommandWord[] = [
  { word: "Analyse", meaning: "Break the information or issue into parts and show how they connect or cause each other." },
  { word: "Assess", meaning: "Weigh up how important or successful something is, using evidence, and reach a judgement." },
  { word: "Calculate", meaning: "Work out a number from the information given. Show your working and give units." },
  { word: "Compare", meaning: "Give similarities and differences between two or more things. Write about both in each point." },
  { word: "Define", meaning: "Give the exact meaning of a term." },
  { word: "Describe", meaning: "Say what something is like or what happens. You don’t need to give reasons." },
  { word: "Discuss", meaning: "Explore an issue from more than one side and give a balanced answer." },
  { word: "Evaluate", meaning: "Judge from the evidence, weighing strengths and weaknesses, and finish with a supported conclusion." },
  { word: "Explain", meaning: "Give reasons why or how something happens. Link each point with words like ‘because’ or ‘so’." },
  { word: "Give / State / Name", meaning: "A short answer: a word, phrase or fact. No explanation is needed." },
  { word: "Identify", meaning: "Pick out the correct answer from information you’re given, or name it." },
  { word: "Justify", meaning: "Back up an answer or decision with evidence or reasons." },
  { word: "Outline", meaning: "Give the main points briefly, without detail." },
  { word: "Suggest", meaning: "Apply what you know to an unfamiliar situation and give a sensible answer. There may be more than one right answer." },
  { word: "Summarise", meaning: "Give the main points in a shorter form, leaving out detail and examples." },
  { word: "To what extent / How far", meaning: "Make a judgement about how true a statement is, considering evidence for and against." },
];

const science: CommandWord[] = [
  { word: "Calculate", meaning: "Work out a numerical answer. Show working, use the right number of significant figures and give the unit." },
  { word: "Compare", meaning: "Describe similarities and differences, for example ‘X is higher than Y’, rather than describing each separately." },
  { word: "Complete", meaning: "Fill in the missing parts of a table, diagram, equation or sentence." },
  { word: "Define", meaning: "Give the precise scientific meaning of a term." },
  { word: "Describe", meaning: "Recall facts, events or a process in an accurate way. For data, say what the trend is and quote values." },
  { word: "Design / Plan", meaning: "Set out how to carry out an investigation: variables, equipment, method, measurements and safety." },
  { word: "Determine", meaning: "Use the data or information given to get an answer, usually from a graph or calculation." },
  { word: "Draw / Sketch", meaning: "Draw: an accurate diagram or graph, with a ruler where needed. Sketch: show the general shape and key features." },
  { word: "Estimate", meaning: "Give an approximate value, often by rounding or reading from a graph." },
  { word: "Evaluate", meaning: "Use the information given and your own knowledge to weigh up strengths and weaknesses, then reach a conclusion." },
  { word: "Explain", meaning: "Use scientific ideas to say why or how something happens, linking cause to effect." },
  { word: "Give / Name / State", meaning: "A short answer. No reasons needed." },
  { word: "Identify", meaning: "Pick out or name a piece of information, such as a variable, a structure or a hazard." },
  { word: "Justify", meaning: "Support your answer or conclusion with evidence from the data or your scientific knowledge." },
  { word: "Label", meaning: "Add names or notes to a diagram, using lines that point exactly to the part." },
  { word: "Measure", meaning: "Find a value using a ruler, protractor or other instrument, with the unit." },
  { word: "Plot", meaning: "Mark data points accurately on a graph, then draw a line or curve of best fit if asked." },
  { word: "Predict", meaning: "Say what will happen, using a pattern in the data or your scientific knowledge." },
  { word: "Show", meaning: "Give the steps that lead to a stated answer. Every step must be clear." },
  { word: "Suggest", meaning: "Apply your knowledge to a new situation. Any sensible, scientific answer gets credit." },
  { word: "Use", meaning: "Your answer must be based on the information you’re given. You may also be allowed your own knowledge." },
  { word: "Write", meaning: "Usually a balanced symbol or word equation. Include state symbols if asked." },
];

const maths: CommandWord[] = [
  { word: "Write down / State", meaning: "The answer needs little or no working. A single value or step is enough." },
  { word: "Work out / Calculate / Find", meaning: "Do the calculation and show your method. Method marks can be given even if the final answer is wrong." },
  { word: "Show that", meaning: "You’re given the answer, so marks are for a full, clear method. Show every step and end with the given result." },
  { word: "Prove", meaning: "A formal, logical argument where each step follows from the last, with a clear conclusion." },
  { word: "Explain / Give a reason", meaning: "A sentence that uses mathematical facts, such as an angle rule or a property of a shape." },
  { word: "Solve", meaning: "Find the value or values of the unknown that make the equation or inequality true." },
  { word: "Simplify", meaning: "Collect like terms or cancel to give the simplest equivalent form." },
  { word: "Expand", meaning: "Multiply out the brackets." },
  { word: "Factorise", meaning: "Write the expression as a product, putting it into brackets. Factorise fully if asked." },
  { word: "Estimate", meaning: "Round each number, usually to 1 significant figure, then calculate." },
  { word: "Hence", meaning: "Use the result you’ve just found to answer this part." },
  { word: "Hence or otherwise", meaning: "Using the previous result is the quickest route, but any correct method gets credit." },
  { word: "Exact value", meaning: "Leave the answer as a fraction, surd or in terms of π. Don’t round." },
  { word: "Sketch", meaning: "Show the shape and key features, such as intercepts and turning points. It doesn’t need to be to scale." },
  { word: "Draw / Construct", meaning: "Draw accurately with a ruler, compasses or protractor, leaving construction arcs visible." },
  { word: "Give your answer to …", meaning: "Round as asked (decimal places or significant figures) and only at the end of the calculation." },
  { word: "Verify", meaning: "Check that a given value or statement works, for example by substituting it in." },
  { word: "Deduce", meaning: "Reach a conclusion from what you’ve been given or have already shown." },
];

const english: CommandWord[] = [
  { word: "Analyse", meaning: "Pick out the writer’s methods (language, structure, form) and explain the effect they create on the reader." },
  { word: "Compare", meaning: "Write about the similarities and differences between texts, for example in their ideas, perspectives or methods." },
  { word: "Evaluate", meaning: "Give a personal judgement on how successful the writing is, supported with evidence and analysis." },
  { word: "Explore", meaning: "Look at different ideas and interpretations in a text in depth." },
  { word: "How does the writer …", meaning: "Focus on the writer’s choices and their effects, not just on what happens." },
  { word: "Identify / List", meaning: "Pick out short pieces of information from the text. Keep it brief and accurate." },
  { word: "Summarise", meaning: "Bring together the main points from the text in your own words." },
  { word: "Synthesise", meaning: "Combine information from two texts into one answer." },
  { word: "To what extent do you agree", meaning: "Give your view on a statement, considering other views and using evidence." },
  { word: "Write / Describe / Narrate", meaning: "Creative writing. Plan, then use ambitious vocabulary, varied sentences and a clear structure." },
  { word: "Write (a letter, article, speech …)", meaning: "Transactional writing. Match your form, audience and purpose, and argue or persuade clearly." },
];

const humanities: CommandWord[] = [
  { word: "Describe", meaning: "Give an account of the main features. No explanation is needed." },
  { word: "Explain", meaning: "Give reasons or causes, and develop each one: say why it happened or why it matters." },
  { word: "Outline", meaning: "Give the main points or features briefly." },
  { word: "Suggest", meaning: "Give a possible reason or solution, using what you know about similar cases." },
  { word: "Analyse", meaning: "Break something down into parts and show how they relate, for example causes and consequences." },
  { word: "Assess", meaning: "Weigh up the importance or success of something and reach a supported judgement." },
  { word: "Compare", meaning: "Point out similarities and differences, with both sides in each point." },
  { word: "Discuss", meaning: "Present arguments for and against, then come to a reasoned conclusion." },
  { word: "Evaluate", meaning: "Weigh up evidence, strengths and weaknesses, and reach a substantiated judgement." },
  { word: "Examine", meaning: "Look closely at the evidence or issue and consider how far it holds." },
  { word: "How far / To what extent", meaning: "Make a judgement about how much you agree, considering other factors or views, and justify it." },
  { word: "How useful / How convincing", meaning: "Judge a source or interpretation using its content, its provenance and your own knowledge." },
  { word: "Justify", meaning: "Give evidence or reasons to support a choice or decision." },
  { word: "Account for", meaning: "Give reasons for something that has happened." },
];

const areas: [RegExp, CommandWordGuide][] = [
  [/(physics|chemistry|biology|science|psychology|environmental|marine|agriculture|physical-education|design|computer|electronics|food)/, { area: "Science", intro: "What each command word asks you to do in science exams.", words: science }],
  [/(math|statistics|further)/, { area: "Maths", intro: "What each command word asks you to do in maths exams, and how the marks work.", words: maths }],
  [/^(english|literature|english-literature|english-language)/, { area: "English", intro: "What each command word asks you to do in English exams.", words: english }],
  [/(history|geography|religio|economics|business|sociology|politics|government|law|classical|philosophy|accounting|travel|global|islamiyat|pakistan|bangladesh|india|commerce)/, { area: "Humanities and social sciences", intro: "What each command word asks you to do in humanities and social science exams.", words: humanities }],
];

/** The command word guide for a subject: an area guide where one fits, otherwise the general list. */
export function commandWordsFor(subject: string): CommandWordGuide {
  return areas.find(([pattern]) => pattern.test(subject))?.[1] ?? { area: "All subjects", intro: "What the most common exam command words ask you to do.", words: general };
}
