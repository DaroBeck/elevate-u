"""ElevateU's subdivisions of Pearson Edexcel A Level Chemistry (9CH0/8CH0).

Keys are the specification's topics and sections ("1", "2A", "19C"); each holds
short learner-facing subdivisions, numbered from 1 in order ("2A.3" is the
third subdivision of 2A). The titles are written to
src/lib/questionBankChemistry.ts by `python3 edexcel_chemistry_topics.py`.

Each term is a regular expression matched, case-insensitively and on word
boundaries, against a question's text and its mark scheme. A term's weight
defaults to 1; "term:3" weighs it 3.
"""
import json
import sys

SUBDIVISIONS = {
    "1": [
        ("Atoms, isotopes and relative masses", ["isotopes?:3", "relative atomic mass:3", "mass numbers?:2", "atomic numbers?:2",
                                                 "neutrons?:2", "protons?:2", "abundances?:3", "relative isotopic mass:4", "nucleons?"]),
        ("Ionisation energies", ["ionisation energ(y|ies):4", "first ionisation:3", "successive ionisation:4", "shielding:3",
                                 "nuclear charge:2", "electron repulsion"]),
        ("Orbitals and electronic configuration", ["electronic configurations?:4", "orbitals?:3", "sub-?shells?:3", "1s2?:2", "3d:2", "4s:2",
                                                   "spin:2", "s-block", "p-block", "d-block:2", "quantum shells?:3"]),
        ("Periodicity", ["periodicity:4", "period 3:3", "period 2:3", "melting temperatures? across:3", "atomic radi(us|i):3",
                         "trends? across:2", "giant covalent:1", "metallic bonding:1"]),
    ],
    "2A": [
        ("Ionic bonding", ["ionic bond(s|ing)?:3", "ionic radi(us|i):3", "isoelectronic:4", "lattice:1", "electrostatic attraction:2",
                           "oppositely charged ions:3", "ionic compounds?:2"]),
        ("Covalent and dative bonds", ["covalent bonds?:2", "dative:4", "co-?ordinate bonds?:3", "lone pairs?:1", "bond length:3",
                                       "bond strength:2", "sigma:2", "σ:2", "pi bonds?:2", "π:2", "dot[- ]and[- ]cross:3"]),
        ("Shapes of molecules and ions", ["shapes?:2", "bond angles?:4", "electron[- ]pair repulsion:4", "tetrahedral:3", "trigonal:3",
                                          "octahedral:3", "pyramidal:3", "bent:2", "linear:2", "non-linear:2", "square planar:2"]),
        ("Electronegativity and polarity", ["electronegativ(e|ity):4", "polar(ity)?:2", "dipoles?:3", "polar bonds?:3",
                                            "polar molecules?:3", "δ\\+:3", "δ−:3", "δ-:3"]),
        ("Intermolecular forces", ["intermolecular:3", "london forces?:4", "hydrogen bond(s|ing)?:4", "permanent dipole:4",
                                   "induced dipole:3", "boiling temperatures?:2", "solubility:2", "van der waals:3"]),
        ("Metallic bonding", ["metallic bond(s|ing)?:4", "delocali[sz]ed electrons:2", "sea of electrons:3", "malleable:2", "cations? .{0,10}lattice"]),
    ],
    "2B": [
        ("Giant and simple structures", ["giant:3", "simple molecular:4", "diamond:3", "graphite:3", "graphene:4", "macromolecular:3",
                                         "giant covalent:4", "giant ionic:3", "physical properties:2", "conduct(s|ivity|ion)? electricity:2"]),
        ("Predicting properties from structure", ["melting temperatures?:2", "electrical conductivity:3", "sublim:2", "iodine crystals?:2",
                                                  "ice:2", "structure and bonding:3", "soluble in water:2"]),
    ],
    "3": [
        ("Oxidation numbers", ["oxidation numbers?:4", "oxidation states?:4", "roman numerals?:2", "oxidi[sz]ed:1", "reduced:1"]),
        ("Redox reactions and half-equations", ["half[- ]equations?:4", "redox:3", "oxidising agents?:3", "reducing agents?:3",
                                                "disproportionation:4", "electrons? (gained|lost):2", "ionic equations? .{0,20}redox"]),
    ],
    "4A": [
        ("Trends in Group 1 and 2", ["group 2:3", "group 1:2", "magnesium:1", "calcium:1", "barium:1", "strontium:2", "beryllium:2",
                                     "alkaline earth:3", "alkali metals?:2", "reactivity .{0,20}group:2"]),
        ("Group 2 compounds: oxides, hydroxides, solubility", ["hydroxides?:2", "sulfates?:1", "solubilit(y|ies):2", "group 2 oxides?:4",
                                                               "limewater:2", "barium sulfate:3", "milk of magnesia:3"]),
        ("Thermal stability of nitrates and carbonates", ["thermal stability:4", "thermal decomposition:3", "carbonates?:2", "nitrates?:2",
                                                          "polaris(e|ing|ation|ability):3", "charge density:3"]),
        ("Flame tests", ["flame tests?:5", "flame colou?rs?:4", "lilac:3", "crimson:3", "brick red:3", "apple green:3", "nichrome:3"]),
    ],
    "4B": [
        ("Trends in the halogens", ["halogens?:3", "group 7:3", "chlorine:1", "bromine:1", "iodine:1", "fluorine:1", "astatine:3",
                                    "displacement:3", "oxidising power:3"]),
        ("Halide ions and their reactions", ["halides?:3", "concentrated sulfuric acid:4", "silver nitrate:3", "hydrogen halides?:3",
                                             "hydrogen chloride", "hydrogen bromide", "hydrogen iodide", "reducing power:3", "precipitates?:1"]),
        ("Chlorine chemistry and disproportionation", ["disproportionation:3", "chlorate:3", "sodium hydroxide .{0,30}chlorine:3",
                                                       "bleach:3", "water treatment:3", "chlorine water:2"]),
    ],
    "4C": [
        ("Tests for ions", ["tests? for:2", "ammonium ions?:3", "sulfate ions?:3", "carbonate ions?:2", "hydrogencarbonate:3",
                            "red litmus:3", "acidified barium chloride:4", "effervescence:2", "damp .{0,10}litmus:3"]),
        ("Identifying unknown compounds", ["identify (the )?(compound|substance|salt|unknown):3", "white precipitate:2", "cream precipitate:3",
                                           "yellow precipitate:2", "dilute ammonia:3", "concentrated ammonia:3", "observations?:1"]),
    ],
    "5": [
        ("Moles, masses and molar mass", ["moles?:2", "molar mass:3", "amount of substance:3", "relative formula mass:3", "avogadro:4",
                                          "6\\.02:3", "mass of:1", "number of (atoms|molecules|ions):3"]),
        ("Empirical and molecular formulae", ["empirical formula:5", "molecular formula:4", "percentage composition:3",
                                              "water of crystalli[sz]ation:4"]),
        ("Equations and ionic equations", ["balanced equation:2", "ionic equations?:3", "state symbols?:3", "spectator ions?:3"]),
        ("Gas volumes and the ideal gas equation", ["ideal gas:5", "pV ?= ?nRT:5", "molar volume:4", "24\\.0 dm3:3", "gas volume:3",
                                                    "kPa:2", "Pa:1", "m3:2"]),
        ("Concentrations and titrations", ["concentrations?:2", "mol dm-3:2", "titrations?:4", "titres?:4", "burette:3", "pipette:2",
                                           "volumetric flask:3", "standard solution:4", "end-?point:2", "mean titre:4"]),
        ("Yield, atom economy and uncertainty", ["percentage yield:5", "atom economy:5", "uncertaint(y|ies):3", "percentage error:3",
                                                 "significant figures:1", "limiting reagent:3", "excess:1"]),
    ],
    "6A": [
        ("Formulae, naming and functional groups", ["IUPAC:3", "names?:1", "systematic name:4", "functional groups?:3", "homologous series:4",
                                                    "skeletal formula:3", "displayed formula:3", "structural formula:3", "general formula:3"]),
        ("Isomerism", ["isomers?:3", "isomerism:4", "structural isomers?:4", "E\\/Z:5", "cis-?trans:4", "geometric isomer:4",
                       "stereoisomers?:3", "CIP:3", "Cahn"]),
        ("Reaction types and mechanisms", ["mechanisms?:2", "curly arrows?:3", "homolytic:4", "heterolytic:4", "free radicals?:2",
                                           "nucleophiles?:2", "electrophiles?:2", "addition:1", "substitution:1", "elimination:1"]),
        ("Hazards, risks and yield in organic reactions", ["hazards?:3", "risks?:2", "fume cupboard:3", "flammable:2", "toxic:2", "irritant:2"]),
    ],
    "6B": [
        ("Fuels, combustion and pollution", ["alkanes?:3", "combustion:2", "fuels?:2", "crude oil:3", "fractional distillation:3",
                                             "cracking:4", "reforming:4", "carbon monoxide:2", "catalytic converters?:4", "oxides of nitrogen:3",
                                             "sulfur dioxide:1", "biofuels?:4", "particulates?:3", "unburnt hydrocarbons?:3"]),
        ("Free-radical substitution", ["free[- ]radical:5", "radical substitution:5", "initiation:4", "propagation:4", "termination:4",
                                       "ultraviolet:2", "UV light:3", "homolytic fission:3"]),
    ],
    "6C": [
        ("Alkene structure and bonding", ["alkenes?:3", "C ?= ?C:2", "double bond:2", "pi bond:2", "π bond:2", "unsaturated:2", "bromine water:3"]),
        ("Electrophilic addition", ["electrophilic addition:5", "carbocations?:4", "Markovnikov:4", "major product:3", "minor product:3",
                                    "hydrogen bromide .{0,20}alkene:3", "hydration:2", "hydrogenation:3", "diols?:3", "potassium manganate\\(VII\\) .{0,30}alkene"]),
        ("Addition polymers", ["addition polymers?:5", "poly\\(?(ethene|propene|chloroethene)\\)?:4", "repeat units?:4", "monomers?:2",
                               "polymeri[sz]ation:3", "PVC:3", "PTFE:3", "landfill:3", "incinerat:3"]),
    ],
    "6D": [
        ("Halogenoalkanes and their reactivity", ["halogenoalkanes?:4", "haloalkanes?:4", "C[-–]X bond:3", "bond enthalp(y|ies) .{0,30}C[-–](Cl|Br|I):3",
                                                  "primary, secondary and tertiary:2", "hydrolysis:2", "silver nitrate .{0,40}ethanol:4", "rate of hydrolysis:4"]),
        ("Nucleophilic substitution and elimination", ["nucleophilic substitution:5", "elimination:3", "ethanolic:3", "aqueous potassium hydroxide:3",
                                                       "ammonia .{0,20}halogenoalkane:3", "S[nN]1:4", "S[nN]2:4", "hydroxide ions?:1", "nitriles?:2", "cyanide:2"]),
    ],
    "6E": [
        ("Alcohols and their reactions", ["alcohols?:3", "primary alcohol:3", "secondary alcohol:3", "tertiary alcohol:3", "dehydration:3",
                                          "phosphorus\\(V\\) chloride:3", "halogenation of alcohols:3", "combustion of alcohols?:3"]),
        ("Oxidation of alcohols", ["oxidation of .{0,20}alcohol:4", "acidified (potassium|sodium) dichromate:5", "dichromate:3",
                                   "orange to green:4", "aldehydes?:2", "ketones?:1", "reflux:3", "distil(l|lation|led):2"]),
        ("Organic practical techniques", ["reflux:3", "distillation:3", "separating funnel:4", "anhydrous:3", "drying agent:4",
                                          "boiling temperature range:3", "redistillation:3", "anti-?bumping:3", "sodium hydrogencarbonate:1", "Quickfit:3"]),
    ],
    "7A": [
        ("Mass spectra of organic compounds", ["mass spectr(um|a|ometry|ometer):4", "molecular ion:5", "fragment(s|ation)?:4", "m\\/z:5",
                                               "M\\+ ?1:3", "base peak:3", "parent ion:3"]),
    ],
    "7B": [
        ("Infrared spectra", ["infrared:5", "IR:3", "absorptions?:2", "wavenumbers?:5", "cm-1:3", "cm−1:3", "greenhouse:2", "fingerprint:3",
                              "O[-–]H .{0,20}broad:3", "C ?= ?O .{0,20}absorption:3"]),
    ],
    "8": [
        ("Enthalpy changes and definitions", ["enthalpy changes?:2", "standard enthalpy:3", "exothermic:3", "endothermic:3", "ΔH:1",
                                              "enthalpy (level|profile) diagrams?:4", "standard conditions:3", "enthalpy of (formation|combustion|neutrali[sz]ation):4"]),
        ("Calorimetry", ["calorimet(er|ry):5", "specific heat capacity:5", "temperature change:3", "polystyrene cup:4", "Q ?= ?mcΔT:5",
                         "mcΔT:5", "heat loss(es)?:3", "4\\.18:4", "extrapolat:3"]),
        ("Hess's law", ["Hess:5", "enthalpy cycles?:5", "indirect:2", "cannot be measured directly:3"]),
        ("Bond enthalpies", ["bond enthalp(y|ies):5", "mean bond:5", "bond dissociation:3", "bonds broken:3", "bonds (made|formed):3"]),
    ],
    "9": [
        ("Collision theory and rates", ["collision theory:4", "rate of reaction:3", "rates?:1", "successful collisions?:4", "frequency of collisions?:3",
                                        "surface area:2", "concentration .{0,30}rate:2", "initial rate:2"]),
        ("Maxwell-Boltzmann distributions", ["Maxwell[- ]Boltzmann:6", "distribution of (molecular )?energ:5", "activation energy:3",
                                             "molecules with energy:3", "area under:2"]),
        ("Catalysts", ["catalysts?:3", "catalysis:3", "alternative (reaction )?(route|pathway):4", "heterogeneous:3", "homogeneous:3",
                       "reaction profiles?:3", "enzymes?:2"]),
    ],
    "10": [
        ("Dynamic equilibrium and Le Chatelier", ["dynamic equilibrium:4", "le chatelier:5", "equilibrium position:4", "position of equilibrium:4",
                                                   "shifts? to the (left|right):4", "yield .{0,30}equilibrium:2", "compromise:3", "Haber:2"]),
        ("Kc from equilibrium concentrations", ["Kc:5", "equilibrium constant:3", "equilibrium concentrations?:3", "homogeneous equilibri:3"]),
    ],
    "11": [
        ("Kc and Kp calculations", ["Kp:6", "partial pressures?:5", "mole fractions?:5", "Kc:2", "heterogeneous equilibri:4", "atm:1"]),
        ("Factors affecting equilibrium constants", ["temperature .{0,40}(Kc|Kp|equilibrium constant):4", "value of K:4",
                                                     "ln ?K:4", "ΔStotal ?= ?R ?ln ?K:5", "catalyst .{0,30}(Kc|Kp):3"]),
    ],
    "12": [
        ("Brønsted–Lowry acids and bases", ["Br(ø|o)nsted:5", "conjugate:4", "acid[- ]base pairs?:4", "proton donor:4", "proton acceptor:4"]),
        ("pH of strong and weak acids and bases", ["pH:3", "Ka:4", "pKa:4", "Kw:5", "strong acids?:2", "weak acids?:3", "strong bases?:2",
                                                   "ionic product of water:5", "\\[H\\+\\]:3", "dissociat(e|ion|es):2"]),
        ("Buffers", ["buffers?:6", "buffer solutions?:5", "blood:2", "resist changes? in pH:5", "Henderson:4", "half-?neutrali[sz]ation:3"]),
        ("Titration curves and indicators", ["titration curves?:7", "pH curves?:7", "indicators?:3", "phenolphthalein:4", "methyl orange:4",
                                             "equivalence point:4", "vertical (section|region):3", "end ?point:2", "enthalpy of neutrali[sz]ation:2"]),
    ],
    "13A": [
        ("Born–Haber cycles and lattice energy", ["Born[- ]Haber:6", "lattice energ(y|ies):5", "electron affinit(y|ies):4", "enthalpy of atomi[sz]ation:4",
                                                  "lattice enthalp:4", "theoretical lattice:4", "experimental lattice:4", "covalent character:3", "polari[sz]ation:2"]),
        ("Enthalpies of solution and hydration", ["enthalpy of solution:5", "enthalpy of hydration:5", "hydration enthalp(y|ies):5", "dissolv(e|ing|es):1"]),
    ],
    "13B": [
        ("Entropy", ["entropy:5", "entropies:5", "ΔS:3", "ΔSsystem:5", "ΔSsurroundings:5", "ΔStotal:5", "disorder:2", "ways of arranging:3",
                     "J K-1 mol-1:3", "J K−1 mol−1:3"]),
        ("Gibbs free energy and feasibility", ["Gibbs:5", "free energy:5", "ΔG:5", "feasib(le|ility):4", "thermodynamically:3", "spontaneous:3",
                                               "kinetically (inert|stable):3"]),
    ],
    "14": [
        ("Electrode potentials and cells", ["electrode potentials?:5", "E ?⦵:3", "standard hydrogen electrode:5", "salt bridge:5", "e\\.m\\.f:4",
                                            "emf:4", "cell diagrams?:4", "electrochemical cells?:4", "half-?cells?:4", "Ecell:5", "E cell:4"]),
        ("Feasibility and storage cells", ["feasib(le|ility) .{0,30}(E|potential):3", "fuel cells?:5", "hydrogen-oxygen fuel:5", "storage cells?:4",
                                           "rechargeable:4", "batter(y|ies):3"]),
        ("Redox titrations", ["redox titrations?:5", "manganate\\(VII\\):3", "thiosulfate:5", "iodine .{0,30}starch:4", "starch:3", "self-indicating:4",
                              "iron\\(II\\) ions?:2", "permanganate:3"]),
    ],
    "15A": [
        ("Transition metal electron configurations", ["transition metals?:3", "transition elements?:3", "d-block:2", "3d:2", "partially filled d:5",
                                                      "variable oxidation states?:4", "scandium:3", "zinc .{0,30}not a transition:5"]),
        ("Complexes: ligands, shapes and isomerism", ["complex(es| ions?)?:3", "ligands?:4", "co-?ordination numbers?:4", "dative:2", "bidentate:5",
                                                      "multidentate:5", "hexadentate:5", "EDTA:4", "cis-?platin:5", "octahedral:2", "tetrahedral .{0,20}complex:3",
                                                      "square planar:3", "haem:3", "chelat:4"]),
        ("Colour in transition metal complexes", ["colou?red:2", "colou?rs?:1", "d-orbitals? split:5", "d-?d transitions?:4", "splitting:3", "frequency of light:3",
                                                  "absorbs?:1", "complementary colou?r:3", "ΔE ?= ?hν:4"]),
    ],
    "15B": [
        ("Ligand exchange and precipitation", ["ligand exchange:5", "ligand substitution:5", "\\[Cu\\(H2O\\)6\\]:3", "\\[Co\\(H2O\\)6\\]:3", "chloride ions?.{0,20}complex:2",
                                               "ammonia .{0,40}(blue|precipitate):3", "amphoteric:4", "deprotonation:3", "precipitate:1", "excess:1"]),
        ("Redox reactions of vanadium, chromium and others", ["vanadium:5", "chromium:4", "dichromate:2", "chromate:3", "zinc .{0,20}acid:2",
                                                              "manganese:2", "cobalt:2", "oxidation states? of (vanadium|chromium):5"]),
        ("Transition metals as catalysts", ["heterogeneous catal:4", "homogeneous catal:4", "catalytic activity:3", "adsorption:3", "contact process:3",
                                            "vanadium\\(V\\) oxide:4", "autocatal:5", "Fe2\\+ .{0,20}catal:3", "persulfate|peroxodisulfate:4"]),
    ],
    "16": [
        ("Rate equations and orders", ["against time:3", "concentration[- ]time graph:5", "tangents?:4", "gradient .{0,40}rate|rate .{0,40}gradient:3",
                                       "rate equations?:5", "orders? of reaction:4", "first order:4", "second order:4", "zero order:4", "overall order:4",
                                       "rate constant:4", "units of k:4", "concentration-time:4", "half-?li(fe|ves):4"]),
        ("Determining rate and rate-determining step", ["rate[- ]determining step:6", "mechanism .{0,30}rate:3", "initial rates?:4", "clock reaction:4",
                                                         "continuous monitoring:4", "colorimet:3", "iodine clock:4", "S[nN]1 .{0,20}rate|rate .{0,20}S[nN]1:3"]),
        ("The Arrhenius equation", ["Arrhenius:6", "ln ?k:5", "1/T:4", "activation energy .{0,40}(gradient|graph):4", "pre-exponential:5"]),
    ],
    "17A": [
        ("Chirality and optical isomers", ["chiral(ity)?:5", "optical isomers?:5", "enantiomers?:5", "asymmetric carbon:4", "plane[- ]polari[sz]ed:5",
                                           "racemic:5", "optically active:4", "rotate(s)? .{0,20}light:3"]),
    ],
    "17B": [
        ("Aldehydes and ketones", ["aldehydes?:4", "ketones?:4", "carbonyl:3", "Fehling'?s?:5", "Tollens'?:5", "silver mirror:4",
                                   "2,4-dinitrophenylhydrazine:5", "2,4-DNPH:5", "Brady'?s?:5", "iodoform:5", "triiodomethane:5", "LiAlH4:3", "lithium tetrahydridoaluminate:4"]),
        ("Nucleophilic addition", ["nucleophilic addition:6", "hydrogen cyanide:4", "HCN:3", "cyanide ions?:3", "hydroxynitriles?:5", "cyanohydrins?:5"]),
    ],
    "17C": [
        ("Carboxylic acids", ["carboxylic acids?:4", "COOH:3", "ethanoic acid:2", "propanoic acid:2", "acidity of carboxylic:4",
                              "reduction .{0,20}carboxylic:3", "phosphorus\\(V\\) chloride .{0,20}acid:3"]),
        ("Esters, acyl chlorides and polyesters", ["esters?:4", "esterification:5", "acyl chlorides?:5", "ethanoyl chloride:5", "acid anhydrides?:4",
                                                   "polyesters?:5", "condensation polymers?:4", "hydrolysis of esters?:4", "saponification:4", "Terylene:4"]),
    ],
    "18A": [
        ("Benzene structure and stability", ["benzene:4", "arenes?:4", "Kekul[eé]:5", "delocali[sz]ed .{0,20}ring:4", "aromatic:3",
                                             "enthalpy of hydrogenation .{0,30}benzene|benzene .{0,40}hydrogenation:5", "resonance:2"]),
        ("Electrophilic substitution and phenol", ["electrophilic substitution:6", "nitration:5", "Friedel[- ]Crafts:6", "halogen carrier:5",
                                                   "acylation:4", "alkylation:4", "phenol:5", "NO2\\+:4", "nitronium:5", "methylbenzene:3"]),
    ],
    "18B": [
        ("Amines and amides", ["amines?:4", "amides?:4", "basicity:4", "phenylamine:5", "ammonia .{0,30}base:2", "diazonium:5", "azo dyes?:5",
                               "lone pair .{0,30}nitrogen:3", "butylamine|ethylamine|methylamine:3"]),
        ("Amino acids, peptides and polyamides", ["amino acids?:5", "zwitterions?:6", "peptides?:4", "proteins?:3", "polyamides?:5", "nylon:5",
                                                  "Kevlar:5", "isoelectric:4", "condensation polymer:3"]),
    ],
    "18C": [
        ("Synthetic routes", ["synthes(is|es|ise|ize):3", "synthetic routes?:6", "steps?:1", "reagents? and conditions:3", "intermediate:3",
                              "multi-?step:4", "Grignard:6", "carbon chain:3", "increase the (length of the )?carbon chain:4"]),
        ("Practical techniques and purification", ["recrystalli[sz]ation:6", "melting temperature determination:4", "Buchner|Büchner:5", "vacuum filtration:5",
                                                   "suction filtration:5", "purif(y|ied|ication):3", "impurit(y|ies):3", "Thiele tube:5", "solvent .{0,20}minimum:3"]),
    ],
    "19A": [
        ("High-resolution mass spectrometry", ["high[- ]resolution mass:6", "accurate (relative )?masses?:5", "m\\/z:2", "four decimal places:3",
                                               "mass spectr(um|a|ometry):2"]),
    ],
    "19B": [
        ("Carbon-13 NMR", ["13C:6", "carbon-13:6", "carbon environments?:5", "C-13:5"]),
        ("Proton NMR", ["1H NMR:6", "proton NMR:6", "NMR:3", "chemical shifts?:4", "splitting patterns?:5", "doublet:4", "triplet:4",
                        "quartet:4", "singlet:4", "n ?\\+ ?1:5", "TMS:4", "tetramethylsilane:5", "integration:3", "peak area:3", "hydrogen environments?:4",
                        "proton environments?:4", "CDCl3:4", "deuterated:4"]),
    ],
    "19C": [
        ("Chromatography", ["chromatograph(y|ic):5", "HPLC:6", "GC:4", "gas chromatography:6", "thin[- ]layer:5", "TLC:5", "Rf:5", "retention times?:5",
                            "stationary phase:5", "mobile phase:5"]),
    ],
}

# Each component's topics: Paper 1 is inorganic and physical, Paper 2 organic
# and physical, Paper 3 everything; AS Paper 1 topics 1–5, AS Paper 2 topics 2, 5–10.
PAPER_TOPICS = {
    "9CH0/01": {"1", "2", "3", "4", "5", "8", "10", "11", "12", "13", "14", "15"},
    "9CH0/02": {"2", "3", "5", "6", "7", "9", "16", "17", "18", "19"},
    "9CH0/03": {str(n) for n in range(1, 20)},
    "8CH0/01": {"1", "2", "3", "4", "5"},
    "8CH0/02": {"2", "5", "6", "7", "8", "9", "10"},
}


def topic_of(key):
    """"2A" -> "2"."""
    return key.rstrip("ABCDE")


TOPICS = {f"{key}.{i + 1}": terms for key, subs in SUBDIVISIONS.items() for i, (_, terms) in enumerate(subs)}


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "src/lib/questionBankChemistry.ts"
    rows = ",\n".join(f"  {json.dumps(k)}: {json.dumps([t for t, _ in subs], ensure_ascii=False)}" for k, subs in SUBDIVISIONS.items())
    open(out, "w").write(
        "// Short learner-facing subdivisions of Pearson Edexcel A Level Chemistry (9CH0/8CH0)\n"
        "// topics and sections. Keys are Pearson's topic numbers; the numbered children\n"
        "// (\"2A.3\") are ElevateU keys, not Pearson references.\n"
        "// Written by scripts/question-bank/edexcel_chemistry_topics.py: edit the titles there.\n"
        "export const edexcelChemistrySubdivisions: Record<string, readonly string[]> = {\n" + rows + ",\n};\n")
    print("wrote", out)
