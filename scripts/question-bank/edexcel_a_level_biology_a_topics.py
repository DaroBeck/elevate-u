"""Pearson Edexcel AS and A Level Biology A, Salters-Nuffield (8BN0/9BN0), specification
statements as the bank's outline numbers them ("1.1" ... "8.19", the specification's own
numbers), each with a short learner-facing title and the words that file a question under it.
Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths).
Topic tags are ElevateU's estimates, not Pearson's.

AS Paper 1 assesses topics 1-2 and AS Paper 2 topics 3-4. A level Paper 1 assesses topics
1-6, Paper 2 topics 1-4, 7 and 8, and Paper 3 all eight.
"""
import json
import sys

STATEMENTS = {
    # Topic 1 Lifestyle, health and risk
    "1.1": ("Why animals need a heart and circulation", ["mass transport:7", "limitations? of diffusion:6", "circulatory system:4", "circulation:3", "double circulation:7", "single circulation:7", "open circulat\\w*:6", "closed circulat\\w*:6"]),
    "1.2": ("Water as a solvent in transport", ["dipole:6", "polar:4", "solvent:5", "hydrogen bonds?:2", "water molecules?:2", "δ[+-]|delta (positive|negative):5"]),
    "1.3": ("Blood vessels: structure and function", ["arter(y|ies):4", "veins?:4", "capillar(y|ies):4", "elastic (fibres|tissue):5", "smooth muscle:3", "lumen:4", "valves? in veins:5", "endothelium:2", "blood vessels?:4", "collagen:2"]),
    "1.4": ("The cardiac cycle and blood flow", ["cardiac cycle:8", "atrial systole:8", "ventricular systole:8", "diastole:6", "systole:5", "atri(um|a):4", "ventricles?:4", "atrioventricular valves?:6", "semilunar valves?:6", "aorta:3", "pressure in the (left )?(ventricle|atrium|aorta):6", "heart:2", "pressure changes:3"]),
    "1.5": ("Atherosclerosis", ["atherosclero\\w*:9", "atheroma:8", "plaques?:5", "endothelial (damage|dysfunction):7", "inflammatory response:3", "narrowing of (the )?arter\\w*:5", "LDL deposit\\w*:3"]),
    "1.6": ("Blood clotting", ["clot\\w*:6", "thromboplastin:9", "prothrombin:9", "thrombin:8", "fibrinogen:9", "fibrin:7", "platelets?:5", "thrombosis|thrombus:6", "calcium ions:2", "vitamin K:4"]),
    "1.7": ("Risk factors for cardiovascular disease", ["cardiovascular disease|CVD:5", "coronary heart disease|CHD:5", "risk factors?:5", "high blood pressure|hypertension:4", "smok\\w*:4", "inactivity:4", "stroke:3", "myocardial infarction|heart attack:4", "genetics?, diet:4"]),
    "1.8": ("Analysing health data: correlation and causation", ["correlation:6", "causal|causation:7", "mortality:5", "incidence:4", "illness:2", "health risks?:5", "risk of (death|dying|developing):4", "per 100 ?000:4"]),
    "1.9": ("Designing studies of health risk", ["sample size:6", "sample selection:6", "study design:6", "control group:3", "matched:4", "cohort:5", "case-?control:6", "valid\\w*:2", "reliab\\w*:2", "bias:4", "placebo:2", "volunteers?:2", "participants:3"]),
    "1.10": ("Perceptions of risk", ["percei\\w* risk:9", "perception:6", "actual risk:7", "overestimat\\w*|underestimat\\w*:6"]),
    "1.11": ("Energy budgets and diet", ["energy budget:8", "energy (intake|output):6", "energy imbalance:7", "weight (gain|loss):5", "kJ|kilojoules?:3", "basal metabolic rate|BMR:6", "energy expenditure:5", "kcal|calories:3"]),
    "1.12": ("Carbohydrates: mono-, di- and polysaccharides", ["monosaccharides?:6", "disaccharides?:6", "polysaccharides?:5", "glycogen:4", "starch:3", "amylose:5", "amylopectin:5", "α-glucose|alpha glucose:4", "galactose|fructose:4", "carbohydrates?:3", "compact:2", "insoluble:2", "branch\\w*:2"]),
    "1.13": ("Glycosidic bonds: condensation and hydrolysis", ["glycosidic:7", "condensation:5", "hydroly\\w*:5", "sucrose|lactose|maltose:4", "1,4|1-4|1,6|1-6:4"]),
    "1.14": ("Triglycerides and fatty acids", ["triglycerides?:7", "ester bonds?:6", "glycerol:5", "fatty acids?:4", "saturated:5", "unsaturated:5", "lipids?:3", "double bonds?:3"]),
    "1.15": ("Cholesterol, lipoproteins and CVD", ["cholesterol:6", "lipoproteins?:7", "HDL|high-density:7", "LDL|low-density:7", "blood cholesterol:5"]),
    "1.16": ("Diet, BMI and reducing risk", ["body mass index|BMI:8", "waist-?to-?hip:8", "obes\\w*:5", "reduc\\w* (the )?risk:3", "lifestyle:3", "diet:2"]),
    "1.17": ("Invertebrates in research; core practical: vitamin C", ["vitamin C:8", "DCPIP:9", "Daphnia:8", "caffeine:7", "invertebrates?:6", "heart rate:2", "ethic\\w*:2", "juice:2"]),
    "1.18": ("Treatments for CVD", ["antihypertensives?:8", "statins?:8", "anticoagulants?:8", "platelet inhibitor\\w*:8", "aspirin:5", "warfarin:6", "beta blockers?|ACE inhibitors?:6", "side effects?:3", "treatments? for (CVD|cardiovascular)\\w*:6", "drugs?:1"]),
    # Topic 2 Genes and health
    "2.1": ("Gas exchange surfaces and Fick's law", ["gas exchange:5", "Fick'?s law:9", "alveol\\w*:5", "surface area to volume:5", "diffusion distance:5", "concentration gradient:3", "thin:2", "lungs?:3", "capillar(y|ies):1"]),
    "2.2": ("Cell membranes and the fluid mosaic model", ["fluid mosaic:8", "phospholipid bilayer:6", "phospholipids?:4", "cell (surface )?membranes?:3", "membrane permeability:6", "glycoproteins?|glycolipids?:4", "cholesterol:2", "beetroot:6", "betalain|pigment:3", "colorimet\\w*:3"]),
    "2.3": ("Osmosis", ["osmosis:7", "water potential:5", "free water molecules:6", "partially permeable:4", "solute concentration:3"]),
    "2.4": ("Passive and active transport, endo- and exocytosis", ["facilitated diffusion:7", "active transport:7", "endocytosis:7", "exocytosis:7", "channel proteins?:5", "carrier proteins?:5", "passive transport:5", "ATP:1", "diffusion:2", "against (a|the) concentration gradient:4"]),
    "2.5": ("Nucleotides and the structure of DNA and RNA", ["nucleotides?:5", "mononucleotides?:6", "deoxyribose:5", "ribose:4", "phosphodiester:7", "complementary base pair\\w*:5", "double helix:5", "adenine|thymine|guanine|cytosine|uracil:2", "hydrogen bonds between (the )?bases:5", "purines?|pyrimidines?:4", "polynucleotides?:5"]),
    "2.6": ("Protein synthesis: transcription and translation", ["transcription:6", "translation:6", "RNA polymerase:7", "messenger RNA|mRNA:5", "transfer RNA|tRNA:6", "ribosomes?:3", "codons?:5", "anticodons?:7", "template strand:4", "sense strand|antisense:5", "protein synthesis:6"]),
    "2.7": ("The genetic code", ["genetic code:7", "triplet code:6", "degenerate:8", "non-?overlapping:8", "triplets?:3", "codons?:2"]),
    "2.8": ("Genes code for polypeptides", ["sequence of (bases|amino acids):3", "gene is:3", "codes? for:1"]),
    "2.9": ("Amino acids and protein structure", ["amino acids?:3", "peptide bonds?:5", "polypeptides?:3", "primary structure:5", "secondary structure:5", "tertiary structure:5", "quaternary structure:5", "globular:4", "fibrous:4", "collagen:4", "haemoglobin:3", "R groups?:4", "disulfide|disulphide:5", "ionic bonds?:3", "dipeptides?:4"]),
    "2.10": ("Enzymes and activation energy; core practical: enzyme rates", ["enzymes?:3", "active sites?:5", "activation energy:7", "enzyme-substrate complex\\w*:6", "intracellular|extracellular:4", "specificity:3", "initial rates?:6", "enzyme concentration:6", "substrate concentration:6", "catalase|trypsin|amylase:3", "rate of (the )?reaction:3", "denatur\\w*:2"]),
    "2.11": ("DNA replication", ["DNA replication:8", "semi-?conservative:8", "DNA polymerase:7", "DNA helicase|helicase:6", "Meselson|Stahl:9", "15N|14N|heavy nitrogen:6", "replicat\\w*:3"]),
    "2.12": ("Mutation and cystic fibrosis", ["mutations?:4", "CFTR:7", "cystic fibrosis:3", "deletion:4", "substitution:4", "insertion:3", "frameshift|frame shift:6", "chloride ions?|chloride channel:4", "errors in DNA replication:6"]),
    "2.13": ("Monohybrid inheritance and pedigrees", ["genotypes?:4", "phenotypes?:3", "homozygo\\w*:5", "heterozygo\\w*:5", "dominant:4", "recessive:4", "alleles?:3", "monohybrid:6", "genetic (cross|diagram)s?:6", "pedigree:6", "family tree:6", "probability:3", "carriers?:3", "incomplete dominance|codominan\\w*:6", "Punnett:6"]),
    "2.14": ("How cystic fibrosis affects body systems", ["cystic fibrosis|\\bCF\\b:6", "mucus:5", "pancreatic duct:6", "sticky mucus:7", "cilia:3", "infertil\\w*:3", "digestive system:4", "lungs?:1", "sweat:2"]),
    "2.15": ("Genetic screening", ["genetic screening:8", "PGD|pre-?implantation:8", "prenatal testing:7", "amniocentesis:9", "chorionic villus|CVS:9", "carriers?:2", "genetic test\\w*:6", "embryos?:2", "miscarriage:4"]),
    "2.16": ("Social and ethical issues of genetic screening", ["ethic\\w*:5", "(social|moral) issues:5", "utilitarian\\w*:6", "rights:3", "termination|abortion:4"]),
    # Topic 3 Voice of the genome
    "3.1": ("Cells as the basic unit of life", ["cell theory:8", "all living organisms are made of cells:8", "common features:4"]),
    "3.2": ("Eukaryotic cell ultrastructure", ["ultrastructure:5", "nucleolus:5", "rough endoplasmic reticulum|rER|RER:5", "smooth endoplasmic reticulum|sER|SER:5", "mitochondri\\w*:3", "centrioles?:6", "lysosomes?:5", "Golgi:4", "organelles?:4", "eukaryot\\w*:4", "80S:4"]),
    "3.3": ("Protein transport: rER and Golgi", ["Golgi:6", "rER|RER|rough endoplasmic reticulum:5", "vesicles?:4", "secret\\w*:4", "protein transport:6", "extracellular enzymes?:4", "modif(y|ied|ies|ication) .{0,20}proteins?:4"]),
    "3.4": ("Prokaryotic cell ultrastructure", ["prokaryot\\w*:6", "capsule:4", "plasmids?:5", "flagell\\w*:4", "pili:6", "mesosomes?:7", "circular DNA:5", "70S:4", "bacterial cell:3", "cell wall:1"]),
    "3.5": ("Recognising organelles in electron micrographs", ["electron micrograph:7", "electron microscope:5", "(EM|micrograph) images?:5", "labelled [A-Z]:2", "magnification:4", "actual (size|length|diameter|width):4", "image size:4", "µm|micrometres?:2"]),
    "3.6": ("Specialised gametes", ["gametes?:4", "sperm\\w*:3", "acrosome:6", "zona pellucida:7", "egg cells?|ova|ovum:4", "follicle cells:4", "midpiece:6"]),
    "3.7": ("Fertilisation in mammals", ["fertilis\\w*:5", "acrosome reaction:9", "cortical reaction:9", "cortical granules:8", "fusion of (the )?nuclei:6", "zygote:4", "polyspermy:7"]),
    "3.8": ("Loci, linkage and sex linkage", ["locus|loci:6", "linkage:6", "linked genes?:6", "sex-?link\\w*:8", "X chromosome:5", "Y chromosome:5", "colour blind\\w*|haemophilia:5", "X-linked:7"]),
    "3.9": ("Meiosis and genetic variation", ["meiosis:7", "independent assortment:8", "crossing over:8", "chiasma\\w*:7", "non-identical gametes:6", "homologous chromosomes?:4", "haploid:4", "genetic variation:3", "recombina\\w*:4"]),
    "3.10": ("Mitosis and the cell cycle; core practical: root tip squash", ["mitosis:6", "cell cycle:6", "interphase:5", "prophase|metaphase|anaphase|telophase:5", "cytokinesis:5", "mitotic index:9", "root tip:6", "squash:5", "stain\\w*:2", "toluidine|acetic orcein:6", "daughter cells:3", "asexual reproduction:4", "chromatids?:4", "spindle:3"]),
    "3.11": ("Stem cells: totipotency, pluripotency and their use", ["stem cells?:6", "totipoten\\w*:8", "pluripoten\\w*:8", "multipoten\\w*:6", "embryonic stem:6", "regulatory authorit\\w*:6", "ethic\\w*:2", "induced pluripotent:7"]),
    "3.12": ("Differential gene expression and specialisation", ["differential gene expression:8", "specialis\\w*:3", "differentiat\\w*:5", "active mRNA:6", "genes (are )?(switched|turned) (on|off):5", "gene expression:3"]),
    "3.13": ("Cells, tissues, organs and systems", ["tissues?:3", "organs?:2", "organ systems?:6", "levels of organisation:7", "multicellular:2"]),
    "3.14": ("Genotype, environment and epigenetics", ["epigenetic\\w*:8", "DNA methylation|methylat\\w*:7", "histone\\w*:7", "acetylat\\w*:6", "interaction between genotype and (the )?environment:7", "environment\\w*:1", "identical twins:4", "phenotype:1", "lac operon|operon:3"]),
    "3.15": ("Polygenic inheritance and continuous variation", ["polygen\\w*:8", "continuous variation:7", "discontinuous variation:7", "multiple alleles:6", "many loci:6", "normal distribution:4", "skin colou?r|height:2"]),
    # Topic 4 Biodiversity and natural resources
    "4.1": ("The variety of life under threat", ["variety of life:6", "extinct\\w*:3", "human activit\\w*:4", "threat\\w*:2"]),
    "4.2": ("Biodiversity, endemism and measuring diversity", ["biodiversity:4", "endemi\\w*:7", "species richness:7", "heterozygosity index:9", "genetic diversity:5", "index of diversity:7", "diversity index:7", "Simpson:5", "biodiversity index:6"]),
    "4.3": ("Niches and adaptation", ["niche:6", "adaptations?:4", "behavioural|physiological|anatomical:4", "adapted to:3"]),
    "4.4": ("Natural selection, adaptation and evolution", ["natural selection:7", "evolution:4", "selection pressure:5", "survive and reproduce:5", "advantageous alleles?:5", "pass on (the|their) alleles?:4"]),
    "4.5": ("Hardy-Weinberg and allele frequencies", ["Hardy\\W{0,2}Weinberg:12", "allele frequenc(y|ies):6", "p ?\\+ ?q:7", "p2|p²|q2|q²:5", "2pq:7"]),
    "4.6": ("Classification and new evidence", ["classif\\w*:5", "three domains?:7", "domains?:3", "Archaea|Bacteria|Eukarya:4", "taxonom\\w*:5", "phylogen\\w*:5", "kingdoms?:3", "molecular phylogeny:7", "DNA sequenc\\w*:2", "peer review:2", "new species:3", "species:1"]),
    "4.7": ("Plant cell ultrastructure", ["amyloplasts?:7", "tonoplast:7", "plasmodesmata:7", "pits:5", "middle lamella:7", "chloroplasts?:3", "vacuole:3", "cell walls?:2", "plant cells?:3"]),
    "4.8": ("Recognising plant organelles in micrographs", ["electron micrograph .{0,30}plant:7", "plant cell .{0,40}micrograph:7"]),
    "4.9": ("Starch and cellulose", ["cellulose:6", "β-glucose|beta glucose|β glucose:6", "microfibrils?:5", "starch:3", "hydrogen bonds between:3", "macrofibrils?:6"]),
    "4.10": ("Plant cell walls and fibres", ["microfibrils?:4", "secondary thickening:7", "lignin:6", "tensile strength:7", "plant fibres?:6", "cell walls?:2", "fibres? (break|snap)|breaking (strength|mass):6"]),
    "4.11": ("Sclerenchyma, xylem and phloem", ["sclerenchyma:8", "xylem:5", "phloem:5", "vascular bundles?:6", "stem:2", "support:2", "lignif\\w*:5"]),
    "4.12": ("Water and mineral ions in plants", ["nitrate:5", "magnesium:6", "calcium ions?:4", "mineral (ions?|deficienc\\w*):6", "deficienc\\w*:4", "chlorophyll:2", "inorganic ions?:4", "chlorosis|yellow\\w* leaves:6"]),
    "4.13": ("Drug testing past and present", ["drug testing:7", "Withering:9", "digitalis:9", "double-?blind:8", "placebo:6", "clinical trials?:6", "phase (1|2|3|I|II|III):6", "three-?phase:5"]),
    "4.14": ("Bacterial growth; core practical: antimicrobial properties", ["bacterial growth:6", "antimicrobial:7", "clear zones?|zones? of inhibition:7", "agar:4", "aseptic:5", "garlic|mint:5", "plant extracts?:5", "Petri dish|agar plate:3", "lawn:4", "incubat\\w*:3"]),
    "4.15": ("Plant products and sustainability", ["sustainab\\w*:6", "bioplastics?:7", "oil-based:6", "plant-based:6", "biodegradable:5", "renewable:3", "starch-based:6", "plant fibres?:3"]),
    "4.16": ("Conserving species: zoos and seed banks", ["zoos?:6", "seed banks?:8", "captive breeding:8", "conservation:4", "endangered:5", "reintroduc\\w*:6", "genetic diversity:2", "stud books?:7", "germinat\\w*:2"]),
    # Topic 5 On the wild side
    "5.1": ("Ecosystems, communities, populations and habitats", ["ecosystems?:4", "communit(y|ies):4", "populations?:2", "habitats?:3"]),
    "5.2": ("Biotic and abiotic factors", ["abiotic:6", "biotic:6", "distribution:3", "numbers and distribution:5", "predat\\w*:2", "competition:3"]),
    "5.3": ("Niche and distribution; core practical: ecological sampling", ["quadrats?:7", "transects?:7", "random(ly)? (sampl|placed)\\w*:4", "percentage cover:6", "abundance:5", "Spearman:6", "rank correlation:6", "distribution and abundance:5", "sampling:3", "light intensity|soil pH:2"]),
    "5.4": ("Succession", ["succession:8", "climax community:8", "pioneer species?:8", "colonis\\w*:5", "deflected succession:7", "seral stages?|sere:7"]),
    "5.5": ("Photosynthesis overview", ["photosynthesis:4", "light energy:3", "split .{0,20}water:4", "store .{0,20}energy:2", "glucose:1"]),
    "5.6": ("ATP: phosphorylation and hydrolysis", ["ATP:4", "ADP:4", "phosphorylat\\w*:4", "inorganic phosphate|\\bPi\\b:3", "immediate (supply|source) of energy:6", "hydrolysis of ATP:6"]),
    "5.7": ("Light-dependent reactions", ["light-?dependent:7", "photolysis:8", "photophosphorylation:8", "photosystems?|PSI|PSII:7", "excited electrons?:5", "NADP:5", "reduced NADP:6", "electron transport chain:3", "thylakoids?:4", "chlorophyll:3"]),
    "5.8": ("Light-independent reactions (Calvin cycle)", ["light-?independent:7", "Calvin cycle:8", "RuBP|ribulose bisphosphate:7", "RUBISCO|rubisco:7", "GP|glycerate 3-phosphate:6", "GALP|triose phosphate|TP:5", "carbon fixation|fix\\w* carbon dioxide:6", "reduction of carbon dioxide:6"]),
    "5.9": ("Chloroplast structure", ["chloroplasts?:4", "grana|granum:6", "stroma:5", "thylakoid membranes?:5", "envelope:2", "lamellae:4"]),
    "5.10": ("Productivity: GPP, NPP and respiration", ["net primary productivity|NPP:8", "gross primary productivity|GPP:8", "primary productivity:6", "productivity:4", "kJ ?m-2|kJ m⁻²|g ?m-2:4"]),
    "5.11": ("Energy transfer between trophic levels", ["trophic levels?:6", "efficiency of (energy|biomass) transfer:8", "energy transfer:5", "food chains?:4", "food webs?:4", "biomass:3", "consumers?:3", "producers?:3", "percentage efficiency:5"]),
    "5.12": ("Evidence for climate change", ["climate change:4", "ice cores?:8", "pollen in peat bogs?|peat bogs?:8", "dendrochronology:9", "tree rings:7", "temperature records?:6", "evidence for (climate change|global warming):7"]),
    "5.13": ("Causes of climate change: greenhouse gases", ["greenhouse gas\\w*:6", "greenhouse effect:7", "anthropogenic:7", "methane:5", "carbon dioxide (levels|concentration):3", "global warming:4", "fossil fuels?:3"]),
    "5.14": ("Climate models and predictions", ["extrapolat\\w*:7", "models?:3", "predictions?:3", "future climate:5", "limitations of (the )?model:6"]),
    "5.15": ("Effects of climate change on organisms", ["rainfall patterns:7", "seasonal cycles:7", "changes in (the )?(distribution|range):5", "development and life cycles:6", "climate change:2", "migrat\\w*:3"]),
    "5.16": ("Temperature and enzyme activity; core practical: Q10", ["Q10|Q₁₀|temperature coefficient:9", "effect of temperature:4", "temperature on .{0,30}(rate|enzyme):5", "seedling growth|brine shrimp|hatching:6"]),
    "5.17": ("Evolution by mutation and natural selection", ["gene mutation:3", "change in (the )?allele frequenc\\w*:6", "evolution:3", "natural selection:3", "antibiotic resistance:2"]),
    "5.18": ("The scientific community and peer review", ["peer review:8", "scientific journals?:7", "scientific conferences?:7", "scientific community:7", "validat\\w*:3"]),
    "5.19": ("Isolation and speciation", ["speciation:8", "allopatric:9", "sympatric:9", "reproductive(ly)? isolat\\w*:7", "gene flow:7", "geographical(ly)? isolat\\w*:6", "isolation:3", "new species:3", "interbreed:3"]),
    "5.20": ("Controversial issues and evidence", ["controversial:7", "decision-?makers?:6", "bias:2", "vested interests?:7", "different (views|opinions):4"]),
    "5.21": ("Carbon cycle and reducing CO2", ["carbon cycle:7", "carbon sinks?:7", "carbon sequestration:7", "carbon neutral:6", "atmospheric (CO2|carbon dioxide):4", "decompos\\w*:1"]),
    "5.22": ("Reforestation, biofuels and sustainable resources", ["reforestation:8", "biofuels?:8", "sustainable resources?:6", "deforestation:4", "forest management:6", "bioethanol|biodiesel:7", "fossil fuels?:2"]),
    # Topic 6 Immunity, infection and forensics
    "6.1": ("Determining time of death", ["time of death:9", "rigor mortis:9", "forensic entomology:9", "body temperature:4", "decompos\\w*:4", "blowfl(y|ies)|larvae|maggots?:5", "after death:6", "corpse|dead body|body (was|is) found:5", "stage of succession:5"]),
    "6.2": ("Micro-organisms, decomposition and the carbon cycle", ["decompos\\w*:5", "decomposers?:6", "micro-?organisms?:3", "recycling of carbon:6", "carbon cycle:3", "saprotroph\\w*:6", "detritivores?:5"]),
    "6.3": ("DNA profiling", ["DNA profil\\w*:9", "genetic fingerprint\\w*:8", "short tandem repeats?|STRs?:7", "VNTRs?:7", "restriction enzymes?:3", "paternity|genetic relationships?:5", "bands?:2", "crime scene:4", "suspects?:5"]),
    "6.4": ("PCR and gel electrophoresis", ["PCR|polymerase chain reaction:8", "gel electrophoresis:8", "primers?:5", "Taq polymerase:7", "thermal cycler:6", "amplif\\w*:5", "agarose:6", "DNA fragments?:4", "electrophoresis:6", "anneal\\w*:4", "denatur\\w* .{0,20}(95|DNA):3"]),
    "6.5": ("Comparing bacteria and viruses", ["virus\\w*:4", "viral:3", "capsid:6", "envelope:3", "bacteria and viruses:7", "non-living:3", "lytic|lysogenic:6", "ribosomes?:1"]),
    "6.6": ("How TB and HIV cause disease", ["tuberculosis|\\bTB\\b:7", "Mycobacterium:7", "HIV:6", "AIDS:6", "reverse transcriptase:6", "helper T cells?|T helper cells?:3", "CD4:6", "tubercles?:6", "latent:3", "opportunistic infections?:6"]),
    "6.7": ("Non-specific responses to infection", ["non-specific:6", "inflammation:6", "inflammatory response:5", "lysozyme:7", "interferon:8", "phagocyt\\w*:6", "histamine:5", "neutrophils?:3", "fever:4", "vasodilation:2"]),
    "6.8": ("Antigens, antibodies and the immune response", ["antigens?:4", "antibod(y|ies):4", "plasma cells?:5", "macrophages?:4", "antigen-presenting cells?:7", "agglutinat\\w*:5", "immune response:3", "clonal selection:5"]),
    "6.9": ("B cells and T cells", ["B cells?:5", "T cells?:4", "T helper:6", "T killer:7", "memory cells?:5", "B effector:7", "T memory|B memory:7", "cytokines?:4", "cell-mediated:4", "humoral:4", "lymphocytes?:4"]),
    "6.10": ("One gene, many proteins: mRNA splicing", ["splic\\w*:8", "introns?:7", "exons?:7", "post-?transcriptional:8", "pre-mRNA|primary transcript:6", "more than one protein:6"]),
    "6.11": ("Pathogen entry and the body's barriers", ["barriers?:5", "skin:3", "stomach acid:6", "gut (and skin )?flora:7", "mucous membranes?:5", "routes .{0,10}(pathogens?|entry):6", "pathogens? (may )?enter\\w*:5"]),
    "6.12": ("Types of immunity", ["active immunity:7", "passive immunity:7", "natural(ly)? (acquired|active|passive)|artificial(ly)? (acquired|active|passive):7", "vaccin\\w*:6", "immunity:3", "herd immunity:6", "breast milk|placenta:3"]),
    "6.13": ("The evolutionary race between pathogens and hosts", ["evolutionary race:9", "arms race:8", "evasion|evade:6", "antigenic variation|antigenic drift|antigenic shift:7", "hide inside:4"]),
    "6.14": ("Antibiotics; core practical: antibiotics and bacterial growth", ["antibiotics?:4", "bacteriostatic:8", "bactericidal:8", "inhibit\\w* .{0,20}bacterial growth:5", "zones? of inhibition|clear zones?:4", "antibiotic discs?|multidiscs?:6", "penicillin:3"]),
    "6.15": ("Hospital-acquired infections and antibiotic resistance", ["hospital-?acquired:9", "MRSA:7", "C\\. difficile|Clostridium:7", "antibiotic resistan\\w*:6", "resistant bacteria:5", "codes of practice:7", "hand (washing|gel)|hygiene:4", "superbugs?:5"]),
    # Topic 7 Run for your life
    "7.1": ("Muscles, joints and movement", ["antagonistic:7", "extensors?|flexors?:6", "tendons?:5", "ligaments?:5", "joints?:3", "skeleton:3", "synovial:5", "bones?:2"]),
    "7.2": ("Sliding filament theory", ["sliding filament:9", "actin:6", "myosin:6", "troponin:7", "tropomyosin:7", "sarcomeres?:6", "cross-?bridges?:6", "myosin heads?:5", "calcium ions?:2", "sarcoplasmic reticulum:5", "Z lines?|I bands?|A bands?|H zones?:6", "myofibrils?:4", "contract\\w*:2"]),
    "7.3": ("Aerobic and anaerobic respiration; respirometers", ["aerobic respiration:5", "anaerobic respiration:5", "respiratory substrate:5", "respirometers?:7", "oxygen consumption|uptake of oxygen:4", "lactate|lactic acid:3", "respiration:2", "potassium hydroxide|soda lime:5"]),
    "7.4": ("Glycolysis", ["glycolysis:8", "pyruvate:5", "triose phosphate|GALP:4", "phosphorylation of (hexose|glucose):6", "net (gain|yield) of (two )?ATP:5", "reduced NAD|NADH:3"]),
    "7.5": ("Link reaction and Krebs cycle", ["Krebs cycle:8", "link reaction:8", "acetyl ?(CoA|coenzyme A):7", "oxaloacetate:7", "citrate:7", "decarboxylat\\w*:5", "dehydrogenat\\w*:5", "matrix:3"]),
    "7.6": ("Oxidative phosphorylation", ["oxidative phosphorylation:8", "electron transport chain:6", "chemiosmo\\w*:8", "ATP synthase:6", "proton gradient|H\\+ gradient:6", "inner mitochondrial membrane:5", "final electron acceptor:6", "cristae:5", "intermembrane space:5"]),
    "7.7": ("Lactate after exercise; core practical: rate of respiration", ["lactate:5", "lactic acid:5", "oxygen debt:7", "EPOC:8", "liver .{0,30}lactate|lactate .{0,30}liver:5", "rate of respiration:5", "respirometer:5", "methylene blue:5", "yeast:2"]),
    "7.8": ("Control of the heartbeat; ECGs", ["myogenic:8", "sinoatrial node|SAN|\\bSA node:7", "atrioventricular node|AVN|\\bAV node:7", "bundle of His:8", "Purkyne|Purkinje:8", "ECGs?|electrocardiogram\\w*:8", "QRS:7", "P wave|T wave:6", "arrhythmia|fibrillation|tachycardia|bradycardia:6"]),
    "7.9": ("Cardiac output and control of breathing and heart rate", ["cardiac output:8", "stroke volume:7", "heart rate:3", "ventilation rate:6", "tidal volume:6", "spirometer:8", "chemoreceptors?:5", "cardiovascular control cent\\w*|ventilation cent\\w*:7", "medulla:3", "breathing rate:5", "vital capacity:6", "oxygen consumption:3"]),
    "7.10": ("Muscle fibres: fast and slow twitch", ["fast twitch:8", "slow twitch:8", "muscle fibres?:5", "myoglobin:6", "sarcolemma:5", "T tubules?:5", "sarcoplasm:5"]),
    "7.11": ("Negative and positive feedback", ["negative feedback:7", "positive feedback:7", "feedback:3"]),
    "7.12": ("Homeostasis and thermoregulation during exercise", ["homeosta\\w*:6", "thermoregulat\\w*:7", "dynamic equilibrium:6", "hypothalamus:4", "body temperature:4", "sweat\\w*:4", "vasodilation|vasoconstriction:5", "core temperature:5", "shivering:4"]),
    "7.13": ("Too much and too little exercise", ["too much exercise|exercising too much:8", "wear and tear:7", "immune suppression|suppress\\w* .{0,20}immune:6", "too little exercise:7", "joints?:1", "athletes?:2"]),
    "7.14": ("Keyhole surgery and prostheses", ["keyhole surgery:9", "prosthes\\w*:8", "medical technology:6", "knee replacement|joint replacement:6", "cruciate ligament:6"]),
    "7.15": ("Performance-enhancing drugs: ethics", ["performance-?enhancing:9", "steroids?:4", "EPO|erythropoietin:7", "doping:7", "banned:4", "creatine:5"]),
    "7.16": ("Transcription factors and hormones", ["transcription factors?:7", "switched on|switched off|switch\\w* .{0,10}(on|off):4", "oestrogen|steroid hormones?:4", "peptide hormones?:5", "hormone[- ]receptor complex:6", "promoter:4", "gene expression:3"]),
    # Topic 8 Grey matter
    "8.1": ("Neurones, Schwann cells and myelination", ["neurones?:3", "sensory neurones?|motor neurones?|relay neurones?:6", "Schwann cells?:7", "myelin\\w*:6", "nodes? of Ranvier:6", "saltatory:7", "axons?:2", "dendrites?:4", "cell body:3"]),
    "8.2": ("Responses to stimuli: reflexes and the pupil", ["reflex\\w*:6", "pupil:6", "iris:5", "radial muscles?|circular muscles?:7", "stimulus:3", "effectors?:4", "dilat\\w*|constrict\\w*:3", "reflex arc:7"]),
    "8.3": ("Action potentials", ["action potentials?:7", "resting potential:7", "depolari[sz]\\w*:6", "repolari[sz]\\w*:6", "hyperpolari[sz]\\w*:6", "sodium ions?|Na\\+:4", "potassium ions?|K\\+:4", "voltage-?gated:6", "refractory period:7", "threshold:4", "sodium-?potassium pump:5", "mV|millivolts:3", "all-?or-?nothing:6"]),
    "8.4": ("Synapses", ["synap\\w*:6", "neurotransmitters?:6", "acetylcholine:6", "ACh:5", "presynaptic|postsynaptic:6", "synaptic cleft:7", "acetylcholinesterase:6", "summation:6", "excitatory|inhibitory:3", "vesicles?:2"]),
    "8.5": ("Rods, rhodopsin and the retina", ["rods?:5", "rhodopsin:9", "retina\\w*:5", "opsin|retinal:6", "bipolar cells?:6", "ganglion cells?:6", "cones?:3", "light-sensitive|photoreceptors?:5", "bleach\\w*:4"]),
    "8.6": ("Plant responses: phytochrome and IAA", ["phytochrome:9", "IAA|auxin:8", "Pr|Pfr:6", "phototropism:7", "far red|red light:5", "flowering:4", "photoperiod\\w*:5", "shoot tips?|coleoptiles?:5", "plant (growth substances?|hormones?):5"]),
    "8.7": ("Nervous and hormonal coordination", ["nervous and hormonal:8", "hormonal (control|coordination):6", "endocrine:4", "hormones?:2", "coordination:3", "adrenaline:3"]),
    "8.8": ("Regions of the brain", ["cerebral hemispheres?:7", "cerebrum:6", "cerebellum:7", "medulla oblongata:7", "hypothalamus:5", "frontal lobe|occipital lobe|temporal lobe|parietal lobe:6", "cortex:3", "brain:2"]),
    "8.9": ("Brain imaging: MRI, fMRI, PET and CT", ["fMRI:9", "MRI|magnetic resonance:8", "PET|positron emission:8", "CT scans?|computed tomography:8", "brain imaging|scans?:3", "tumours?:2"]),
    "8.10": ("The critical period for vision", ["critical period:9", "visual cortex:6", "visual development:6", "ocular dominance columns?:8", "one eye (closed|covered|sutured):6", "kittens?|monkeys?:3", "cataracts?:5"]),
    "8.11": ("Animal models in brain research", ["Hubel|Wiesel:9", "animal models?:7", "research (on|into) (the )?brain:4"]),
    "8.12": ("Ethics of animals in medical research", ["animals in (medical )?research:7", "ethic\\w*:3", "rights:3", "utilitarian\\w*:5", "moral\\w*:4", "animal testing:6"]),
    "8.13": ("Habituation; core practical: habituation", ["habituat\\w*:9", "snails?:5", "learn\\w*:3", "repeated (stimulus|stimuli):6", "tentacles?:5", "withdraw\\w*:3"]),
    "8.14": ("Brain chemicals: Parkinson's and depression", ["Parkinson\\w*:7", "dopamine:7", "serotonin:7", "depression:6", "imbalances? .{0,20}(brain chemicals|neurotransmitters):6"]),
    "8.15": ("Drugs and synapses: L-Dopa and MDMA", ["L-?Dopa:9", "MDMA|ecstasy:9", "drugs? .{0,20}synap\\w*:6", "reuptake:6", "agonists?|antagonists?:4", "receptors?:1", "drugs?:1"]),
    "8.16": ("Genome sequencing and personalised medicine", ["personalised medicine:9", "genome sequencing:6", "Human Genome Project:7", "pharmacogenomics:8", "genome projects?:5", "genetic profiles?:5"]),
    "8.17": ("Drugs from genetically modified organisms", ["genetically modified|GMOs?:5", "recombinant DNA:6", "restriction (endonuclease|enzyme)s?:6", "DNA ligase|ligase:5", "vectors?:4", "plasmids?:3", "insulin:2", "transgenic:6", "Agrobacterium:7", "pharming:8", "genetic engineering:5"]),
    "8.18": ("Risks and benefits of GMOs", ["risks? and benefits?:5", "GM crops?:7", "genetically modified (crops?|plants?|organisms?):4", "herbicide resistan\\w*:6", "Bt toxin|Bt crops?:7", "superweeds?:7"]),
    "8.19": ("Nature and nurture in brain development", ["nature and nurture:9", "nature versus nurture|nature v nurture:9", "twin studies:8", "newborns?:4", "cross-cultural:7", "brain damage|brain damaged:5", "nurture:5", "identical twins:3"]),
}

TOPIC_TITLES = {
    "1": "Lifestyle, health and risk", "2": "Genes and health", "3": "Voice of the genome",
    "4": "Biodiversity and natural resources", "5": "On the wild side", "6": "Immunity, infection and forensics",
    "7": "Run for your life", "8": "Grey matter",
}

PAPER_TOPICS = {
    "8BN0/1": ["1", "2"], "8BN0/2": ["3", "4"],
    "9BN0/1": ["1", "2", "3", "4", "5", "6"], "9BN0/2": ["1", "2", "3", "4", "7", "8"],
    "9BN0/3": ["1", "2", "3", "4", "5", "6", "7", "8"],
}

TOPICS = {code: terms for code, (_, terms) in STATEMENTS.items()}


def spec_nodes():
    """The bank outline's statements for questionBankSpecData."""
    out = {}
    for topic, title in TOPIC_TITLES.items():
        out[title.lower().replace(",", "")] = [{"code": code, "title": t}
                                               for code, (t, _) in STATEMENTS.items() if code.split(".")[0] == topic]
    return out


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)

# The sample Paper 3 scheme prints its 6(f) label in the page's top margin, where running
# headers are skipped, so the row was read as more of 6(e).
SCHEME_REGIONS = {
    ("9BN0/3", "Sample assessment papers", "6(e)"): [(14, 243.8, 547.5)],
    ("9BN0/3", "Sample assessment papers", "6(f)"): [(15, 20.5, 218.6)],
}
