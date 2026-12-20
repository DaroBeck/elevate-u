"""OCR GCSE (9-1) Biology A (Gateway Science, J247) learning outcomes, as the
bank's outline numbers them ("B1.1a" ... "B6.3x"), each with a short
learner-facing title and the words that file a question under it, grouped in
OCR's sub-topics (B1.1 ... B6.3). Terms are regular expressions; "term:3"
weighs a term 3 (see build_mei_maths).

Papers 1 and 3 assess topics B1-B3 and Papers 2 and 4 topics B4-B6; both
assume B1-B3 and assess practical skills (B7), which parts with a practical
skill are also filed under.
"""
import json
import sys

SUBTOPICS = {
    "B1": ("Cell level systems", {"B1.1": "Cell structures", "B1.2": "What happens in cells (and what do cells need)?",
                                  "B1.3": "Respiration", "B1.4": "Photosynthesis"}),
    "B2": ("Scaling up", {"B2.1": "Supplying the cell", "B2.2": "The challenges of size"}),
    "B3": ("Organism level systems", {"B3.1": "Coordination and control – the nervous system",
                                      "B3.2": "Coordination and control – the endocrine system",
                                      "B3.3": "Maintaining internal environments"}),
    "B4": ("Community level systems", {"B4.1": "Ecosystems"}),
    "B5": ("Genes, inheritance and selection", {"B5.1": "Inheritance", "B5.2": "Natural selection and evolution"}),
    "B6": ("Global challenges", {"B6.1": "Monitoring and maintaining the environment", "B6.2": "Feeding the human race",
                                 "B6.3": "Monitoring and maintaining health"}),
}

OUTCOMES = {
    # B1.1 Cell structures
    "B1.1a": ("Light microscopes and staining", ["micrometres?|µm:3", "light microscopes?:5", "microscop(e|y):2", "stain\\w*:4", "slides?:3", "cover ?slips?:5", "eyepiece:4", "objective lens:4", "magnif\\w*:5", "image size:5", "actual size:5", "real size:5", "lenses:2", "focus\\w*:2", "onion:2", "cheek cells?:4"]),
    "B1.1b": ("Sub-cellular structures and their functions", ["sub-?cellular:5", "organelles?:3", "nucleus:2", "cell membrane:3", "cytoplasm:3", "mitochondri\\w*:3", "ribosomes?:4", "chloroplasts?:2", "vacuole:3", "cell wall:2", "plasmids?:4", "chromosomes?:1", "eukaryot\\w*:5", "prokaryot\\w*:5", "bacterial cells?:3", "animal cells?:2", "plant cells?:2", "receptor molecules?:3"]),
    "B1.1c": ("Electron microscopy", ["electron microscop\\w*:7", "electron micrographs?:5", "resolution:5", "resolving power:5", "more detail:2"]),
    # B1.2 What happens in cells
    "B1.2a": ("DNA as a polymer", ["polymers?:4", "DNA:1", "monomers?:2"]),
    "B1.2b": ("DNA's double helix", ["double helix:7", "two strands:5", "strands?:2"]),
    "B1.2c": ("Nucleotides and complementary bases", ["nucleotides?:6", "bases?:2", "base pairs?:5", "complementary:4", "adenine|thymine|guanine|cytosine:4", "\\bA-T\\b|\\bG-C\\b|\\bC-G\\b|\\bT-A\\b:4", "sugar and (a )?phosphate:5"]),
    "B1.2d": ("Protein synthesis", ["protein synthesis:7", "transcription:6", "translation:6", "mRNA:6", "tRNA:5", "ribosomes?:3", "amino acids?:1", "template:3", "unzip\\w*:4"]),
    "B1.2e": ("DNA and the proteins made", ["triplets?:6", "codons?:6", "order of (the )?(bases|amino acids):6", "sequence of (the )?(bases|amino acids):5", "genetic code:5", "code for:2"]),
    "B1.2f": ("Investigating enzyme reactions", ["amylase:4", "starch:2", "iodine:3", "spotting tile:6", "catalase:5", "hydrogen peroxide:5", "water bath:3", "rate of (the )?reaction:3", "enzyme:1", "investigat\\w*:1", "buffer\\w*:3"]),
    "B1.2g": ("How enzymes work", ["active sites?:6", "lock and key:7", "substrates?:4", "enzymes?:2", "denatur\\w*:6", "optimum:4", "specific\\w*:2", "enzyme-substrate:6", "catalys\\w*:3", "metabolism:3", "pH:2", "temperature:1"]),
    # B1.3 Respiration
    "B1.3a": ("Respiration supplies ATP", ["\\bATP\\b:7", "respiration:2", "universal:3", "supplies energy:3"]),
    "B1.3b": ("Respiration is exothermic", ["exothermic:7", "releases? (energy|heat):2"]),
    "B1.3c": ("Aerobic and anaerobic respiration", ["aerobic:4", "anaerobic:6", "lactic acid:6", "ethanol:3", "yeast:3", "fermentation:5", "oxygen debt:6", "respiration:3", "glucose:2", "carbon dioxide and water:3", "respirometers?:5", "limewater:4"]),
    "B1.3d": ("Sugars: building and breaking down carbohydrates", ["Benedict'?s:9", "reducing sugars?:6", "brick[- ]red:4", "carbohydrates?:4", "starch:2", "glycogen:3", "cellulose:3", "simple sugars?:4", "glucose:1", "carbohydrases?:5", "monomers?:2", "polymers?:2"]),
    "B1.3e": ("Amino acids: building and breaking down proteins", ["biuret:6", "purple|lilac:2", "amino acids?:4", "proteins?:2", "proteases?:5", "polypeptides?:3"]),
    "B1.3f": ("Fatty acids and glycerol: building and breaking down lipids", ["emulsion test:6", "Sudan (III|3):6", "fatty acids?:5", "glycerol:6", "lipids?:4", "lipases?:5", "fats?:2"]),
    # B1.4 Photosynthesis
    "B1.4a": ("Producers and biomass", ["producers?:4", "biomass:2", "photosynthetic organisms?:6", "algae:3", "food for life:3"]),
    "B1.4b": ("The process of photosynthesis", ["photosynthesis:4", "chlorophyll:5", "chloroplasts?:4", "light energy:3", "carbon dioxide \\+ water:5", "glucose \\+ oxygen:5", "6CO2|C6H12O6:5", "two[- ]stage:5", "word equation:2", "balanced (symbol )?equation:2"]),
    "B1.4c": ("Photosynthesis is endothermic", ["endothermic:7", "absorbs? (light )?energy:3"]),
    "B1.4d": ("Investigating photosynthesis", ["pondweed|Elodea|Cabomba:6", "bubbles?:4", "oxygen (produced|given off):4", "lamp:3", "distance (from|of) the lamp:6", "hydrogencarbonate indicator:6", "leaf discs?:6", "variegated:5", "iodine:2", "gas syringe:3"]),
    "B1.4e": ("Factors affecting the rate of photosynthesis", ["rate of photosynthesis:6", "light intensity:5", "carbon dioxide concentration:5", "temperature:1", "inverse square:6", "1/d2|1 ?/ ?d²:6"]),
    "B1.4f": ("Limiting factors", ["limiting factors?:8", "limit\\w*:3", "greenhouses?:3"]),
    # B2.1 Supplying the cell
    "B2.1a": ("Diffusion, osmosis and active transport", ["diffus\\w*:4", "osmosis:4", "active transport:6", "concentration gradient:4", "partially permeable:4", "against (a|the) concentration gradient:5", "water potential:3", "net movement:2", "potato:3", "change in mass:3", "sucrose solution|sugar solution|salt solution:3"]),
    "B2.1b": ("Mitosis and the cell cycle", ["mitosis:6", "cell cycle:7", "interphase:6", "prophase|metaphase|anaphase|telophase:6", "cytokinesis:6", "DNA replication:4", "genetically identical:3", "daughter cells:3", "root tips?:4", "(chromosomes?|chromatids?) .{0,25}(apart|separat\\w*|line up):6"]),
    "B2.1c": ("Cell differentiation", ["differentiat\\w*:7", "specialised cells?:5", "specialis\\w*:2"]),
    "B2.1d": ("Where stem cells are found", ["stem cells?:4", "meristems?:6", "embryos?:2", "bone marrow:4"]),
    "B2.1e": ("What stem cells do", ["stem cells?:4", "meristems?:4", "growth,? (and )?repair:4", "development:2", "range of (different )?cell types:4"]),
    "B2.1f": ("Embryonic and adult stem cells", ["embryonic stem cells?:7", "adult stem cells?:7"]),
    # B2.2 The challenges of size
    "B2.2a": ("Surface area to volume ratio and exchange", ["surface area:4", "volume ratio:7", "surface area ?: ?volume:7", "SA ?: ?V:7", "exchange surfaces?:5", "multicellular:3", "cubes?:2", "agar (jelly )?cubes?:6"]),
    "B2.2b": ("Substances transported in organisms", ["urea:3", "dissolved food:4", "mineral ions:2", "transported:2", "waste products?:2"]),
    "B2.2c": ("The human circulatory system", ["circulatory system:5", "double circulat\\w*:7", "lungs?:1", "gaseous exchange:3", "alveol\\w*:4", "capillar\\w*:2"]),
    "B2.2d": ("The heart and blood vessels", ["heart:3", "arter\\w*:4", "veins?:4", "capillar\\w*:3", "valves?:4", "atri(um|a):5", "ventricles?:5", "aorta:5", "vena cava:5", "pulmonary:4", "cardiac muscle:4", "blood vessels?:3", "lumen:4"]),
    "B2.2e": ("Red blood cells and plasma", ["red blood cells?:5", "haemoglobin:6", "plasma:5", "biconcave:7", "no nucleus:4", "oxyhaemoglobin:6"]),
    "B2.2f": ("Root hair cells: water and mineral uptake", ["root hair( cells?)?:7", "mineral ions?:3", "uptake:2", "roots?:2"]),
    "B2.2g": ("Transpiration, translocation and stomata", ["swell\\w*:2", "daylight:2", "transpiration:5", "translocation:6", "stomata?:5", "guard cells?:6", "evaporat\\w*:2", "leaf:1", "sucrose:2"]),
    "B2.2h": ("Xylem and phloem", ["xylem:6", "phloem:6", "lignin:6", "sieve (tubes?|plates?):6", "companion cells?:6", "vascular bundles?:5"]),
    "B2.2i": ("Factors affecting water uptake", ["water loss:5", "rate of (water uptake|transpiration):6", "air movement|wind:3", "humidity:5", "light intensity:2", "temperature:1"]),
    "B2.2j": ("Using a potometer", ["potometers?:8", "air bubble:5", "capillary tube:5", "distance moved by the (air )?bubble:6", "rate of water uptake:4"]),
    # B3.1 The nervous system
    "B3.1a": ("Structure of the nervous system", ["central nervous system:5", "\\bCNS\\b:5", "neurones?:4", "sensory neurones?:4", "motor neurones?:4", "relay neurones?:5", "synapses?:5", "nerves?:2", "spinal cord:3", "receptors?:2", "effectors?:3", "neurotransmitters?:5", "myelin:5", "axon:4"]),
    "B3.1b": ("A coordinated nervous response", ["coordinat\\w*:4", "stimul\\w*:3", "response:2", "impulses?:3", "electrical:2"]),
    "B3.1c": ("The reflex arc", ["reflex\\w*:7", "reflex arc:8", "automatic:3", "knee jerk:5"]),
    "B3.1d": ("The eye", ["eyes?:3", "cornea:6", "iris:6", "pupil:5", "lens:3", "retina:6", "optic nerve:6", "ciliary (body|muscles?):7", "suspensory ligaments?:7", "focus\\w*:2"]),
    "B3.1e": ("Defects of the eye", ["short[- ]sight\\w*:7", "long[- ]sight\\w*:7", "colour blind\\w*:7", "glasses|spectacles:5", "contact lens\\w*:5", "laser (eye )?surgery:5", "cataracts?:6", "concave|convex:4"]),
    "B3.1f": ("The brain", ["brain:3", "cerebrum:7", "cerebellum:7", "medulla:7", "hypothalamus:4", "pituitary:3"]),
    "B3.1g": ("Investigating brain function", ["brain function:6", "MRI|fMRI|CT scans?|brain scans?:6", "case stud\\w*:3", "brain damage:4", "brain:2"]),
    "B3.1h": ("Treating nervous system damage", ["spinal (cord )?injur\\w*:6", "nervous tissue:5", "repair:2", "brain tumou?rs?:5", "irreversible:3", "nervous system:2"]),
    # B3.2 The endocrine system
    "B3.2a": ("Hormonal coordination", ["hormones?:3", "endocrine:6", "glands?:4", "target (organs?|cells?):5", "chemical messengers?:5", "bloodstream:2"]),
    "B3.2b": ("Thyroxine and adrenaline", ["thyroxine:7", "adrenaline:7", "thyroid:6", "TRH|TSH:6", "metabolic rate:4", "fight or flight:5", "negative feedback:3", "adrenal:5"]),
    "B3.2c": ("Hormones in reproduction", ["menstrual cycle:5", "oestrogen:4", "progesterone:4", "testosterone:5", "FSH:3", "puberty:4", "ovulation:3", "uterus lining|lining of the uterus:4"]),
    "B3.2d": ("Hormone interactions in the menstrual cycle", ["\\bLH\\b:6", "FSH:4", "oestrogen:3", "progesterone:3", "menstrual cycle:4", "ovulation:3", "days?:1"]),
    "B3.2e": ("Contraception", ["contracepti\\w*:7", "pill:4", "condoms?:6", "diaphragm:5", "IUD|intrauterine:6", "implant:4", "sterilis\\w*:4", "barrier method:6", "spermicid\\w*:6", "abstain\\w*:4"]),
    "B3.2f": ("Treating infertility", ["infertil\\w*:7", "IVF|in vitro fertilisation:7", "fertility (drugs?|treatment):6", "clomifene:6"]),
    "B3.2g": ("Plant hormones and growth", ["auxins?:6", "phototropism:7", "gravitropism|geotropism:7", "tropism:6", "shoots?:3", "towards (the )?light:4", "unequal distribution:6", "coleoptiles?:6"]),
    "B3.2h": ("Effects of auxins, gibberellins and ethene", ["gibberellins?:7", "ethene:7", "germination:4", "fruit ripening:5", "flower(ing| opening):4", "auxins?:2"]),
    "B3.2i": ("Using plant hormones", ["weedkillers?|herbicides?:6", "selective:3", "rooting powder:7", "cuttings:5", "seedless:6", "parthenocarp\\w*:7", "ripen\\w*:3"]),
    # B3.3 Maintaining internal environments
    "B3.3a": ("Homeostasis", ["homeostasis:7", "constant internal environment:7", "internal conditions:4", "negative feedback:4"]),
    "B3.3b": ("Skin and body temperature", ["body temperature:5", "sweat\\w*:5", "shiver\\w*:6", "vasodilat\\w*:7", "vasoconstrict\\w*:7", "skin:3", "thermoregulat\\w*:7", "hairs? (stand|erect):5"]),
    "B3.3c": ("Insulin and blood sugar", ["insulin:6", "blood (sugar|glucose)( levels?| concentration)?:5", "pancreas:5", "glycogen:3", "liver:2"]),
    "B3.3d": ("Glucagon and insulin", ["glucagon:8"]),
    "B3.3e": ("Type 1 and type 2 diabetes", ["diabet\\w*:7", "type 1:5", "type 2:5", "insulin injections?:5", "obes\\w*:2"]),
    "B3.3f": ("Osmotic changes in body fluids", ["lysis|lyse|burst:5", "shrink\\w*|crenat\\w*:4", "water potential:3", "red blood cells?:2", "osmo\\w*:2"]),
    "B3.3g": ("Kidneys and water balance", ["kidneys?:4", "urine:5", "water balance:5", "dilute|concentrated urine:4", "excret\\w*:3"]),
    "B3.3h": ("Kidney structure", ["nephrons?:6", "kidney tubules?:6", "Bowman'?s capsule:7", "glomerul\\w*:7", "loop of Henl[eé]:7", "collecting duct:7", "convoluted tubule:7", "ureter:5", "renal:4", "filtration:4", "reabsor\\w*:4"]),
    "B3.3i": ("ADH", ["\\bADH\\b:8", "anti-?diuretic:8", "permeab\\w*:2", "pituitary:2"]),
    "B3.3j": ("Responding to temperature and osmotic challenges", ["dehydrat\\w*:5", "excess water:5", "high salt:5", "osmotic challenges?:6", "sweating:2", "water intake:4"]),
    # B4.1 Ecosystems
    "B4.1a": ("Materials cycling in ecosystems", ["cycl(e|ed|es|ing) (through|in)|recycl\\w*:4", "abiotic and biotic components:6", "nitrogen cycle:5", "materials:1"]),
    "B4.1b": ("Microorganisms in cycling materials", ["decompos\\w*:4", "decay\\w*:4", "bacteria:2", "fungi:2", "microorganisms?:3", "nitrifying|denitrifying|nitrogen-fixing:6", "saprotroph\\w*:6"]),
    "B4.1c": ("The carbon and water cycles", ["carbon cycle:8", "water cycle:8", "condens\\w*:3", "precipitation:5", "evaporat\\w*:2", "combustion:3", "fossil fuels?:2"]),
    "B4.1d": ("Factors affecting decomposition", ["rate of (decomposition|decay):7", "compost\\w*:5", "water content:3", "oxygen availability:4", "decay\\w*:3", "temperature:1"]),
    "B4.1e": ("Levels of organisation in an ecosystem", ["populations?:3", "communit(y|ies):3", "ecosystems?:2", "habitats?:2", "levels of organisation:7"]),
    "B4.1f": ("Abiotic and biotic factors", ["abiotic:6", "biotic:5", "light intensity:1", "moisture:3", "soil pH|pH of (the )?soil:4", "predators?:2", "competition:2", "new pathogens?:3"]),
    "B4.1g": ("Interdependence and competition", ["interdependen\\w*:7", "competition|compet\\w*:4", "predat\\w*:3", "prey:4", "mutualism:7", "parasit\\w*:5", "predator-prey:6"]),
    "B4.1h": ("Trophic levels", ["trophic levels?:6", "producers?:4", "primary consumers?:5", "secondary consumers?:5", "tertiary consumers?:5", "herbivores?:3", "carnivores?:3", "food (chains?|webs?):4", "decomposers?:2", "apex predators?:4"]),
    "B4.1i": ("Pyramids of biomass", ["pyramids? of biomass:8", "pyramids?:4", "biomass:4", "egest\\w*:5", "lost (between|at each)( trophic)?:4"]),
    "B4.1j": ("Efficiency of biomass transfer", ["efficiency:6", "percentage of (the )?(biomass|energy):5", "biomass transfer:6", "calculate the (efficiency|percentage):3", "biomass:2"]),
    # B5.1 Inheritance
    "B5.1a": ("Key genetic terms", ["alleles?:4", "dominant:4", "recessive:4", "homozygous:5", "heterozygous:5", "genotype:4", "phenotype:3", "gametes?:2", "genes?:1"]),
    "B5.1b": ("The genome", ["genome:7", "entire genetic material:7"]),
    "B5.1c": ("Genome, environment and phenotype", ["continuous variation:7", "discontinuous variation:7", "variation:3", "environment\\w*:2", "phenotype:2", "height|mass:1"]),
    "B5.1d": ("Mutations and variants", ["mutations?:6", "variants?:3", "no effect on (the )?phenotype:6"]),
    "B5.1e": ("How variants affect phenotype", ["gene expression|expressed:5", "non-coding:7", "protein structure:4", "activity of (the|a) protein:5", "mutations?:2", "active site:1", "transcription:2"]),
    "B5.1f": ("Asexual and sexual reproduction", ["asexual:6", "sexual reproduction:6", "offspring:2", "variation:1", "clones?:3", "runners|bulbs|tubers:4"]),
    "B5.1g": ("Haploid and diploid", ["haploid:7", "diploid:7", "\\b23\\b:2", "\\b46\\b:2"]),
    "B5.1h": ("Meiosis", ["meiosis:8", "meiotic:8", "halv\\w*:4", "four (daughter )?cells:3", "genetically different:4"]),
    "B5.1i": ("Single gene inheritance", ["single gene:6", "genetic (cross|diagram):5", "Punnett squares?:5", "inherit\\w*:3", "carriers?:3", "cystic fibrosis|polydactyly:3"]),
    "B5.1j": ("Predicting genetic crosses", ["probability:4", "ratio:3", "percentage chance:5", "predict\\w*:2", "offspring:2", "Punnett squares?:4", "\\b3 ?: ?1\\b:5", "\\b1 ?: ?1\\b:4"]),
    "B5.1k": ("Sex determination", ["sex determination:8", "XX:6", "XY:6", "sex chromosomes?:6", "boy|girl|male|female:1"]),
    "B5.1l": ("Multiple gene inheritance", ["multiple genes:8", "many genes:7", "polygenic:7"]),
    "B5.1m": ("How our understanding of genetics developed", ["Mendel\\w*:8", "pea plants?:5", "units of inheritance|inherited factors:5"]),
    # B5.2 Natural selection and evolution
    "B5.2a": ("Genetic variation in populations", ["genetic variation:6", "variation:3", "population:2"]),
    "B5.2b": ("Classification systems", ["classif\\w*:6", "phylogenetic:7", "evolutionary trees?:6", "binomial:6", "kingdoms?:5", "genus:5", "species:1", "Linnae\\w*:6", "molecular:3", "DNA sequenc\\w*:3"]),
    "B5.2c": ("Natural selection", ["natural selection:7", "survival of the fittest:6", "best suited:4", "selection pressure:5", "advantage\\w*:2", "survive:2", "reproduce:2", "pass on:2"]),
    "B5.2d": ("Evolution as change over time", ["evolution|evolv\\w*:5", "inherited characteristics:5", "over time:2"]),
    "B5.2e": ("Evidence for evolution", ["fossils?:7", "antibiotic resistan\\w*:9", "resistant bacteria:8", "resistan\\w*:3", "MRSA:6", "evidence for evolution:6"]),
    "B5.2f": ("Darwin and Wallace", ["Darwin:8", "Wallace:8", "On the Origin:6", "Lamarck:6", "Galapagos|finches:5"]),
    # B6.1 Monitoring and maintaining the environment
    "B6.1a": ("Field investigations: sampling organisms", ["(identification|dichotomous) keys?:6", "uses? (this|the|a) key:6", "go to \\d:3", "estimates?:3", "median:2", "quadrats?:7", "transects?:7", "capture[- ]recapture:8", "mark[- ]release[- ]recapture:8", "pooters?:7", "sweep nets?:6", "pitfall traps?:7", "random sampling:5", "abundance:4", "distribution:3", "estimate the (population|number):5", "kick sampling:6"]),
    "B6.1b": ("Human impact on biodiversity", ["forests?:3", "biodiversity:4", "deforestation:5", "pollution|pollut\\w*:3", "habitat (loss|destruction):5", "conservation:3", "global warming|climate change:3", "eutrophication:6", "fertiliser run-?off:5", "invasive species|non-indigenous:5", "hunting|overfishing:4"]),
    "B6.1c": ("Maintaining biodiversity", ["biodiversity:4", "conservation:4", "breeding programmes?:5", "seed banks?:6", "protected areas?|nature reserves?:5", "endangered:4", "ecotourism:6", "sustainab\\w*:2"]),
    "B6.1d": ("Environmental change and distribution", ["distribution of (organisms|species):6", "migrat\\w*:4", "temperature change|warmer:3", "environmental change:5", "climate:2", "range:2"]),
    # B6.2 Feeding the human race
    "B6.2a": ("Food security", ["food security:8", "growing (human )?population:4", "population (growth|increase):3", "changing diets?:5", "pests?:2", "famine|food shortage:5"]),
    "B6.2b": ("Agricultural solutions", ["hydroponics:7", "biological control:7", "fertilisers?:4", "pesticides?:4", "intensive farming:5", "crop yields?:4", "yields?:2"]),
    "B6.2c": ("Selective breeding", ["selective(ly)? breed\\w*:8", "artificial selection:7", "desired characteristics?:4", "inbreeding:5", "breed\\w*:2"]),
    "B6.2d": ("Genetic engineering", ["genetic(ally)? (engineer\\w*|modif\\w*):6", "\\bGM\\b:5", "transgenic:6", "desired (characteristics?|genes?):3", "genome:1"]),
    "B6.2e": ("Steps in genetic engineering", ["restriction enzymes?:7", "sticky ends:7", "ligase:7", "vectors?:4", "plasmids?:3", "host (bacteria|cells?):5", "antibiotic resistance (gene|marker)s?:5", "insert\\w* (the )?gene:4"]),
    "B6.2f": ("Gene technology in agriculture: benefits and risks", ["GM crops?:6", "genetically modified (crops?|plants?|food):6", "herbicide resistan\\w*:4", "pest resistan\\w*:4", "risks?:1", "ethical:2", "cross[- ]pollinat\\w*:3"]),
    "B6.2g": ("Biotechnological solutions to food demand", ["biotechnolog\\w*:6", "golden rice:6", "mycoprotein:6", "fermenters?:5", "insect protein:5", "vitamin A:3"]),
    # B6.3 Monitoring and maintaining health
    "B6.3a": ("Health and disease", ["\\bhealth:3", "ill health:5", "disease:1", "well-?being:5"]),
    "B6.3b": ("Types of disease", ["communicable:5", "non-communicable:5", "infectious:3", "pathogens?:2"]),
    "B6.3c": ("Interactions between diseases", ["immune system (is )?weaken\\w*:5", "HIV:3", "AIDS:3", "more (likely|susceptible) to:4", "interact\\w*:2"]),
    "B6.3d": ("How communicable diseases spread", ["spread\\w*:4", "transmi\\w*:5", "vectors?:4", "droplets?:4", "contaminated (food|water):5", "airborne:4", "direct contact:4", "bod(y|ily) fluids:4", "pathogens?:2", "virus\\w*|bacteri\\w*|protists?|fung\\w*:1"]),
    "B6.3e": ("Reducing the spread of disease", ["prevent\\w* the spread:6", "reduc\\w* the spread:6", "hygiene:5", "hand[- ]?washing:5", "isolat\\w*:4", "destroy\\w* (infected|the) (plants?|crops?):5", "quarantine:5", "crop rotation:5", "vaccinat\\w*:2"]),
    "B6.3f": ("Example diseases in humans and plants", ["malaria:5", "HIV|AIDS:4", "chlamydia:6", "gonorrh\\w*:6", "tuberculosis|\\bTB\\b:5", "athlete'?s foot:6", "ringworm:6", "influenza|flu:4", "measles:4", "tobacco mosaic|TMV:6", "rose black spot:6", "ash dieback:6", "Erysiphe|powdery mildew:6", "crown gall|Agrobacterium:6", "barley:2"]),
    "B6.3g": ("Physical plant defences", ["cuticle:5", "cell walls?:3", "bark:4", "thorns?:4", "hairs?:2", "physical (defences?|barriers?):6"]),
    "B6.3h": ("Chemical plant defences", ["antimicrobial:6", "antibacterial chemicals?:6", "chemical defences?:6", "poisons?|toxins?:3"]),
    "B6.3i": ("Detecting plant disease", ["plant diseases?:4", "symptoms:3", "diagnos\\w*:4", "monoclonal:2", "stunted growth:4", "spots on (the )?leaves:5", "discolou?r\\w*:3", "decay:1", "identif\\w* the (disease|pathogen):4"]),
    "B6.3j": ("White blood cells and platelets", ["white blood cells?:5", "platelets?:7", "phagocyt\\w*:6", "lymphocytes?:6", "clot\\w*:5", "scabs?:5"]),
    "B6.3k": ("Non-specific defences", ["non-specific:6", "skin:2", "mucus:5", "cilia:5", "stomach acid|hydrochloric acid:5", "lysozymes?:6", "tears:3", "nose hairs?:4", "trachea|bronchi:2"]),
    "B6.3l": ("The immune system", ["antibod(y|ies):5", "antigens?:5", "immune (system|response):4", "memory cells?:6", "antitoxins?:6", "lymphocytes?:4", "secondary (immune )?response:6", "immun\\w*:2"]),
    "B6.3m": ("Producing monoclonal antibodies", ["monoclonal antibod(y|ies):7", "hybridoma:8", "tumour cells?:3", "mice|mouse:3", "lymphocytes?:2"]),
    "B6.3n": ("Uses of monoclonal antibodies", ["pregnancy tests?:7", "monoclonal:4", "\\bhCG\\b:6", "detect\\w*:2", "test strips?:4"]),
    "B6.3o": ("Vaccines and medicines", ["vaccin\\w*:6", "antibiotics?:5", "antivirals?:5", "herd immunity:6", "dead or inactive|weakened:4", "medicines?:2", "painkillers?:4", "immunis\\w*:5"]),
    "B6.3p": ("Aseptic technique", ["aseptic:8", "agar:4", "Petri dish(es)?:5", "inoculating loop:7", "flam\\w*:4", "autoclav\\w*:7", "steriliz\\w*|sterilis\\w*:4", "contaminat\\w*:3", "zones? of inhibition|clear zones?:6", "incubat\\w*:4", "\\b25 ?°C:4", "cultur\\w*:3"]),
    "B6.3q": ("Developing new medicines", ["(drugs?|medicines?) (are|is) tested:5", "tested on:3", "clinical trials?:7", "preclinical:7", "double[- ]blind:7", "placebo:7", "drug (testing|trials?):6", "side effects?:4", "toxicity:4", "efficacy:4", "dosage:4", "tested on (cells|tissues|animals):5"]),
    "B6.3r": ("Causes of non-communicable diseases", ["risk factors?:6", "non-communicable:3", "lifestyle:3", "genetic factors?:3", "smok\\w*:2", "obes\\w*:2", "cardiovascular:2", "cancers?:1"]),
    "B6.3s": ("Treating cardiovascular disease", ["stents?:7", "statins?:7", "bypass:6", "heart transplants?:6", "angioplasty:6", "artificial (heart|valves?):5", "cholesterol:4", "cardiovascular( disease)?:4", "coronary:4"]),
    "B6.3t": ("Lifestyle and non-communicable disease", ["lifestyle:4", "alcohol:4", "smok\\w*:4", "exercise:4", "diet:2", "incidence:4", "obes\\w*:3", "BMI:5"]),
    "B6.3u": ("Cancer", ["cancer\\w*:5", "uncontrolled (cell )?(division|growth):6", "tumou?rs?:5", "malignant:6", "benign:6", "carcinogens?:6"]),
    "B6.3v": ("Stem cells in medicine", ["stem cells?:4", "rejection:4", "tissue transplant\\w*:5", "therapeutic cloning:6", "treat\\w* .{0,25}stem:3"]),
    "B6.3w": ("Gene technology in medicine", ["gene therapy:8", "insulin (produced|made) by bacteria|human insulin:5", "genetic(ally)? (engineer\\w*|modif\\w*):2", "gene technology:5"]),
    "B6.3x": ("The human genome and medicine", ["human genome:7", "genome sequenc\\w*:6", "personalised medicine:7", "genetic test\\w*:5", "likelihood of (developing )?(a )?disease:4"]),
}

PRACTICAL = "B7"

PAPER_TOPICS = {
    "J247/01": {"B1", "B2", "B3"}, "J247/03": {"B1", "B2", "B3"},
    "J247/02": {"B1", "B2", "B3", "B4", "B5", "B6"}, "J247/04": {"B1", "B2", "B3", "B4", "B5", "B6"},
}
# Papers 2 and 4 only assume B1-B3: a part is filed there only if nothing in B4-B6 fits.
PRIMARY = {"J247/02": {"B4", "B5", "B6"}, "J247/04": {"B4", "B5", "B6"}}

TOPICS = {code: terms for code, (_, terms) in OUTCOMES.items()}


def topic_of(code):
    return code[:2]


def spec_nodes():
    """The bank outline's topics, keyed by the course overview's topic titles."""
    from_title = lambda title: " ".join("".join(c if c.isalnum() else " " for c in title.lower()).split())
    out = {}
    for t, (title, subs) in SUBTOPICS.items():
        out[from_title(title)] = [{"code": s, "title": st, "children": [
            {"code": c, "title": ct} for c, (ct, _) in OUTCOMES.items() if c[:4] == s]} for s, st in subs.items()]
    out["practical skills"] = [{"code": PRACTICAL, "title": "Practical skills"}]
    return out


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)
