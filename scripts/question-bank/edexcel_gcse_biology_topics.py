"""Pearson Edexcel GCSE Biology (1BI0) specification statements, as the bank's
outline numbers them ("1.1" ... "9.19"; a trailing "B" in Pearson's numbering,
for Biology-only content, is dropped from the key), each with a short
learner-facing title and the words that file a question under it.
Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths).

Paper 1 assesses topics 1-5 and Paper 2 topics 1 and 6-9.
"""
import json
import sys

STATEMENTS = {
    # Topic 1 Key concepts in biology
    "1.1": ("Cell structures and their functions", ["sub-?cellular:5", "organelles?:3", "nucleus:2", "cell membrane:3", "cytoplasm:3", "mitochondri\\w*:3", "ribosomes?:4", "chloroplasts?:3", "vacuole:3", "cell wall:2", "plasmids?:4", "chromosomal DNA:4", "flagell\\w*:3", "eukaryot\\w*:5", "prokaryot\\w*:5", "bacterial cells?:3", "animal cells?:2", "plant cells?:2"]),
    "1.2": ("Specialised cells", ["specialised cells?:5", "sperm( cells?)?:3", "egg cells?:4", "acrosome:6", "haploid nucleus:4", "ciliated:5", "cilia:4", "adapted to (its|their) function:3", "tail:1"]),
    "1.3": ("Microscope technology", ["electron microscopes?:6", "light microscopes?:4", "resolution:4", "more detail:2", "microscope technology:5"]),
    "1.4": ("Number, size and scale", ["orders? of magnitude:5", "estimat\\w*:2", "size and scale:5"]),
    "1.5": ("Units: milli, micro, nano, pico", ["micrometres?|µm:4", "nanometres?|\\bnm\\b:4", "picometres?|\\bpm\\b:4", "millimetres?:1", "standard form:3", "10[-−]\\d:2"]),
    "1.6": ("Core practical: microscopy and magnification", ["magnif\\w*:7", "eyepiece:4", "objective lens:4", "microscope slide:4", "slide:2", "stain\\w*:3", "cover ?slip:4", "image size:5", "actual size:5", "real size:5", "scientific drawing:4", "field of view:3", "graticule:4", "microscope:2"]),
    "1.7": ("Enzymes and the active site", ["active site:6", "enzyme specificity:6", "specific:1", "lock and key:6", "substrate:4", "enzyme-substrate complex:6", "enzymes?:2"]),
    "1.8": ("Denaturing enzymes", ["denatur\\w*:7", "shape of the active site:5"]),
    "1.9": ("Factors affecting enzyme activity", ["optimum (pH|temperature):5", "substrate concentration:5", "enzyme activity:4", "rate of (the )?(enzyme )?reaction:2", "temperature:1", "pH:2"]),
    "1.10": ("Core practical: pH and enzyme activity", ["amylase:4", "starch:2", "iodine:3", "spotting tile:6", "buffer\\w*:4", "pH:2", "water bath:2", "time taken for .{0,30}starch:5"]),
    "1.11": ("Rate calculations for enzymes", ["rate of reaction:3", "1000 ?/ ?time:6", "calculate the rate:4", "per (second|minute|s\\b|min\\b):2"]),
    "1.12": ("Enzymes in synthesis and breakdown", ["carbohydrases?:6", "proteases?:5", "lipases?:5", "amino acids?:2", "fatty acids?:3", "glycerol:4", "simple sugars?:3", "glucose:1", "break(s|ing)? down:2", "synthes\\w*:2", "lipids?:2", "proteins?:1", "carbohydrates?:2", "digest\\w*:3", "biological catalysts?:5", "glycogen:1"]),
    "1.13": ("Core practical: food tests", ["Benedict'?s:6", "biuret:6", "iodine solution:4", "emulsion test:6", "ethanol:2", "reducing sugars?:5", "food tests?:6", "brick red:4", "blue-?black:4", "purple|lilac:2", "test for (starch|protein|fat|lipid|glucose):5"]),
    "1.14": ("Calorimetry: energy in food", ["calorimet\\w*:7", "energy (contained )?in (the )?food:5", "burn\\w*:3", "boiling tube:2", "temperature (rise|increase|change) of (the )?water:5", "J ?/ ?g:4", "joules?:3", "4\\.2:4", "crisps?|nuts?|food sample:2"]),
    "1.15": ("Diffusion, osmosis and active transport", ["diffus\\w*:4", "osmosis:4", "active transport:6", "concentration gradient:4", "partially permeable:4", "against (a|the) concentration gradient:5", "mineral ions:1", "net movement:2", "transport(ed)? into (and out of )?cells:3"]),
    "1.16": ("Core practical: osmosis in potatoes", ["potato:5", "sucrose solution|sugar solution|salt solution:4", "cylinders?|chips?|discs?:3", "blot\\w*:4", "change in mass:4", "osmosis:3", "cork borer:5", "concentration of (the )?(sucrose|sugar|salt) solution:4"]),
    "1.17": ("Percentage change in mass", ["percentage (gain|loss|change) in mass:7", "percentage change:4", "% change:3", "change in mass:3"]),
    # Topic 2 Cells and control
    "2.1": ("Mitosis and the cell cycle", ["mitosis:5", "cell cycle:6", "interphase:6", "prophase:6", "metaphase:6", "anaphase:6", "telophase:6", "cytokinesis:6", "stages of mitosis:5"]),
    "2.2": ("Why mitosis matters", ["growth,? repair:4", "asexual reproduction:2", "growth and repair:4", "mitosis:2"]),
    "2.3": ("Daughter cells from mitosis", ["daughter cells:4", "genetically identical:4", "diploid:4", "identical sets of chromosomes:5", "two cells:2"]),
    "2.4": ("Cancer", ["cancer\\w*:5", "uncontrolled (cell )?(division|growth):6", "tumours?:5", "mutation:1"]),
    "2.5": ("Growth in animals and plants", ["elongation:5", "cell division:2", "growth in (plants|animals|organisms):4", "differentiation:2"]),
    "2.6": ("Cell differentiation", ["differentiat\\w*:6", "specialised cells?:2"]),
    "2.7": ("Percentile charts", ["percentiles?:8", "growth charts?:5", "head circumference:5"]),
    "2.8": ("Stem cells and meristems", ["stem cells?:5", "embryonic stem cells?:5", "adult stem cells?:5", "meristems?:7", "bone marrow:3"]),
    "2.9": ("Stem cells in medicine: benefits and risks", ["stem cells?:3", "rejection:3", "ethical:3", "risks?:1", "benefits?:1", "transplant\\w*:2", "treat\\w* .{0,20}stem:3"]),
    "2.10": ("The brain", ["cerebellum:7", "cerebral hemispheres?:7", "cerebrum:5", "medulla( oblongata)?:7", "brain:3"]),
    "2.11": ("CT and PET scans of the brain", ["CT scan\\w*:7", "PET scan\\w*:7", "brain (function|tissue|activity):4", "scans?:1", "skull:2"]),
    "2.12": ("Treating brain and nervous system damage", ["spinal (cord|injur\\w*):6", "brain tumours?:6", "nervous system:2", "brain damage:5"]),
    "2.13": ("Neurones and synapses", ["neurones?:4", "sensory neurones?:4", "relay neurones?:4", "motor neurones?:4", "synapses?:6", "neurotransmitters?:6", "axon:4", "myelin\\w*:6", "dendrites?|dendrons?:5", "electrical impulses?:4", "receptors?:2", "CNS|central nervous system:3"]),
    "2.14": ("The reflex arc", ["reflex\\w*:6", "reflex arc:7", "stimulus:2", "effector:3", "response:1", "automatic:2", "rapid:1"]),
    "2.15": ("The eye", ["eye:3", "cornea:6", "lens:3", "iris:6", "pupil:4", "retina:6", "rods?:3", "cones?:3", "optic nerve:5", "focus\\w*:2"]),
    "2.16": ("Eye defects", ["cataracts?:6", "long-?\\s?sight\\w*:6", "short-?\\s?sight\\w*:6", "colou?r blind\\w*:6"]),
    "2.17": ("Correcting eye defects", ["glasses|spectacles:5", "contact lens\\w*:6", "laser (eye )?surgery:6", "concave|convex:4", "lens replacement:5", "corrected:3"]),
    # Topic 3 Genetics
    "3.1": ("Asexual reproduction", ["asexual reproduction:6", "no (need|need) to find a mate:4", "clones?:2", "rapid(ly)? reproduc\\w*:3"]),
    "3.2": ("Sexual reproduction", ["sexual reproduction:6", "find a mate:5", "variation in the population:3"]),
    "3.3": ("Meiosis", ["meiosis|meiotic:7", "gametes?:3", "haploid:5", "four daughter cells:5", "half the number of chromosomes:5", "genetically different:3"]),
    "3.4": ("Structure of DNA", ["double helix:6", "complementary base pair\\w*:6", "bases?:2", "polymer:3", "nucleotides?:5", "hydrogen bonds?:4", "\\bA\\b.{0,10}\\bT\\b|adenine|thymine|guanine|cytosine:4", "sugar.?phosphate:4", "DNA:1"]),
    "3.5": ("Genome and genes", ["genome:5", "gene is a section:5", "codes? for a (specific )?protein:4", "genes?:1"]),
    "3.6": ("Extracting DNA from fruit", ["extract\\w* DNA|DNA extraction:7", "strawberr\\w*|kiwi|fruit:3", "washing[- ]up liquid|detergent:4", "ice-?cold ethanol:6", "salt:1", "filter\\w*:1"]),
    "3.7": ("DNA, amino acids and protein shape", ["order of (the )?bases:5", "order of amino acids:5", "triplets?:5", "codons?:5", "sequence of amino acids:4", "fold\\w*:2", "specifically shaped:4"]),
    "3.8": ("Protein synthesis", ["protein synthesis:7", "transcription:6", "translation:6", "mRNA:6", "tRNA:6", "RNA polymerase:5", "ribosomes?:3", "anticodons?:6", "codons?:3"]),
    "3.9": ("Variants in non-coding DNA", ["non-?coding DNA:7", "binding of RNA polymerase:6", "quantity of protein:4", "promoter:4"]),
    "3.10": ("Variants in coding DNA", ["coding DNA:5", "genetic variants?:4", "sequence of amino acids:3", "activity of the protein:4", "mutations?:2"]),
    "3.11": ("Gregor Mendel", ["Mendel:8", "pea plants?:5", "units of inheritance:5", "inherit\\w*:1"]),
    "3.12": ("Alleles and inherited differences", ["alleles?:3", "inherited characteristics:4", "differences in .{0,20}characteristics:3"]),
    "3.13": ("Genetic terms", ["homozygous:5", "heterozygous:5", "genotype:4", "phenotype:3", "dominant:3", "recessive:3", "alleles?:2", "zygote:4", "gamete:2", "chromosome:1"]),
    "3.14": ("Monohybrid inheritance and pedigrees", ["inheritance of .{0,30}(in|through) (a|this|the) family:6", "shows the inheritance:6", "Punnett squares?:6", "genetic diagrams?:5", "family (tree|pedigree)s?:6", "pedigree:5", "monohybrid:6", "offspring:2", "parents?:1", "cross\\w*:2"]),
    "3.15": ("Sex determination", ["sex of (the |a |their )?(offspring|baby|child):6", "\\bXX\\b|\\bXY\\b:6", "X and Y:5", "sex chromosomes?:5", "boy|girl|male|female:1"]),
    "3.16": ("Probabilities from crosses", ["probability:5", "ratio:3", "percentage chance|% chance|chance:4", "1 ?: ?1|3 ?: ?1|1 ?: ?2 ?: ?1:4"]),
    "3.17": ("ABO blood groups and codominance", ["blood groups?:6", "ABO:7", "codominan\\w*:7", "multiple alleles:6", "I\\s?A|I\\s?B|I\\s?O:3", "group (A|B|AB|O)\\b:4"]),
    "3.18": ("Sex-linked disorders", ["sex-?linked:8", "haemophilia:6", "red-green colou?r blind\\w*:6", "carriers?:4", "X chromosome:4", "X\\s?[Hh]|X\\s?[Hh]:2"]),
    "3.19": ("Characteristics from multiple genes", ["multiple genes:7", "single gene:4", "continuous variation:3", "polygenic:6"]),
    "3.20": ("Causes of variation", ["genetic variation:4", "environmental variation:5", "environment\\w*:2", "variation:3", "identical twins?:5", "caused by .{0,20}(genes|environment):3"]),
    "3.21": ("The Human Genome Project", ["Human Genome Project:8", "genome sequenc\\w*:5", "personali[sz]ed medicine:5", "genetic testing:3"]),
    "3.22": ("Genetic variation and mutation in populations", ["genetic variation within a population:6", "mutations?:3", "variants?:2"]),
    "3.23": ("Effects of mutations", ["mutations? (have|has) no effect:6", "effect on the phenotype:5", "mutations?:3"]),
    # Topic 4 Natural selection and genetic modification
    "4.1": ("Darwin and Wallace", ["Darwin:4", "Wallace:7", "Origin of Species:6", "theory of evolution:3", "Galapagos:5", "finches:4"]),
    "4.2": ("Evolution by natural selection", ["natural selection:7", "evolution:3", "survival of the fittest:5", "adapted|adaptation:2", "survive and reproduce:4", "pass(ed)? on (their |the )?(alleles?|genes?):3", "selection pressure:4", "advantage:1"]),
    "4.3": ("Antibiotic resistance", ["antibiotic[- ]resistan\\w*:7", "resistant (bacteria|strain)s?:6", "MRSA:7", "resistance:3", "warfarin:5", "resistant:3"]),
    "4.4": ("Fossil evidence for human evolution", ["fossils?:5", "Ardi:8", "Lucy:8", "Leakey:8", "Turkana:6", "skulls?:3", "human evolution:5", "hominids?:6", "million years:3", "brain (size|volume):3", "bipedal|walk upright:4"]),
    "4.5": ("Stone tools", ["stone tools?:8", "tools?:2", "dating|dated:3", "sediment\\w*:3", "Homo (habilis|erectus|sapiens|neanderthalensis):4"]),
    "4.6": ("The pentadactyl limb", ["pentadactyl:9", "limbs?:3", "five digits?:5", "bones? in the (arm|limb|wing|flipper):4"]),
    "4.7": ("Classification: three domains", ["three domains?:8", "domains?:4", "five kingdoms?:6", "kingdoms?:3", "archaea:6", "eukaryota:5", "classif\\w*:4", "genus:3", "species:1", "binomial:5"]),
    "4.8": ("Selective breeding", ["selective(ly)? bre\\w*:7", "artificial selection:6", "desired characteristics?:3", "breed\\w*:3", "cross-?breed\\w*:4", "inbreeding:5"]),
    "4.9": ("Tissue culture", ["tissue culture:8", "explants?:5", "sterile:2", "nutrient medium|growth medium:3", "clones?|cloning:3"]),
    "4.10": ("Genetic engineering", ["genetic(ally)? (engineer\\w*|modif\\w*):6", "\\bGM\\b|\\bGMO:5", "modify\\w* the genome:5", "desirable characteristics?:3"]),
    "4.11": ("Stages of genetic engineering", ["restriction enzymes?:7", "ligase:7", "sticky ends:7", "vectors?:5", "plasmids?:4", "insulin gene:4", "cut .{0,20}DNA:3"]),
    "4.12": ("GM organisms: advantages and disadvantages", ["GM (crops?|plants?|organisms?):5", "Bt:6", "insect resistan\\w*:5", "herbicide resistan\\w*:6", "golden rice:6", "crop plants?:2"]),
    "4.13": ("Feeding a growing population: fertilisers and biological control", ["fertilisers?:5", "biological control:8", "pesticides?:4", "predators? .{0,20}pests?:4", "pests?:2", "growing (human )?population:3", "crop yield:3"]),
    "4.14": ("Benefits and risks of GM and selective breeding", ["benefits and risks:4", "ethical:3", "evaluate .{0,40}(genetic|breeding):4", "gene flow|cross-?pollinat\\w*:3"]),
    # Topic 5 Health, disease and the development of medicines
    "5.1": ("Health (WHO definition)", ["well-?being:6", "World Health Organisation|WHO\\b:7", "physical, mental and social:7", "definition of health:6"]),
    "5.2": ("Communicable and non-communicable disease", ["communicable:6", "non-?communicable:6", "infectious:3", "spread from person:3"]),
    "5.3": ("One disease increasing susceptibility to others", ["susceptib\\w*:6", "weakened immune system:4", "HIV .{0,40}(tuberculosis|TB)|AIDS:4", "more likely to (get|develop|catch):3"]),
    "5.4": ("Pathogens", ["pathogens?:4", "viruses|virus:2", "bacteria:1", "fung(i|us):2", "protists?:5", "disease-?causing:4"]),
    "5.5": ("Common infections", ["cholera:5", "tuberculosis|\\bTB\\b:5", "Chalara|ash dieback:7", "malaria:5", "HIV:3", "Ebola:6", "Helicobacter|stomach ulcers?:6", "symptoms?:2", "diarrh(o)?ea:4"]),
    "5.6": ("How pathogens spread and are controlled", ["spread\\w*:3", "airborne:5", "contaminated water:5", "vectors?|mosquito\\w*:4", "body fluids:5", "hygiene:3", "isolat\\w*:2", "clean water:3", "nets?:2", "prevent\\w* (the )?spread:5", "hand washing:4"]),
    "5.7": ("The life cycle of a virus", ["lytic:8", "lysogenic:8", "life ?cycle of a virus:7", "viral (DNA|RNA|genetic material):5", "host cells?:3", "replicat\\w*:3"]),
    "5.8": ("Sexually transmitted infections", ["sexually transmitted:7", "STIs?:7", "chlamydia:7", "HIV:4", "condoms?:5", "screening:3", "unprotected sex:6"]),
    "5.9": ("Plant physical defences", ["leaf cuticle|cuticle:4", "cell walls?:2", "physical barriers?:3", "thorns|hairs:3", "bark:3", "plant defen\\w*:5"]),
    "5.10": ("Plant chemical defences", ["antibacterial chemicals?:5", "poisons?|toxins?:3", "chemicals? .{0,20}plants?:2", "aspirin:5", "digitalis|digitoxin:6", "quinine:5", "plant extracts?:3", "plants? defend:5"]),
    "5.11": ("Detecting plant diseases", ["plant diseases?:6", "detect\\w*:2", "identif\\w*:1", "diagnostic testing:5", "monoclonal antibod\\w* .{0,20}plants?:4", "environmental causes:5", "distribution of .{0,20}disease:3"]),
    "5.12": ("Human physical and chemical defences", ["mucus:5", "cilia:4", "skin:2", "lysozymes?:7", "hydrochloric acid:4", "stomach acid:4", "tears:3", "physical barriers?:4", "chemical defences?:5"]),
    "5.13": ("The specific immune system", ["antibod(y|ies):5", "antigens?:5", "lymphocytes?:5", "memory (lymphocytes|cells):6", "immune response:4", "secondary (immune )?response:6", "white blood cells:2", "immunity:2", "specific immune:6"]),
    "5.14": ("Immunisation", ["immunis\\w*|vaccin\\w*:7", "inactive form:5", "dead or inactive:5"]),
    "5.15": ("Herd immunity", ["herd immunity:9", "advantages and disadvantages of (immunisation|vaccination):5", "side effects:2"]),
    "5.16": ("Antibiotics", ["antibiotics?:5", "bacterial infections?:3", "viral infections?:3", "kill bacteria:3", "penicillin:4"]),
    "5.17": ("Aseptic technique", ["aseptic:7", "autoclave:7", "sterile:4", "sterilis\\w*:5", "inoculating loop:6", "flam\\w*:2", "Bunsen:2", "lid:2", "contamina\\w*:3", "petri dish\\w*:3", "agar:3"]),
    "5.18": ("Core practical: antiseptics, antibiotics and plant extracts", ["antiseptics?:6", "plant extracts?:4", "zones? of inhibition:7", "clear zone:6", "clear area:5", "paper discs?:5", "agar plate:4", "microbial cultures?:4", "bacterial lawn:5"]),
    "5.19": ("Area of bacterial cultures (πr²)", ["πr\\s?2|πr²|pi ?r ?2|π ?×:7", "cross-?sectional area:6", "area of (the )?(clear|zone|culture|colony):6", "radius|diameter:3"]),
    "5.20": ("Developing new medicines", ["clinical trials?:7", "preclinical:7", "double-?blind:7", "placebo:7", "discovery:3", "development:1", "drugs?:2", "side effects:2", "dosage|dose:3", "efficacy:4", "toxicity:4", "testing:1", "medicines?:2"]),
    "5.21": ("Making monoclonal antibodies", ["monoclonal antibod\\w*:5", "hybridomas?:8", "tumou?r cells?:3", "lymphocytes? .{0,20}(fuse|fused|tumour):5", "mice|mouse:3", "clone\\w*:2"]),
    "5.22": ("Uses of monoclonal antibodies", ["monoclonal antibod\\w*:4", "pregnancy tests?:6", "blood clots?:4", "cancer cells?:3", "HCG|hCG:5", "diagnos\\w*:2"]),
    "5.23": ("Non-communicable diseases and risk factors", ["non-?communicable:4", "risk factors?:5", "interaction of .{0,20}factors:4", "cardiovascular disease:3", "liver disease:4", "cancers?:1"]),
    "5.24": ("Lifestyle and non-communicable disease", ["obesity|obese:4", "malnutrition:5", "alcohol:5", "smok\\w*:5", "exercise:3", "diet:3", "lifestyle:4", "liver:2", "cirrhosis:6", "incidence:3", "per 100 ?000:3"]),
    "5.25": ("Treating cardiovascular disease", ["cardiovascular disease:4", "stents?:7", "statins?:7", "angioplasty:7", "bypass:6", "heart transplant:5", "medication:3", "surgery|surgical:3", "lifestyle changes?:3", "coronary:3", "blood pressure:2", "cholesterol:3"]),
    # Topic 6 Plant structures and their functions
    "6.1": ("Producers and biomass", ["producers?:4", "biomass:3", "photosynthetic organisms?:5", "algae:2"]),
    "6.2": ("Photosynthesis", ["photosynthesis:4", "endothermic:5", "light energy:3", "chlorophyll:4", "carbon dioxide \\+ water|glucose \\+ oxygen:5", "word equation:3", "chloroplasts?:2"]),
    "6.3": ("Limiting factors", ["limiting factors?:7", "rate of photosynthesis:4", "carbon dioxide concentration:4", "light intensity:2", "temperature:1"]),
    "6.4": ("Interacting limiting factors (graphs)", ["limiting factors?:4", "interactions? of:4", "plateau\\w*|levels? off:5", "graph:1"]),
    "6.5": ("Core practical: light intensity and photosynthesis", ["pondweed|Elodea|Cabomba:6", "algal balls?:7", "hydrogencarbonate indicator:6", "bubbles?:5", "oxygen (produced|given off):4", "lamp:4", "distance from (the )?(lamp|light):5", "light intensity:3"]),
    "6.6": ("Inverse square law for light", ["inverse(ly)? (proportional|square):8", "1 ?/ ?d\\s?2|1/d²:8", "distance from a light source:5", "directly proportional:3"]),
    "6.7": ("Root hair cells", ["root hair cells?:7", "large surface area:2", "mineral ions:3", "absorb\\w* water:3"]),
    "6.8": ("Xylem and phloem", ["xylem:5", "phloem:5", "lignin|lignified:7", "sieve (tubes?|plates?):7", "companion cells?:7", "vessels?:1"]),
    "6.9": ("Transpiration and stomata", ["transpiration:5", "stomata|stoma\\b:5", "guard cells?:6", "evaporat\\w*:3", "water vapour:3", "transpiration stream:6"]),
    "6.10": ("Translocation", ["translocation:8", "sucrose:3", "phloem:2", "sugars? .{0,20}transported:4"]),
    "6.11": ("Leaf adaptations for photosynthesis", ["palisade:6", "spongy mesophyll:6", "air spaces:4", "waxy cuticle:3", "leaf structure|structure of (a|the) leaf:5", "upper epidermis|lower epidermis:4", "gas exchange:2"]),
    "6.12": ("Factors affecting water uptake", ["potometer:8", "rate of water uptake:7", "air (movement|bubble):4", "wind|fan:3", "humidity:4", "rate of transpiration:5"]),
    "6.13": ("Transpiration rate calculations", ["calculate the (mean )?rate of (water uptake|transpiration|water loss):9", "rate of transpiration:4", "distance moved by the (air )?bubble:6", "mm per min|mm\\/min|cm3 per (hour|min):4", "calculate .{0,30}(transpiration|water uptake):5"]),
    "6.14": ("Plants in extreme environments", ["extreme environments?:6", "cactus|cacti:6", "spines:5", "sunken stomata:6", "desert:4", "leaf size:4", "marram grass:6", "rolled leaves:5", "xerophyt\\w*:6"]),
    "6.15": ("Plant hormones: auxins and tropisms", ["auxins?:6", "phototropism:7", "gravitropism|geotropism:7", "tropism:5", "shoots?:2", "grow towards (the )?light:4", "unequal distribution:5", "coleoptiles?:5"]),
    "6.16": ("Commercial uses of plant hormones", ["gibberellins?:7", "ethene:7", "weedkillers?:6", "rooting powder:7", "germination:3", "fruit ripening|ripen\\w*:5", "seedless fruit:6", "flowering:3"]),
    # Topic 7 Animal coordination, control and homeostasis
    "7.1": ("Hormones and endocrine glands", ["endocrine:5", "glands?:3", "pituitary:5", "thyroid:3", "pancreas:2", "adrenal:3", "ovar(y|ies):2", "testes:3", "target organs?:5", "hormones?:2", "bloodstream:2"]),
    "7.2": ("Adrenalin: fight or flight", ["adrenalin\\w*:7", "fight or flight:8", "heart rate:2", "blood pressure:2"]),
    "7.3": ("Thyroxine and negative feedback", ["thyroxine:7", "metabolic rate:5", "negative feedback:6", "TRH:7", "TSH:7", "hypothalamus:4"]),
    "7.4": ("The menstrual cycle", ["menstrua\\w*:6", "oestrogen:4", "progesterone:4", "ovulation:5", "uterus lining|uterus wall|lining of the uterus:4", "periods?:2"]),
    "7.5": ("Hormones interacting in the menstrual cycle", ["FSH:6", "\\bLH\\b:6", "follicle:4", "oestrogen:2", "progesterone:2", "ovulation:2"]),
    "7.6": ("Hormonal contraception", ["contraceptive (pill|implant|injection)s?:7", "hormonal contracept\\w*:7", "the pill:5", "prevents? (ovulation|pregnancy):4"]),
    "7.7": ("Evaluating contraception", ["barrier methods?:7", "condoms?:5", "diaphragm:6", "contracepti\\w*:4", "effective(ness)?:2", "STIs?:1"]),
    "7.8": ("Assisted reproductive technology", ["IVF|in vitro fertilisation:8", "clomifene:8", "assisted reproductive:8", "infertil\\w*:5", "fertility treatment:6"]),
    "7.9": ("Homeostasis", ["homeostasis:6", "constant internal environment:7", "internal (conditions|environment):4"]),
    "7.10": ("Why thermoregulation and osmoregulation matter", ["thermoregulation:4", "osmoregulation:7", "body temperature:3", "enzyme activity:2"]),
    "7.11": ("Thermoregulation and the skin", ["dermis:6", "epidermis:5", "sweat\\w*:5", "hairs? (stand|erect|raised)|erector muscles?:6", "thermoregulatory centre:6", "hypothalamus:3", "skin:2"]),
    "7.12": ("Shivering, vasoconstriction and vasodilation", ["shiver\\w*:6", "vasoconstriction:8", "vasodilation:8", "blood vessels? .{0,20}(skin|surface):3"]),
    "7.13": ("Insulin and blood glucose", ["insulin:6", "blood glucose:5", "glycogen:4", "liver:2", "pancreas:3"]),
    "7.14": ("Glucagon", ["glucagon:14", "blood glucose (concentration|level)s? (falls|is low|decreases):4"]),
    "7.15": ("Type 1 diabetes", ["type 1 diabetes:8", "insulin injections?:5", "does not produce (enough )?insulin:4"]),
    "7.16": ("Type 2 diabetes", ["type 2 diabetes:7", "insulin resistan\\w*:6", "no longer respond:4", "diet and exercise:3"]),
    "7.17": ("BMI, waist:hip and type 2 diabetes", ["BMI|body mass index:7", "waist ?: ?hip|waist-?to-?hip:8", "correlation:2", "obes\\w*:2", "body mass:4", "height:2"]),
    "7.18": ("The urinary system", ["urinary system:7", "kidneys?:3", "ureters?:6", "bladder:5", "urethra:6", "renal:4"]),
    "7.19": ("The nephron", ["nephron:7", "glomerulus:7", "Bowman'?s capsule:7", "selective reabsorption:7", "loop of Henle:7", "collecting duct:4", "filtration:4", "filtrate:5", "convoluted tubule:6"]),
    "7.20": ("ADH and water balance", ["ADH|anti-?diuretic hormone:8", "permeability:3", "collecting duct:4", "water content of the blood:5", "concentrated urine:4"]),
    "7.21": ("Kidney failure: dialysis and transplants", ["dialysis:8", "kidney (failure|transplants?):7", "organ donat\\w*:6", "dialysis fluid:6", "rejection:3", "donor:3"]),
    "7.22": ("Urea from excess amino acids", ["urea:7", "deamination:7", "excess amino acids:6"]),
    # Topic 8 Exchange and transport in animals
    "8.1": ("Why organisms exchange substances", ["exchange of substances:4", "oxygen,? carbon dioxide:2", "waste products?:2", "urea:1", "dissolved food molecules:5", "transport substances:4"]),
    "8.2": ("Surface area to volume ratio", ["surface area ?: ?volume|surface area to volume:8", "SA ?: ?V:8", "exchange surfaces?:4", "multicellular:3", "cubes?:3"]),
    "8.3": ("Alveoli and gas exchange", ["alveol\\w*:7", "gas exchange:4", "capillar\\w*:2", "lungs?:2", "thin walls?:3", "one cell thick:4", "diffusion distance:3"]),
    "8.4": ("Factors affecting diffusion rate", ["rate of diffusion:5", "concentration gradient:3", "diffusion distance:5", "surface area:2", "thickness of (the )?membrane:5"]),
    "8.5": ("Fick's law", ["Fick'?s law:9", "rate of diffusion ∝|∝:5", "concentration difference:4", "thickness of membrane:5"]),
    "8.6": ("Blood and its components", ["red blood cells?|erythrocytes?:5", "white blood cells?:3", "phagocytes?:5", "lymphocytes?:3", "plasma:4", "platelets?:6", "haemoglobin:5", "biconcave:6", "no nucleus:3", "blood clot\\w*:2"]),
    "8.7": ("Blood vessels", ["arter(y|ies):4", "veins?:4", "capillar(y|ies):4", "thick muscular walls?:4", "valves?:2", "lumen:5", "blood vessels?:4", "elastic fibres:5"]),
    "8.8": ("The heart and circulation", ["heart:3", "atri(um|a):5", "ventricles?:5", "aorta:5", "vena cava:6", "pulmonary (artery|vein):5", "valves?:3", "double circulat\\w*:6", "septum:5", "oxygenated|deoxygenated:4", "left side|right side:2"]),
    "8.9": ("Respiration", ["respiration:3", "exothermic:4", "aerobic:3", "anaerobic:3", "release energy:3", "metabolic processes:3"]),
    "8.10": ("Aerobic and anaerobic respiration", ["aerobic respiration:5", "anaerobic respiration:6", "lactic acid:6", "oxygen debt|EPOC:6", "ethanol:3", "yeast:3", "fermentation:4", "glucose \\+ oxygen:4", "muscles?:1"]),
    "8.11": ("Core practical: rate of respiration", ["respirometer:8", "soda lime:7", "woodlice|maggots|germinating seeds|peas|beans:4", "rate of respiration:6", "coloured liquid|bead:4", "small organisms:4"]),
    "8.12": ("Heart rate, stroke volume and cardiac output", ["cardiac output:8", "stroke volume:8", "heart rate:3", "beats per minute|bpm:3"]),
    # Topic 9 Ecosystems and material cycles
    "9.1": ("Levels of organisation in ecosystems", ["individual organisms?:3", "populations?:3", "communit(y|ies):3", "ecosystems?:3", "levels of organisation:5", "habitat:2"]),
    "9.2": ("Abiotic and biotic factors", ["abiotic:6", "biotic:6", "competition|compete:4", "predation|predators?:4", "prey:3", "pollutants?:2", "light|temperature|water:1"]),
    "9.3": ("Interdependence", ["interdependen\\w*:8", "food webs?:4", "food chains?:3", "depend\\w* on each other:4"]),
    "9.4": ("Parasitism and mutualism", ["parasit\\w*:7", "mutualis\\w*:8", "tapeworms?|fleas|head lice|mistletoe:5", "cleaner (fish|species)|oxpeckers|nitrogen-fixing bacteria .{0,20}legum\\w*:5"]),
    "9.5": ("Core practical: quadrats and transects", ["quadrats?:6", "belt transects?|transects?:7", "field-?work:5", "sampl\\w*:2", "random\\w*:2", "tape measure:3"]),
    "9.6": ("Estimating population size", ["population size:6", "estimate the (number|population):6", "per m\\s?2|per square metre:5", "mean number:3", "area of the (field|area|habitat):4", "capture|recapture:4"]),
    "9.7": ("Energy transfer between trophic levels", ["trophic levels?:6", "length of (the |a )?food chains?:8", "energy loss:4", "pyramids? of (biomass|numbers|energy):6", "energy (is )?(transferred|lost):4", "food chains?:2", "consumers?:2", "producers?:1", "apex predator:3"]),
    "9.8": ("Efficiency of energy transfer", ["efficiency:6", "percentage of (the )?(energy|biomass):5", "energy transfer:4", "kJ:2"]),
    "9.9": ("Human impacts on biodiversity", ["fish farming:7", "non-?indigenous|invasive species|introduced species:7", "eutrophication:8", "algal bloom:5", "biodiversity:3", "deforestation:3", "fertiliser run-?off:5", "pollution:2"]),
    "9.10": ("Maintaining biodiversity and conservation", ["conservation:6", "reforestation:7", "biodiversity:4", "endangered:4", "breeding programmes?:4", "protect\\w* .{0,20}(species|habitat):3", "seed banks?:5"]),
    "9.11": ("Food security", ["food security:9", "growing human population:3", "meat:3", "pests and pathogens:3", "biofuels?:5", "environmental changes?:2", "sustainab\\w*:3", "cost of (agricultural )?inputs:5"]),
    "9.12": ("Cycling materials", ["cycle\\w* through:5", "(biotic and abiotic|abiotic and biotic) components:6", "materials? cycl\\w*:6", "abiotic and biotic components:5"]),
    "9.13": ("The carbon cycle", ["carbon cycle:8", "carbon is cycled|cycl\\w* .{0,15}carbon:9", "decomposers?:4", "decompos\\w*:3", "combustion:4", "fossil fuels?:3", "carbon dioxide .{0,40}(atmosphere|air):2", "photosynthesis .{0,30}respiration:2"]),
    "9.14": ("The water cycle and potable water", ["water cycle:8", "potable:7", "desalination:8", "drought:5", "evaporation|condensation|precipitation:3", "drinking water:4"]),
    "9.15": ("The nitrogen cycle", ["nitrogen cycle:8", "nitrates?:4", "nitrifying bacteria:7", "nitrogen-?fixing:7", "denitrifying:7", "crop rotation:7", "root nodules:6", "legum\\w*:5", "ammonia|ammonium:3", "fertilisers?:2"]),
    "9.16": ("Indicator species", ["indicator species:9", "bloodworms?:7", "sludgeworms?:7", "stonefly|mayfly|freshwater shrimps?:6", "lichens?:6", "blackspot fungus:7", "sulfur dioxide:3", "polluted|pollution levels?:3"]),
    "9.17": ("Decomposition and food preservation", ["food preservation:7", "refrigerat\\w*|freez\\w*:4", "pickl\\w*|salting|drying|canning|vacuum pack\\w*:5", "preserv\\w*:4", "decay:2"]),
    "9.18": ("Composting", ["compost\\w*:8", "decomposition:3", "aerat\\w*|turn(ed|ing)? the compost:4", "decomposers?:3", "decay:2"]),
    "9.19": ("Rate of decay calculations", ["rate of decay:7", "rate of decomposition:5", "decay:3", "per day:3", "mass lost:4", "calculate the rate:3"]),
}

# Statements Pearson marks B (in GCSE Biology, not Combined Science); kept for a
# Combined Science bank, which leaves them out.
BIOLOGY_ONLY = {"1.13", "1.14", "2.10", "2.11", "2.12", "2.15", "2.16", "2.17", "3.1", "3.2", "3.7", "3.8", "3.9", "3.10", "3.11", "3.17",
                "3.18", "4.1", "4.6", "4.9", "4.12", "4.13", "5.7", "5.9", "5.10", "5.11", "5.15", "5.17", "5.18", "5.19", "5.21", "5.22",
                "6.11", "6.14", "6.15", "6.16", "7.10", "7.11", "7.12", "7.18", "7.19", "7.20", "7.21", "7.22", "8.4", "8.5", "9.7", "9.8",
                "9.11", "9.16", "9.17", "9.18", "9.19"}

TOPIC_TITLES = {
    "1": "Key concepts in biology", "2": "Cells and control", "3": "Genetics", "4": "Natural selection and genetic modification",
    "5": "Health, disease and the development of medicines", "6": "Plant structures and their functions",
    "7": "Animal coordination, control and homeostasis", "8": "Exchange and transport in animals", "9": "Ecosystems and material cycles",
}

PAPER_TOPICS = {
    "1BI0/1F": {"1", "2", "3", "4", "5"}, "1BI0/1H": {"1", "2", "3", "4", "5"},
    "1BI0/2F": {"1", "6", "7", "8", "9"}, "1BI0/2H": {"1", "6", "7", "8", "9"},
}

TOPICS = {code: terms for code, (_, terms) in STATEMENTS.items()}


def spec_nodes():
    """The bank outline's statements for questionBankSpecData/gcse.json."""
    out = {}
    for topic, title in TOPIC_TITLES.items():
        out[title.lower().replace(",", "")] = [{"code": code, "title": t}
                                               for code, (t, _) in STATEMENTS.items() if code.split(".")[0] == topic]
    return out


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)
