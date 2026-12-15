// Original mastery prompts mapped to exact IDs from the linked awarding-body outlines.
// Existing topic keys are untouched. Add a curated skill beneath its verified parent only.
const enrichment = {
  "gcse/biology/aqa": {
    "[\"gcse\",\"1\",\"1~4.1.1:1\",\"1~4.1.1:1~4.1.1.5:5\"]": [
      "Convert between millimetres and micrometres",
      "Calculate magnification from measured and actual size",
      "Distinguish magnification from resolution",
      "Produce a labelled drawing from a light microscope"
    ],
    "[\"gcse\",\"1\",\"1~4.1.1:1\",\"1~4.1.1:1~4.1.1.2:2\"]": [
      "Identify nucleus, cytoplasm, membrane, mitochondria and ribosomes",
      "Explain the functions of cellulose walls, chloroplasts and the permanent vacuole"
    ],
    "[\"gcse\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.2:2\"]": [
      "Predict the direction of net water movement across a partially permeable membrane",
      "Calculate percentage change of mass from raw results",
      "Estimate the concentration giving zero mass change from a graph"
    ],
    "[\"gcse\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.1:1\"]": [
      "Link concentration gradient, temperature and surface area to diffusion rate",
      "Relate surface area to volume ratio to the need for an exchange surface"
    ],
    "[\"gcse\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.3:3\"]": [
      "Explain why moving particles against a concentration gradient requires energy",
      "Distinguish how root hair cells absorb minerals from how water enters them"
    ],
    "[\"gcse\",\"6\",\"6~4.6.1:1\",\"6~4.6.1:1~4.6.1.6:6\"]": [
      "Distinguish an allele, a genotype and a phenotype",
      "Construct a genetic cross using a Punnett square",
      "State an offspring probability as a ratio, fraction or percentage"
    ],
    "[\"gcse\",\"4\",\"4~4.4.1:1\",\"4~4.4.1:1~4.4.1.2:2\"]": [
      "Identify the limiting factor from a graph",
      "Explain when increasing light intensity stops increasing rate",
      "Compare an investigation’s independent, dependent and control variables"
    ],
    "[\"gcse\",\"2\",\"2~4.2.2:2\",\"2~4.2.2:2~4.2.2.3:3\"]": [
      "Relate the structure of red blood cells to oxygen transport",
      "Distinguish the roles of plasma, platelets and white blood cells"
    ],
    "[\"gcse\",\"2\",\"2~4.2.2:2\",\"2~4.2.2:2~4.2.2.2:2\"]": [
      "Trace the route of blood through the double circulation",
      "Relate the structure of arteries, veins and capillaries to their functions"
    ]
  },
  "gcse/combined-science/aqa": {
    "[\"aqa-8464\",\"1\",\"1~4.1.1:1\",\"1~4.1.1:1~4.1.1.5:5\"]": [
      "Convert between millimetres and micrometres",
      "Calculate magnification from measured and actual size",
      "Distinguish magnification from resolution",
      "Produce a labelled drawing from a light microscope"
    ],
    "[\"aqa-8464\",\"1\",\"1~4.1.1:1\",\"1~4.1.1:1~4.1.1.2:2\"]": [
      "Identify nucleus, cytoplasm, membrane, mitochondria and ribosomes",
      "Explain the functions of cellulose walls, chloroplasts and the permanent vacuole"
    ],
    "[\"aqa-8464\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.2:2\"]": [
      "Predict the direction of net water movement across a partially permeable membrane",
      "Calculate percentage change of mass from raw results",
      "Estimate the concentration giving zero mass change from a graph"
    ],
    "[\"aqa-8464\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.1:1\"]": [
      "Link concentration gradient, temperature and surface area to diffusion rate",
      "Relate surface area to volume ratio to the need for an exchange surface"
    ],
    "[\"aqa-8464\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.3:3\"]": [
      "Explain why moving particles against a concentration gradient requires energy",
      "Distinguish how root hair cells absorb minerals from how water enters them"
    ],
    "[\"aqa-8464\",\"6\",\"6~4.6.1:1\",\"6~4.6.1:1~4.6.1.4:4\"]": [
      "Distinguish an allele, a genotype and a phenotype",
      "Construct a genetic cross using a Punnett square",
      "State an offspring probability as a ratio, fraction or percentage"
    ],
    "[\"aqa-8464\",\"4\",\"4~4.4.1:1\",\"4~4.4.1:1~4.4.1.2:2\"]": [
      "Identify the limiting factor from a graph",
      "Explain when increasing light intensity stops increasing rate",
      "Compare an investigation’s independent, dependent and control variables"
    ],
    "[\"aqa-8464\",\"2\",\"2~4.2.2:2\",\"2~4.2.2:2~4.2.2.3:3\"]": [
      "Relate the structure of red blood cells to oxygen transport",
      "Distinguish the roles of plasma, platelets and white blood cells"
    ],
    "[\"aqa-8464\",\"2\",\"2~4.2.2:2\",\"2~4.2.2:2~4.2.2.2:2\"]": [
      "Trace the route of blood through the double circulation",
      "Relate the structure of arteries, veins and capillaries to their functions"
    ],
    "[\"aqa-8464\",\"9\",\"9~5.2.1:1\",\"9~5.2.1:1~5.2.1.4:4\"]": [
      "Draw dot-and-cross diagrams for simple covalent molecules",
      "Explain sharing of electron pairs; distinguish a bond from an intermolecular force"
    ],
    "[\"aqa-8464\",\"8\",\"8~5.1.2:1\",\"8~5.1.2:1~5.1.2.6:5\"]": [
      "Use electron arrangement to explain the reactivity trend",
      "Predict halogen displacement from a halide solution"
    ],
    "[\"aqa-8464\",\"13\",\"13~5.6.1:1\",\"13~5.6.1:1~5.6.1.1:1\"]": [
      "Calculate a mean rate from change in mass or volume and time",
      "Use a tangent to estimate an instantaneous rate where required",
      "Compare rates and total product on different reaction curves"
    ],
    "[\"aqa-8464\",\"11\",\"11~5.4.3:3\",\"11~5.4.3:3~5.4.3.4:4\"]": [
      "Identify ions other than those originally dissolved",
      "Predict the gases or metals formed at each electrode",
      "Explain which competing ion is discharged using the prescribed rules"
    ],
    "[\"aqa-8464\",\"13\",\"13~5.6.2:2\",\"13~5.6.2:2~5.6.2.3:3\"]": [
      "Recognise the need for a closed system",
      "Explain why the forward and reverse rates are equal at equilibrium"
    ],
    "[\"aqa-8464\",\"19\",\"19~6.2.2:2\"]": [
      "Apply current and potential difference rules for both circuit types",
      "Calculate total resistance for components in series",
      "Explain how adding a parallel branch changes total resistance"
    ],
    "[\"aqa-8464\",\"22\",\"22~6.5.3:3\"]": [
      "Use force–extension data to identify the limit of proportionality",
      "Calculate spring constant from the linear part of a force–extension graph"
    ],
    "[\"aqa-8464\",\"22\",\"22~6.5.5:5\",\"22~6.5.5:5~6.5.5.2:2\"]": [
      "Select a positive direction and give momenta signed values",
      "Use conservation of momentum to calculate an unknown mass or velocity (higher tier)"
    ],
    "[\"aqa-8464\",\"21\",\"21~6.4.2:2\",\"21~6.4.2:2~6.4.2.3:3\"]": [
      "Read a half-life from a decay graph",
      "Calculate a remaining fraction after several half-lives",
      "Explain why individual decays are unpredictable but a sample shows a trend"
    ],
    "[\"aqa-8464\",\"22\",\"22~6.5.2:2\"]": [
      "Calculate work done using force in the direction of motion and distance",
      "Explain why work against friction transfers energy to thermal stores"
    ]
  },
  "gcse/chemistry/aqa": {
    "[\"aqa-8462\",\"2\",\"2~4.2.1:1\",\"2~4.2.1:1~4.2.1.4:4\"]": [
      "Draw dot-and-cross diagrams for simple covalent molecules",
      "Explain sharing of electron pairs; distinguish a bond from an intermolecular force"
    ],
    "[\"aqa-8462\",\"1\",\"1~4.1.2:1\",\"1~4.1.2:1~4.1.2.6:5\"]": [
      "Use electron arrangement to explain the reactivity trend",
      "Predict halogen displacement from a halide solution"
    ],
    "[\"aqa-8462\",\"6\",\"6~4.6.1:1\",\"6~4.6.1:1~4.6.1.1:1\"]": [
      "Calculate a mean rate from change in mass or volume and time",
      "Use a tangent to estimate an instantaneous rate where required",
      "Compare rates and total product on different reaction curves"
    ],
    "[\"aqa-8462\",\"4\",\"4~4.4.3:3\",\"4~4.4.3:3~4.4.3.4:4\"]": [
      "Identify ions other than those originally dissolved",
      "Predict the gases or metals formed at each electrode",
      "Explain which competing ion is discharged using the prescribed rules"
    ],
    "[\"aqa-8462\",\"6\",\"6~4.6.2:2\",\"6~4.6.2:2~4.6.2.3:3\"]": [
      "Recognise the need for a closed system",
      "Explain why the forward and reverse rates are equal at equilibrium"
    ],
    "[\"aqa-8462\",\"3\",\"3~4.3.3:2\",\"3~4.3.3:2~4.3.3.1:1\"]": [
      "Calculate theoretical yield from a balanced equation",
      "Calculate percentage yield and explain why the actual yield can be lower"
    ],
    "[\"aqa-8462\",\"4\",\"4~4.4.2:2\",\"4~4.4.2:2~4.4.2.5:5\"]": [
      "Identify the end point in an acid–alkali titration",
      "Calculate a mean titre from concordant readings",
      "Use volume, concentration and mole ratio to determine unknown concentration where required"
    ]
  },
  "gcse/physics/aqa": {
    "[\"aqa-8463\",\"2\",\"2~4.2.2:2\"]": [
      "Apply current and potential difference rules for both circuit types",
      "Calculate total resistance for components in series",
      "Explain how adding a parallel branch changes total resistance"
    ],
    "[\"aqa-8463\",\"5\",\"5~4.5.3:3\"]": [
      "Use force–extension data to identify the limit of proportionality",
      "Calculate spring constant from the linear part of a force–extension graph"
    ],
    "[\"aqa-8463\",\"5\",\"5~4.5.7:7\",\"5~4.5.7:7~4.5.7.2:2\"]": [
      "Select a positive direction and give momenta signed values",
      "Use conservation of momentum to calculate an unknown mass or velocity (higher tier)"
    ],
    "[\"aqa-8463\",\"4\",\"4~4.4.2:2\",\"4~4.4.2:2~4.4.2.3:3\"]": [
      "Read a half-life from a decay graph",
      "Calculate a remaining fraction after several half-lives",
      "Explain why individual decays are unpredictable but a sample shows a trend"
    ],
    "[\"aqa-8463\",\"5\",\"5~4.5.2:2\"]": [
      "Calculate work done using force in the direction of motion and distance",
      "Explain why work against friction transfers energy to thermal stores"
    ],
    "[\"aqa-8463\",\"5\",\"5~4.5.7:7\",\"5~4.5.7:7~4.5.7.3:3\"]": [
      "Calculate force from momentum change and time (higher tier)",
      "Explain how increasing impact time reduces average force (higher tier)"
    ]
  },
  "gcse/mathematics/edexcel": {
    "[\"F\",\"1\",\"1:1\",\"1:1~exact-calculations-with-fractions-and-surds:5\"]": [
      "Add unlike fractions using a common denominator",
      "Multiply and divide mixed numbers",
      "Simplify surds and rationalise a denominator where required"
    ],
    "[\"F\",\"1\",\"1:2\",\"1:2~fractions-and-percentages-as-operators:3\"]": [
      "Find a percentage of a quantity with a multiplier",
      "Recover the original amount after a percentage change",
      "Compare repeated percentage changes using multipliers"
    ],
    "[\"F\",\"2\",\"2:3\",\"2:3~linear-and-quadratic-equations:1\"]": [
      "Rearrange a linear equation with unknowns on both sides",
      "Solve a quadratic by factorising",
      "Choose a quadratic method appropriate to the expression and tier"
    ],
    "[\"F\",\"2\",\"2:2\",\"2:2~quadratic-and-other-graphs:2\"]": [
      "Find the roots using the graph’s axis crossings",
      "Identify the turning point and line of symmetry of a quadratic"
    ],
    "[\"F\",\"6\",\"6~collecting-and-displaying-data:1\",\"6~collecting-and-displaying-data:1~sampling:1\"]": [
      "Explain why a sample might be biased",
      "Choose a sampling approach and interpret limits of the conclusion"
    ]
  },
  "igcse/chemistry/edexcel": {
    "[\"linear\",\"1\",\"1~1a:1\"]": [
      "Explain changes of state using particle motion and spacing",
      "Interpret changes of state on a heating or cooling curve"
    ],
    "[\"linear\",\"1\",\"1~1a:10\"]": [
      "Explain changes of state using particle motion and spacing",
      "Interpret changes of state on a heating or cooling curve"
    ],
    "[\"modular\",\"1\",\"1~1a:1\"]": [
      "Explain changes of state using particle motion and spacing",
      "Interpret changes of state on a heating or cooling curve"
    ],
    "[\"modular\",\"1\",\"1~1a:6\"]": [
      "Explain changes of state using particle motion and spacing",
      "Interpret changes of state on a heating or cooling curve"
    ],
    "[\"linear\",\"1\",\"1~1c:3\"]": [
      "Use atomic and mass numbers to count protons and neutrons",
      "Distinguish atoms, ions and isotopes",
      "Use isotope abundance to calculate relative atomic mass where required"
    ],
    "[\"modular\",\"1\",\"1~1c:3\"]": [
      "Use atomic and mass numbers to count protons and neutrons",
      "Distinguish atoms, ions and isotopes",
      "Use isotope abundance to calculate relative atomic mass where required"
    ],
    "[\"linear\",\"2\",\"2~2f:6\"]": [
      "Choose apparatus to deliver a measured aliquot and titrant",
      "Recognise an endpoint and use concordant titres",
      "Use the balanced equation to relate amounts of acid and alkali"
    ],
    "[\"modular\",\"2\",\"2~2c:3\"]": [
      "Choose apparatus to deliver a measured aliquot and titrant",
      "Recognise an endpoint and use concordant titres",
      "Use the balanced equation to relate amounts of acid and alkali"
    ],
    "[\"linear\",\"3\",\"3~3b:2\"]": [
      "Predict how concentration, temperature and surface area affect rate",
      "Interpret mass-loss or gas-volume measurements against time",
      "Explain the catalyst’s effect in terms of activation energy"
    ],
    "[\"modular\",\"7\",\"7~7b:1\"]": [
      "Predict how concentration, temperature and surface area affect rate",
      "Interpret mass-loss or gas-volume measurements against time",
      "Explain the catalyst’s effect in terms of activation energy"
    ],
    "[\"modular\",\"7\",\"7~7b:3\"]": [
      "Predict how concentration, temperature and surface area affect rate",
      "Interpret mass-loss or gas-volume measurements against time",
      "Explain the catalyst’s effect in terms of activation energy"
    ],
    "[\"linear\",\"3\",\"3~3c:3\"]": [
      "Recognise a reversible reaction and explain dynamic equilibrium",
      "Use a change in conditions to predict which side is favoured where required"
    ],
    "[\"modular\",\"7\",\"7~7c:2\"]": [
      "Recognise a reversible reaction and explain dynamic equilibrium",
      "Use a change in conditions to predict which side is favoured where required"
    ]
  },
  "igcse/biology/edexcel": {
    "[\"linear\",\"1\",\"1:1\"]": [
      "Identify the characteristics of living organisms in observations",
      "Distinguish respiration from breathing and excretion from egestion"
    ],
    "[\"modular\",\"1\",\"1~1a:1\"]": [
      "Identify the characteristics of living organisms in observations",
      "Distinguish respiration from breathing and excretion from egestion"
    ],
    "[\"modular\",\"1\",\"1~1a:3\"]": [
      "Identify the characteristics of living organisms in observations",
      "Distinguish respiration from breathing and excretion from egestion"
    ],
    "[\"linear\",\"2\",\"2:7\"]": [
      "Relate alveolar structure and blood supply to efficient exchange",
      "Compare inhalation and exhalation using pressure changes",
      "Explain factors that maintain diffusion gradients"
    ],
    "[\"modular\",\"2\",\"2~2g:7\"]": [
      "Relate alveolar structure and blood supply to efficient exchange",
      "Compare inhalation and exhalation using pressure changes",
      "Explain factors that maintain diffusion gradients"
    ],
    "[\"linear\",\"3\",\"3:2\"]": [
      "Distinguish genotype, phenotype, homozygous and heterozygous",
      "Use a monohybrid cross to predict offspring ratios",
      "Explain how sex chromosomes determine sex"
    ],
    "[\"modular\",\"4\",\"4~4b:2\"]": [
      "Distinguish genotype, phenotype, homozygous and heterozygous",
      "Use a monohybrid cross to predict offspring ratios",
      "Explain how sex chromosomes determine sex"
    ],
    "[\"linear\",\"4\",\"4:3\"]": [
      "Trace carbon through photosynthesis, feeding, respiration and decomposition",
      "Trace nitrogen through fixation, nitrification, uptake and denitrification where required"
    ],
    "[\"modular\",\"5\",\"5~5c:3\"]": [
      "Trace carbon through photosynthesis, feeding, respiration and decomposition",
      "Trace nitrogen through fixation, nitrification, uptake and denitrification where required"
    ]
  },
  "a-level/biology/ocr-a": {
    "[\"h420\",\"2\",\"2.1.4\",\"2.1.4:5\"]": [
      "Select an observable change that represents enzyme activity",
      "Calculate an initial rate from the tangent to a progress curve",
      "Explain why measuring early reduces the effect of substrate depletion"
    ],
    "[\"h420\",\"2\",\"2.1.5\",\"2.1.5:5\"]": [
      "Predict net water movement using a water-potential gradient",
      "Estimate equal water potential from percentage mass-change data"
    ],
    "[\"h420\",\"2\",\"2.1.4\",\"2.1.4:4\"]": [
      "Compare competitive and non-competitive inhibition",
      "Explain how a cofactor or coenzyme can be necessary for enzyme function"
    ],
    "[\"h420\",\"4\",\"4.2.1\",\"4.2.1:2\"]": [
      "Choose random quadrats or a transect for a sampling question",
      "Calculate Simpson’s Index of Diversity using the given formula",
      "Distinguish species richness from species evenness"
    ],
    "[\"h420\",\"6\",\"6.1.2\",\"6.1.2:2\"]": [
      "Use allele notation on the X chromosome to represent a sex-linked cross",
      "Calculate the probability of a specified offspring phenotype and sex"
    ]
  },
  "a-level/chemistry/edexcel": {
    "[\"9ch0\",\"5\",\"5\",\"5:5.5\"]": [
      "Convert titre volumes from cm³ to dm³",
      "Use n = cV and a balanced equation in a multistep titration calculation",
      "Account for dilution or taking an aliquot"
    ],
    "[\"9ch0\",\"10\",\"10\",\"10:10.2\"]": [
      "Construct the expression with stoichiometric powers",
      "Calculate Kc and infer units from the expression",
      "Use equilibrium concentrations rather than initial values"
    ],
    "[\"9ch0\",\"12\",\"12\",\"12:12.4\"]": [
      "Identify equivalence, buffer and steep-change regions",
      "Choose an indicator whose transition range matches the vertical region",
      "Compare the curves for strong and weak acid–base combinations"
    ],
    "[\"9ch0\",\"14\",\"14\",\"14:14.1\"]": [
      "Choose oxidation and reduction half-equations from standard potentials",
      "Calculate a standard cell emf",
      "Explain limitations when conditions are not standard"
    ],
    "[\"9ch0\",\"7\",\"7~7B:2\",\"7~7B:2:7B.1\"]": [
      "Use absorption data to identify functional groups",
      "Distinguish positive evidence from a missing expected absorption"
    ]
  },
  "a-level/mathematics/ocr-b": {
    "[\"h640\",\"1\",\"1:2\",\"1:2:P2.2\"]": [
      "Relate the sign of the discriminant to real roots",
      "Find a parameter range for a stated number of intersections"
    ],
    "[\"h640\",\"1\",\"1:9\",\"1:9:P9.1\"]": [
      "Set up the difference quotient and simplify before taking the limit",
      "Distinguish the derivative at a point from the derivative function"
    ],
    "[\"h640\",\"1\",\"1:9\",\"1:9:P9.2\"]": [
      "Identify the outer and inner functions before applying the chain rule",
      "Combine the product or quotient rule with a composite derivative"
    ],
    "[\"h640\",\"1\",\"1:9\",\"1:9:P9.6\"]": [
      "Choose a substitution and transform the limits in a definite integral",
      "Select the differentiated factor for integration by parts and check by differentiation"
    ],
    "[\"h640\",\"2\",\"2:5\",\"2:5:M5.1\"]": [
      "Draw a labelled force diagram",
      "Resolve perpendicular components and use zero resultant for equilibrium"
    ]
  },
  "a-level/further-mathematics/ocr-b": {
    "[\"h645\",\"Y420\",\"Y420:3\",\"Y420:3~C3.4:4\"]": [
      "Calculate a determinant and identify a singular matrix",
      "Use the inverse to solve simultaneous equations and check by substitution"
    ],
    "[\"h645\",\"Y420\",\"Y420:1\",\"Y420:1~C1.2:2\"]": [
      "State and verify the base case",
      "Use a clear induction hypothesis to establish the next case",
      "Conclude the statement for the specified integer domain"
    ],
    "[\"h645\",\"Y421\",\"Y421:4\",\"Y421:4~M4.1:1\"]": [
      "Use signed momenta and impulse in a one-dimensional collision",
      "Relate impulse to change of momentum and check directions"
    ],
    "[\"h645\",\"Y431\",\"Y431:4\",\"Y431:4~M4.1:1\"]": [
      "Use signed momenta and impulse in a one-dimensional collision",
      "Relate impulse to change of momentum and check directions"
    ],
    "[\"h645\",\"Y421\",\"Y421:7\",\"Y421:7~M5.3:3\"]": [
      "Choose an element and express its mass with the appropriate density",
      "Take moments using consistent coordinate origins",
      "Check whether symmetry fixes a coordinate before integrating"
    ],
    "[\"h645\",\"Y421\",\"Y421:2\",\"Y421:2~M2.2:2\"]": [
      "Distinguish actual friction from its limiting value",
      "Resolve forces and apply the limiting-friction condition only where justified"
    ],
    "[\"h645\",\"Y431\",\"Y431:2\",\"Y431:2~M2.2:2\"]": [
      "Distinguish actual friction from its limiting value",
      "Resolve forces and apply the limiting-friction condition only where justified"
    ]
  },
  "gcse/english-language/aqa": {
    "[\"aqa-8700\",\"specification-topics\",\"1.1\"]": [
      "Select explicit details and infer implied information",
      "Explain how a particular language choice shapes a reader’s impression",
      "Explain how the focus of an extract changes across its structure",
      "Evaluate a statement about the extract with precise textual references"
    ],
    "[\"aqa-8700\",\"specification-topics\",\"2.2\"]": [
      "Match form, tone and register to purpose and audience",
      "Organise ideas into a sustained viewpoint",
      "Check punctuation, spelling and sentence control independently of content"
    ]
  },
  "gcse/english-literature/aqa": {
    "[\"aqa-8702\",\"specification-topics\",\"1A\"]": [
      "Build an argument from the extract and elsewhere in the play",
      "Analyse the effects of language, form and structure",
      "Connect relevant context to the interpretation rather than listing facts"
    ],
    "[\"aqa-8702\",\"specification-topics\",\"2C\"]": [
      "Explain how one unseen poem presents its subject or theme",
      "Compare how poetic methods create effects across two unseen poems"
    ]
  },
  "gcse/geography/aqa": {
    "[\"aqa-8035\",\"3.1.1\",\"3.1.1\"]": [
      "Relate contrasting plate boundaries to the hazards they produce",
      "Compare the primary and secondary effects in two earthquake case studies",
      "Distinguish monitoring, prediction, protection and planning",
      "Explain the stages of tropical storm formation"
    ],
    "[\"aqa-8035\",\"3.1.3\",\"3.1.3\"]": [
      "Explain how erosion, transport and deposition shape your chosen landscape",
      "Use a named UK example to assess the trade-offs of a management strategy"
    ],
    "[\"aqa-8035\",\"3.2.2\",\"3.2.2\"]": [
      "Compare development indicators and explain their limitations",
      "Explain how a named low-income or newly emerging economy is changing"
    ],
    "[\"aqa-8035\",\"3.3.2\",\"3.3.2\"]": [
      "Justify a sampling approach for a fieldwork enquiry",
      "Select an appropriate graph or map for field data",
      "Evaluate evidence, limitations and improvements before drawing a conclusion"
    ],
    "[\"aqa-8035\",\"3.4\",\"3.4~3.4.1:1\"]": [
      "Use four- and six-figure grid references accurately",
      "Estimate distance and relief from map scale and contours"
    ]
  },
  "gcse/history/aqa": {
    "[\"aqa-8145\",\"option-1\",\"option-1:2\"]": [
      "Explain why the Weimar Republic faced difficulties after the First World War",
      "Compare short- and long-term reasons for the Nazi rise to power",
      "Explain how Nazi rule affected contrasting groups in German society"
    ],
    "[\"aqa-8145\",\"option-2\",\"option-2:2\"]": [
      "Compare the peacemakers’ aims with the terms agreed at Versailles",
      "Assess the League’s responses to Manchuria and Abyssinia",
      "Explain how an event such as the Munich Agreement contributed to escalating tension"
    ],
    "[\"aqa-8145\",\"option-3\",\"option-3:1\"]": [
      "Compare change and continuity in approaches to disease across named periods",
      "Explain how government, science or communication supported a specific change in public health"
    ],
    "[\"aqa-8145\",\"option-4\",\"option-4:1\"]": [
      "Explain the roles of castles and land redistribution in establishing control",
      "Connect the historic environment studied to the political or social conditions of Norman England"
    ]
  },
  "gcse/statistics/edexcel": {
    "[\"f\",\"specification-topics\",\"1\"]": [
      "Distinguish a population from a sampling frame and sample",
      "Choose a representative sampling method and identify possible bias",
      "Improve a leading, ambiguous or overlapping questionnaire item"
    ],
    "[\"h\",\"specification-topics\",\"1\"]": [
      "Distinguish a population from a sampling frame and sample",
      "Choose a representative sampling method and identify possible bias",
      "Improve a leading, ambiguous or overlapping questionnaire item"
    ],
    "[\"f\",\"specification-topics\",\"2\"]": [
      "Choose a graph appropriate to the type of variable",
      "Compare centre and spread using suitable summary statistics",
      "Distinguish association from a causal conclusion"
    ],
    "[\"h\",\"specification-topics\",\"2\"]": [
      "Choose a graph appropriate to the type of variable",
      "Compare centre and spread using suitable summary statistics",
      "Distinguish association from a causal conclusion"
    ]
  },
  "gcse/computer-science/aqa": {
    "[\"aqa-8525\",\"3.1\",\"3.1~3.1.1:1\"]": [
      "Write a short algorithm using sequence, selection and iteration",
      "Trace each variable through an algorithm with a given input",
      "Test an algorithm against typical and boundary data"
    ],
    "[\"aqa-8525\",\"3.1\",\"3.1~3.1.3:3\"]": [
      "Trace a linear search using a fixed example",
      "Explain why a binary search requires ordered data",
      "Compare the number of comparisons for a given target"
    ],
    "[\"aqa-8525\",\"3.2\",\"3.2~3.2.1:1\"]": [
      "Choose suitable types for counts, decisions and text",
      "Distinguish integer division or conversion from decimal arithmetic"
    ],
    "[\"aqa-8525\",\"3.3\",\"3.3~3.3.2:2\"]": [
      "Convert a binary value to decimal using place value",
      "Convert between binary and hexadecimal by grouping bits"
    ]
  },
  "gcse/computer-science/ocr": {
    "[\"gcse\",\"7\",\"7~2.1.2:2\"]": [
      "Write a short algorithm using sequence, selection and iteration",
      "Trace each variable through an algorithm with a given input",
      "Test an algorithm against typical and boundary data"
    ],
    "[\"gcse\",\"7\",\"7~2.1.3:3\"]": [
      "Trace a linear search using a fixed example",
      "Explain why a binary search requires ordered data",
      "Compare the number of comparisons for a given target"
    ],
    "[\"gcse\",\"8\",\"8~2.2.2:1\"]": [
      "Choose suitable types for counts, decisions and text",
      "Distinguish integer division or conversion from decimal arithmetic"
    ],
    "[\"gcse\",\"2\",\"2~1.2.1:1\"]": [
      "Explain why RAM is volatile and ROM is not",
      "Describe why cache can reduce the time a processor waits for data"
    ]
  },
  "gcse/biology/ocr-a": {
    "[\"foundation\",\"specification-topics\",\"B1\"]": [
      "Explain enzyme activity in terms of an active site and specificity",
      "Distinguish the roles of photosynthesis and respiration",
      "Calculate magnification from an image and an actual size"
    ],
    "[\"foundation\",\"specification-topics\",\"B2\"]": [
      "Use surface area to volume ratio to explain the need for exchange surfaces",
      "Explain how an exchange surface maintains a steep diffusion gradient"
    ],
    "[\"foundation\",\"specification-topics\",\"B5\"]": [
      "Use a genetic cross to predict phenotypes",
      "Distinguish genetic variation from environmental variation",
      "Explain natural selection as differential survival and reproduction"
    ]
  },
  "gcse/chemistry/edexcel": {
    "[\"f\",\"1\",\"1:2\"]": [
      "Use a dot-and-cross diagram to explain electron transfer or sharing",
      "Use structure and bonding to explain differences in electrical conductivity"
    ],
    "[\"h\",\"1\",\"1:2\"]": [
      "Use a dot-and-cross diagram to explain electron transfer or sharing",
      "Use structure and bonding to explain differences in electrical conductivity"
    ],
    "[\"f\",\"2\",\"2:2\"]": [
      "Choose filtration, crystallisation, distillation or chromatography for a specified mixture",
      "Use a chromatogram to calculate an Rf value and compare samples"
    ],
    "[\"h\",\"2\",\"2:2\"]": [
      "Choose filtration, crystallisation, distillation or chromatography for a specified mixture",
      "Use a chromatogram to calculate an Rf value and compare samples"
    ],
    "[\"f\",\"7\",\"7:1\"]": [
      "Explain the effect of a change in conditions using collision theory",
      "Compare rates and final amounts from reaction graphs"
    ],
    "[\"h\",\"7\",\"7:1\"]": [
      "Explain the effect of a change in conditions using collision theory",
      "Compare rates and final amounts from reaction graphs"
    ]
  },
  "gcse/physics/edexcel": {
    "[\"f\",\"2\",\"2:1\"]": [
      "Find speed from the gradient of a distance–time graph",
      "Find acceleration and distance from a velocity–time graph",
      "Convert between common units before substituting into an equation"
    ],
    "[\"h\",\"2\",\"2:1\"]": [
      "Find speed from the gradient of a distance–time graph",
      "Find acceleration and distance from a velocity–time graph",
      "Convert between common units before substituting into an equation"
    ],
    "[\"f\",\"3\",\"3:1\"]": [
      "Identify the start and end stores in a given transfer",
      "Use conservation of energy to account for dissipated energy"
    ],
    "[\"h\",\"3\",\"3:1\"]": [
      "Identify the start and end stores in a given transfer",
      "Use conservation of energy to account for dissipated energy"
    ],
    "[\"f\",\"10\",\"10:1\"]": [
      "Apply current and potential difference rules to series and parallel circuits",
      "Select the correct position for an ammeter and voltmeter"
    ],
    "[\"h\",\"10\",\"10:1\"]": [
      "Apply current and potential difference rules to series and parallel circuits",
      "Select the correct position for an ammeter and voltmeter"
    ],
    "[\"f\",\"6\",\"6:2\"]": [
      "Extract half-life from count-rate or activity data",
      "Explain why decay of individual nuclei cannot be predicted"
    ],
    "[\"h\",\"6\",\"6:2\"]": [
      "Extract half-life from count-rate or activity data",
      "Explain why decay of individual nuclei cannot be predicted"
    ]
  },
  "igcse/biology/cambridge": {
    "[\"0970-extended\",\"1\",\"1\"]": [
      "Identify each characteristic of life from an unfamiliar example",
      "Use a dichotomous key to identify an organism from observable features"
    ],
    "[\"0970-core\",\"1\",\"1\"]": [
      "Identify each characteristic of life from an unfamiliar example",
      "Use a dichotomous key to identify an organism from observable features"
    ],
    "[\"0610-extended\",\"1\",\"1\"]": [
      "Identify each characteristic of life from an unfamiliar example",
      "Use a dichotomous key to identify an organism from observable features"
    ],
    "[\"0610-core\",\"1\",\"1\"]": [
      "Identify each characteristic of life from an unfamiliar example",
      "Use a dichotomous key to identify an organism from observable features"
    ],
    "[\"0970-extended\",\"19\",\"19~19.1:1\"]": [
      "Identify trophic levels in a food chain or food web",
      "Explain why less energy is available at higher trophic levels"
    ],
    "[\"0970-core\",\"19\",\"19~19.1:1\"]": [
      "Identify trophic levels in a food chain or food web",
      "Explain why less energy is available at higher trophic levels"
    ],
    "[\"0610-extended\",\"19\",\"19~19.1:1\"]": [
      "Identify trophic levels in a food chain or food web",
      "Explain why less energy is available at higher trophic levels"
    ],
    "[\"0610-core\",\"19\",\"19~19.1:1\"]": [
      "Identify trophic levels in a food chain or food web",
      "Explain why less energy is available at higher trophic levels"
    ],
    "[\"0970-extended\",\"20\",\"20\"]": [
      "Explain how habitat destruction affects biodiversity",
      "Evaluate a conservation measure against a named threat"
    ],
    "[\"0970-core\",\"20\",\"20\"]": [
      "Explain how habitat destruction affects biodiversity",
      "Evaluate a conservation measure against a named threat"
    ],
    "[\"0610-extended\",\"20\",\"20\"]": [
      "Explain how habitat destruction affects biodiversity",
      "Evaluate a conservation measure against a named threat"
    ],
    "[\"0610-core\",\"20\",\"20\"]": [
      "Explain how habitat destruction affects biodiversity",
      "Evaluate a conservation measure against a named threat"
    ]
  },
  "igcse/chemistry/cambridge": {
    "[\"0971-extended\",\"1\",\"1\"]": [
      "Explain differences between solid, liquid and gas using particle arrangement and movement",
      "Relate heating and cooling to changes of state"
    ],
    "[\"0971-core\",\"1\",\"1\"]": [
      "Explain differences between solid, liquid and gas using particle arrangement and movement",
      "Relate heating and cooling to changes of state"
    ],
    "[\"0620-extended\",\"1\",\"1\"]": [
      "Explain differences between solid, liquid and gas using particle arrangement and movement",
      "Relate heating and cooling to changes of state"
    ],
    "[\"0620-core\",\"1\",\"1\"]": [
      "Explain differences between solid, liquid and gas using particle arrangement and movement",
      "Relate heating and cooling to changes of state"
    ],
    "[\"0971-extended\",\"2\",\"2\"]": [
      "Use proton and nucleon numbers to deduce particles in an atom",
      "Distinguish a pure element, compound and mixture from a particle diagram"
    ],
    "[\"0971-core\",\"2\",\"2\"]": [
      "Use proton and nucleon numbers to deduce particles in an atom",
      "Distinguish a pure element, compound and mixture from a particle diagram"
    ],
    "[\"0620-extended\",\"2\",\"2\"]": [
      "Use proton and nucleon numbers to deduce particles in an atom",
      "Distinguish a pure element, compound and mixture from a particle diagram"
    ],
    "[\"0620-core\",\"2\",\"2\"]": [
      "Use proton and nucleon numbers to deduce particles in an atom",
      "Distinguish a pure element, compound and mixture from a particle diagram"
    ]
  },
  "igcse/physics/cambridge": {
    "[\"0972-extended\",\"specification-topics\",\"1\"]": [
      "Calculate speed using distance and time",
      "Use a speed–time graph to distinguish constant speed, acceleration and deceleration",
      "Calculate pressure from perpendicular force and area"
    ],
    "[\"0972-core\",\"specification-topics\",\"1\"]": [
      "Calculate speed using distance and time",
      "Use a speed–time graph to distinguish constant speed, acceleration and deceleration",
      "Calculate pressure from perpendicular force and area"
    ],
    "[\"0625-extended\",\"specification-topics\",\"1\"]": [
      "Calculate speed using distance and time",
      "Use a speed–time graph to distinguish constant speed, acceleration and deceleration",
      "Calculate pressure from perpendicular force and area"
    ],
    "[\"0625-core\",\"specification-topics\",\"1\"]": [
      "Calculate speed using distance and time",
      "Use a speed–time graph to distinguish constant speed, acceleration and deceleration",
      "Calculate pressure from perpendicular force and area"
    ],
    "[\"0972-extended\",\"specification-topics\",\"4\"]": [
      "Use current, potential difference and resistance for a simple circuit",
      "Use magnetic field lines to represent the field around a bar magnet"
    ],
    "[\"0972-core\",\"specification-topics\",\"4\"]": [
      "Use current, potential difference and resistance for a simple circuit",
      "Use magnetic field lines to represent the field around a bar magnet"
    ],
    "[\"0625-extended\",\"specification-topics\",\"4\"]": [
      "Use current, potential difference and resistance for a simple circuit",
      "Use magnetic field lines to represent the field around a bar magnet"
    ],
    "[\"0625-core\",\"specification-topics\",\"4\"]": [
      "Use current, potential difference and resistance for a simple circuit",
      "Use magnetic field lines to represent the field around a bar magnet"
    ]
  },
  "igcse/mathematics/cambridge": {
    "[\"0980-extended\",\"specification-topics\",\"1\"]": [
      "Calculate with signed fractions and decimals",
      "Compare prices using percentage change or unit cost",
      "Choose and justify the accuracy of a rounded result"
    ],
    "[\"0980-core\",\"specification-topics\",\"1\"]": [
      "Calculate with signed fractions and decimals",
      "Compare prices using percentage change or unit cost",
      "Choose and justify the accuracy of a rounded result"
    ],
    "[\"0580-extended\",\"specification-topics\",\"1\"]": [
      "Calculate with signed fractions and decimals",
      "Compare prices using percentage change or unit cost",
      "Choose and justify the accuracy of a rounded result"
    ],
    "[\"0580-core\",\"specification-topics\",\"1\"]": [
      "Calculate with signed fractions and decimals",
      "Compare prices using percentage change or unit cost",
      "Choose and justify the accuracy of a rounded result"
    ]
  },
  "a-level/mathematics/aqa": {
    "[\"aqa-7357\",\"specification-topics\",\"G\"]": [
      "Use the chain rule when a variable is defined implicitly",
      "Calculate dy/dx from two derivatives with respect to a parameter",
      "Distinguish a stationary point from a point with undefined gradient"
    ],
    "[\"aqa-7357\",\"specification-topics\",\"H\"]": [
      "Choose substitution or integration by parts and check the result by differentiating",
      "Separate regions above and below the axis when calculating a total area"
    ],
    "[\"aqa-7357\",\"specification-topics\",\"K\"]": [
      "Distinguish a census from a sample and explain possible bias",
      "Choose and justify a sampling method for a stated population"
    ]
  },
  "a-level/mathematics/edexcel": {
    "[\"9MA0\",\"pure\",\"pure:differentiation\",\"pure:differentiation~implicit-and-parametric-differentiation:5\"]": [
      "Use the chain rule when a variable is defined implicitly",
      "Calculate dy/dx from two derivatives with respect to a parameter",
      "Distinguish a stationary point from a point with undefined gradient"
    ],
    "[\"9MA0\",\"pure\",\"pure:integration\",\"pure:integration~integration-by-substitution:4\"]": [
      "Recognise a suitable composite expression and its derivative",
      "Change either the limits or the variable back, but not both"
    ],
    "[\"9MA0\",\"statistics\",\"statistics:statistical sampling\",\"statistics:statistical sampling~sampling-methods:2\"]": [
      "Explain how to obtain a stratified or systematic sample",
      "Compare opportunity and random sampling in a concrete situation"
    ]
  },
  "a-level/psychology/aqa": {
    "[\"aqa-7182\",\"2\",\"2\"]": [
      "Compare the multistore and working memory models",
      "Apply one explanation for forgetting to a scenario",
      "Evaluate an explanation of eyewitness accuracy using research evidence"
    ],
    "[\"aqa-7182\",\"1\",\"1\"]": [
      "Distinguish compliance, identification and internalisation",
      "Explain informational and normative influence in a scenario",
      "Evaluate research into conformity or obedience using study evidence"
    ],
    "[\"aqa-7182\",\"7\",\"7~4.2.3.2:2\"]": [
      "Choose descriptive statistics suited to the type of data",
      "Read a scattergraph and distinguish correlation from causation",
      "Interpret significance without treating it as a measure of effect size"
    ]
  },
  "a-level/psychology/ocr": {
    "[\"ocr-h567\",\"1\",\"1:2\"]": [
      "Operationalise an independent and dependent variable",
      "Choose a design and explain how to control a specific confound"
    ],
    "[\"ocr-h567\",\"1\",\"1:4\"]": [
      "Identify predictor and outcome variables",
      "Interpret direction and strength without inferring causation"
    ],
    "[\"ocr-h569\",\"1\",\"1\"]": [
      "Compare experimental and non-experimental methods",
      "Select and justify a sampling method for a stated research question"
    ]
  },
  "a-level/psychology/edexcel": {
    "[\"9ps0\",\"1\",\"1~1.3:3\"]": [
      "Summarise the procedure and results of the study on obedience",
      "Use evidence from the study to evaluate one conclusion about obedience"
    ],
    "[\"9ps0\",\"9\",\"9\"]": [
      "Select research evidence directly relevant to a named debate",
      "Compare methodological strengths and limitations before reaching a judgement"
    ]
  },
  "level-2/further-maths/aqa": {
    "[\"aqa-8365\",\"1\",\"1:1\"]": [
      "Simplify an expression combining surds without decimal approximation",
      "Use exact trigonometric values when an angle is standard"
    ],
    "[\"aqa-8365\",\"4\",\"4:2\"]": [
      "Find the tangent gradient using the derivative at the stated point",
      "Use the negative reciprocal for a perpendicular normal and form its equation"
    ],
    "[\"aqa-8365\",\"5\",\"5:1\"]": [
      "Multiply compatible matrices in the stated order",
      "Use the product to represent successive transformations and check the order"
    ]
  }
} satisfies Record<string, Record<string, readonly string[]>>;

function skillKey(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function learningChecklistSkills(route: string, parent: readonly string[]) {
  const course = (enrichment as Record<string, Record<string, readonly string[]>>)[route];
  return (course?.[JSON.stringify(parent)] ?? []).map(title => ({
    key: JSON.stringify([...parent, "skill:" + skillKey(title)]), title,
  }));
}

export function enrichedChecklistRoutes() { return Object.keys(enrichment); }
