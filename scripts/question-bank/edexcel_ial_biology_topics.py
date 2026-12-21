"""Pearson Edexcel International AS and A Level Biology (YBI11/XBI11, units WBI11-WBI16),
specification statements as the bank's outline numbers them ("1.1" ... "8.22", the
specification's own numbers), each with a short learner-facing title and the words that file a
question under it. Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths).
Topic tags are ElevateU's estimates, not Pearson's.

Unit 1 assesses topics 1-2, Unit 2 topics 3-4 and Unit 3 (practical skills) topics 1-4.
Unit 4 assesses topics 5-6, Unit 5 topics 7-8 and Unit 6 (practical skills) all eight.
"""
import json
import sys

STATEMENTS = {
    # Topic 1 Molecules, transport and health
    "1.1": ("Water as a solvent in transport", ["dipole:6", "polar:4", "solvent:5", "hydrogen bonds?:2", "water molecules?:2", "δ[+-]|delta (positive|negative):5"]),
    "1.2": ("Carbohydrates: mono-, di- and polysaccharides", ["monosaccharides?:6", "disaccharides?:6", "polysaccharides?:5", "glycogen:4", "starch:3", "amylose:5", "amylopectin:5", "α-glucose|alpha glucose:4", "carbohydrates?:3", "compact:2", "insoluble:2", "branch\\w*:2"]),
    "1.3": ("Core practical 1: reducing sugars and starch", ["Benedict'?s:9", "reducing sugars?:7", "iodine( solution)?:6", "colour standards?:8", "semi-?quantitative:8", "brick red|orange-red:5", "blue-black:5"]),
    "1.4": ("Glycosidic bonds: condensation and hydrolysis", ["glycosidic:7", "condensation:5", "hydroly\\w*:5", "sucrose|lactose|maltose:4", "galactose|fructose:3", "1,4|1-4|1,6|1-6:4"]),
    "1.5": ("Triglycerides and fatty acids", ["triglycerides?:7", "ester bonds?:6", "glycerol:5", "fatty acids?:4", "saturated:5", "unsaturated:5", "lipids?:3", "double bonds?:3"]),
    "1.6": ("Why animals need a heart and circulation", ["mass transport:7", "limitations? of diffusion:6", "circulatory system:4", "circulation:3", "double circulation:7", "single circulation:7", "open circulat\\w*:6", "closed circulat\\w*:6"]),
    "1.7": ("Blood vessels: structure and function", ["arter(y|ies):4", "veins?:4", "capillar(y|ies):4", "elastic (fibres|tissue):5", "smooth muscle:3", "lumen:4", "valves? in veins:5", "endothelium:2", "blood vessels?:4", "collagen:2"]),
    "1.8": ("The cardiac cycle and the heart", ["cardiac cycle:8", "atrial systole:8", "ventricular systole:8", "diastole:6", "systole:5", "atri(um|a):4", "ventricles?:4", "atrioventricular valves?:6", "semilunar valves?:6", "aorta:3", "pressure in the (left )?(ventricle|atrium|aorta):6", "heart:2", "pressure changes:3", "dissect\\w*:2"]),
    "1.9": ("Haemoglobin and oxygen dissociation", ["haemoglobin:6", "oxygen dissociation:9", "dissociation curve:8", "Bohr (effect|shift):9", "fetal haemoglobin:9", "affinity for oxygen|oxygen affinity:7", "oxyhaemoglobin:6", "saturat\\w*:3", "partial pressure:4", "carbaminohaemoglobin|hydrogencarbonate:6"]),
    "1.10": ("Atherosclerosis", ["atherosclero\\w*:9", "atheroma:8", "plaques?:5", "endothelial (damage|dysfunction):7", "inflammatory response:3", "narrowing of (the )?arter\\w*:5"]),
    "1.11": ("Blood clotting", ["clot\\w*:6", "thromboplastin:9", "prothrombin:9", "thrombin:8", "fibrinogen:9", "fibrin:7", "platelets?:5", "thrombosis|thrombus:6", "calcium ions:2", "vitamin K:4"]),
    "1.12": ("Risk factors for cardiovascular disease", ["cardiovascular disease|CVD:5", "coronary heart disease|CHD:5", "risk factors?:5", "high blood pressure|hypertension:4", "smok\\w*:4", "inactivity:4", "stroke:3", "myocardial infarction|heart attack:4", "gender:2", "age:1"]),
    "1.13": ("Dietary antioxidants and CVD", ["antioxidants?:9", "free radicals?:7", "vitamin E:5", "flavonoids?|polyphenols?:6", "fruit and vegetables:3"]),
    "1.14": ("Core practical 2: vitamin C", ["vitamin C:8", "DCPIP:9", "ascorbic acid:7", "juice:3", "titrat\\w*:2", "decolouri[sz]\\w*:5"]),
    "1.15": ("Analysing health data: correlation and causation", ["correlation:6", "causal|causation:7", "mortality:5", "incidence:4", "illness:2", "health risks?:5", "risk of (death|dying|developing):4", "per 100 ?000:4", "conflicting evidence:6"]),
    "1.16": ("Designing studies of health risk", ["sample size:6", "sample selection:6", "study design:6", "control group:3", "matched:4", "cohort:5", "case-?control:6", "valid\\w*:2", "reliab\\w*:2", "bias:4", "volunteers?:2", "participants:3"]),
    "1.17": ("Perceptions of risk", ["percei\\w* risk:9", "perception:6", "actual risk:7", "overestimat\\w*|underestimat\\w*:6"]),
    "1.18": ("Cholesterol, lipoproteins and CVD", ["cholesterol:6", "lipoproteins?:7", "HDLs?|high-density:7", "LDLs?|low-density:7", "blood cholesterol:5"]),
    "1.19": ("Diet, BMI and reducing risk", ["body mass index|BMI:8", "waist-?to-?hip:8", "obes\\w*:5", "reduc\\w* (the|their )?risk:3", "lifestyle:3", "diet:2", "energy (intake|budget):4"]),
    "1.20": ("Treatments for CVD", ["antihypertensives?:8", "statins?:8", "anticoagulants?:8", "platelet inhibitor\\w*:8", "aspirin:5", "warfarin:6", "side effects?:3", "treatments? for (CVD|cardiovascular)\\w*:6", "drugs?:1"]),
    # Topic 2 Membranes, proteins, DNA and gene expression
    "2.1": ("Gas exchange surfaces and Fick's law", ["gas exchange:5", "Fick'?s law:9", "alveol\\w*:5", "surface area to volume:5", "diffusion distance:5", "concentration gradient:3", "thin:2", "lungs?:3"]),
    "2.2": ("Cell membranes and the fluid mosaic model", ["fluid mosaic:8", "phospholipid bilayer:6", "phospholipids?:4", "cell (surface )?membranes?:3", "glycoproteins?|glycolipids?:4", "cholesterol:1", "hydrophobic|hydrophilic:3"]),
    "2.3": ("Core practical 3: membrane permeability", ["membrane permeability:7", "beetroot:8", "betalain|pigment:4", "colorimet\\w*:4", "absorbance:3", "alcohol|ethanol:4", "leak\\w*:2"]),
    "2.4": ("Osmosis and water potential", ["osmosis:7", "water potential:5", "free water molecules:6", "partially permeable:4", "solute concentration:3", "plasmolys\\w*:5", "sucrose solutions?:3", "percentage change in mass:4"]),
    "2.5": ("Passive and active transport, endo- and exocytosis", ["facilitated diffusion:7", "active transport:7", "endocytosis:7", "exocytosis:7", "channel proteins?:5", "carrier proteins?:5", "passive transport:5", "ATP:1", "diffusion:2", "against (a|the) concentration gradient:4"]),
    "2.6": ("Amino acids and protein structure", ["amino acids?:3", "peptide bonds?:6", "polypeptides?:3", "primary structure:6", "secondary structure:6", "tertiary structure:6", "quaternary structure:6", "globular:6", "fibrous:6", "collagen:4", "R groups?:4", "disulfide|disulphide:5", "ionic bonds?:3", "α-helix|alpha helix|β-pleated|beta pleated:6"]),
    "2.7": ("Enzymes and activation energy", ["enzymes?:3", "active sites?:6", "activation energy:7", "enzyme-substrate complex:7", "specific\\w*:2", "induced fit:6", "lock and key:6", "catalys\\w*:3", "intracellular|extracellular:3", "denatur\\w*:3"]),
    "2.8": ("Core practical 4: factors affecting enzyme activity", ["initial rate:7", "rate of (the )?reaction:3", "substrate concentration:5", "enzyme concentration:5", "optimum (temperature|pH):4", "pH:2", "trypsin|catalase|amylase:3", "protease:3"]),
    "2.9": ("Nucleotides and the structure of DNA and RNA", ["nucleotides?:5", "mononucleotides?:6", "deoxyribose:5", "ribose:4", "phosphodiester:7", "complementary base pair\\w*:5", "double helix:5", "adenine|thymine|guanine|cytosine|uracil:2", "hydrogen bonds between (the )?bases:5", "purines?|pyrimidines?:4", "polynucleotides?:5"]),
    "2.10": ("DNA replication and Meselson and Stahl", ["replicat\\w*:4", "semi-?conservative:9", "conservative:4", "DNA polymerase:7", "DNA helicase|helicase:6", "Meselson:9", "Stahl:6", "15N|14N|heavy nitrogen|nitrogen-15:7", "dispersive:8"]),
    "2.11": ("The genetic code", ["genetic code:7", "triplet code:6", "degenerate:8", "non-?overlapping:8", "triplets?:3", "codons?:2"]),
    "2.12": ("Genes code for polypeptides", ["sequence of (bases|amino acids):3", "codes? for:2", "a gene is:6"]),
    "2.13": ("Protein synthesis: transcription and translation", ["transcription:6", "translation:6", "RNA polymerase:7", "messenger RNA|mRNA:5", "transfer RNA|tRNA:6", "ribosomes?:3", "codons?:3", "anticodons?:7", "template strand:4", "sense strand|antisense:5", "start codon|stop codon:6", "protein synthesis:6"]),
    "2.14": ("Mutations", ["mutations?:5", "substitution:5", "insertion:5", "deletion:5", "frame ?shift:6", "silent mutation|neutral:3", "cancer:2", "genetic disorders?:2"]),
    "2.15": ("Genetic terms and patterns of inheritance", ["genotypes?:3", "phenotypes?:3", "alleles?:2", "recessive:4", "dominant:4", "codominan\\w*:6", "homozygo\\w*:5", "heterozygo\\w*:5", "monohybrid:7", "dihybrid:7", "sex-?linked|sex linkage:7", "pedigree:7", "punnett|genetic diagram:5", "offspring:2", "ratio:2", "X chromosome|Y chromosome:3", "carriers?:1"]),
    "2.16": ("Cystic fibrosis", ["cystic fibrosis|CF\\b:8", "CFTR:9", "chloride ions?:5", "mucus:6", "sticky:4", "pancrea\\w*:3", "sperm duct|vas deferens:4"]),
    "2.17": ("Genetic screening", ["genetic screening:8", "amniocentesis:9", "chorionic villus sampling|CVS\\b:9", "pre-?implantation genetic diagnosis|PGD:9", "prenatal testing:8", "carriers?:3", "termination:4", "false positive|false negative:4"]),
    "2.18": ("Ethics of genetic screening", ["ethic\\w*:4", "moral:4", "religious:4", "social issues?:4", "screening:3"]),
    # Topic 3 Cell structure, reproduction and development
    "3.1": ("Cells as the basic unit of life", ["all living organisms:4", "cell theory:7", "common features:5"]),
    "3.2": ("Tissues, organs and organ systems", ["tissues?:3", "organs?:2", "organ systems?:6", "levels? of organi[sz]ation:6", "multicellular:2"]),
    "3.3": ("Eukaryotic cell ultrastructure", ["ultrastructure:5", "organelles?:4", "nucleolus:6", "nucleus:2", "endoplasmic reticulum|rER|sER:5", "mitochondri(a|on):3", "centrioles?:7", "lysosomes?:7", "Golgi( apparatus| body)?:5", "ribosomes?:2", "eukaryot\\w*:3", "nuclear envelope|nuclear pores?:5"]),
    "3.4": ("rER and Golgi in protein transport", ["rough endoplasmic reticulum|rER:6", "Golgi( apparatus| body)?:6", "vesicles?:4", "extracellular enzymes?:6", "secret\\w*:4", "protein transport|transport of proteins:5", "modif\\w*:2"]),
    "3.5": ("Prokaryotic cell ultrastructure", ["prokaryot\\w*:7", "capsule:6", "plasmids?:4", "flagell(um|a):6", "pili|pilus:7", "circular DNA:6", "bacterial cells?:3", "cell wall:2", "70S:5"]),
    "3.6": ("Recognising organelles in electron micrographs", ["electron micrographs?:6", "EM images?|electron microscope images?:6", "identify (the )?(organelles?|structures?) (labelled|shown):4"]),
    "3.7": ("Magnification, resolution and staining", ["magnification:6", "resolution:6", "resolving power:6", "electron microscop\\w*:4", "light microscop\\w*:3", "stain\\w*:4", "actual size:5", "image size:4"]),
    "3.8": ("Core practical 5: microscopy and graticules", ["graticule:9", "eyepiece:6", "stage micrometer:9", "calibrat\\w*:4", "labelled drawings?:4", "scale bar:4"]),
    "3.9": ("Loci and gene linkage", ["locus|loci:7", "linkage|linked genes:7", "autosomal linkage:8", "same chromosome:5"]),
    "3.10": ("Meiosis and genetic variation", ["meiosis:7", "independent assortment:8", "crossing over:8", "chiasma(ta)?:8", "homologous (pairs|chromosomes):4", "non-identical gametes:6", "haploid:3", "metaphase I:6", "genetic variation:3"]),
    "3.11": ("Specialised mammalian gametes", ["acrosome:6", "zona pellucida:7", "sperm cells?|spermatozoa:4", "egg cells?|ovum|oocyte:4", "gametes?:2", "follicle cells:4"]),
    "3.12": ("Fertilisation in mammals", ["acrosome reaction:9", "cortical reaction:9", "cortical granules:8", "fertilis\\w*:4", "fusion of (the )?nuclei:4", "polyspermy:7"]),
    "3.13": ("Fertilisation in flowering plants", ["pollen tubes?:9", "double fertilis\\w*:9", "endosperm:7", "polar nuclei:8", "micropyle:7", "ovule:5", "pollen grains?:5", "stigma:4", "style:2", "embryo sac:6", "tube nucleus|generative nucleus|male nuclei:7"]),
    "3.14": ("Mitosis and the cell cycle", ["mitosis:6", "cell cycle:7", "interphase:6", "prophase|metaphase|anaphase|telophase:4", "cytokinesis:6", "genetically identical:5", "asexual reproduction:4", "spindle:3", "chromatids?:2", "G1|G2|S phase:4"]),
    "3.15": ("Core practical 6: root tip squash", ["root tips?:8", "squash:8", "hydrochloric acid:4", "toluidine blue|acetic orcein|stain:3", "meristem:4", "onion|garlic:3"]),
    "3.16": ("Calculating mitotic index", ["mitotic index|mitotic indices:10", "cells in mitosis|undergoing mitosis:4"]),
    "3.17": ("Stem cells", ["stem cells?:7", "totipotent:8", "pluripotent:8", "multipotent:6", "morula:8", "blastocyst:7", "embryonic stem:6", "regulatory authorities|ethics committee:4"]),
    "3.18": ("Cell specialisation by differential gene expression", ["differential gene expression:9", "specialis\\w*:3", "differentiat\\w*:5", "active mRNA:6", "genes? (are )?(switched|turned) (on|off):4"]),
    "3.19": ("Post-transcriptional changes: splicing", ["post-transcriptional:8", "splic\\w*:8", "introns?:7", "exons?:7", "pre-?mRNA:7", "more than one protein:5"]),
    "3.20": ("Genotype, environment and epigenetics", ["epigene\\w*:8", "methylat\\w*:7", "histone:7", "acetylat\\w*:6", "genotype and (the )?environment:6", "environment\\w*:2", "chromatin:4"]),
    "3.21": ("Multiple alleles and polygenic inheritance", ["polygenic:9", "multiple alleles:8", "continuous variation:7", "discontinuous variation:6", "normal distribution:3", "many genes:5"]),
    # Topic 4 Plant structure and function, biodiversity and conservation
    "4.1": ("Plant cell ultrastructure", ["chloroplasts?:3", "amyloplasts?:7", "tonoplast:7", "plasmodesmata:7", "middle lamella:7", "pits:4", "vacuole:4", "cell wall:3", "plant cells?:3"]),
    "4.2": ("Recognising plant organelles in electron micrographs", ["electron micrographs?:5", "EM images?:5"]),
    "4.3": ("Starch and cellulose", ["cellulose:6", "β-glucose|beta glucose:7", "microfibrils?:6", "starch:3", "hydrogen bonds?:2", "1,4|1-4:2"]),
    "4.4": ("Plant cell walls and plant fibres", ["secondary thickening:7", "lignin:6", "microfibrils?:4", "plant fibres?:5", "cellulose:2", "tensile:3"]),
    "4.5": ("Sclerenchyma, xylem and phloem", ["sclerenchyma:8", "xylem:5", "phloem:5", "vascular bundles?:6", "translocation:5", "sieve tubes?:6", "companion cells?:6", "mineral ions:3", "stem:2"]),
    "4.6": ("Core practical 7: plant tissues under the microscope", ["transverse sections?:7", "plan diagrams?:8", "stem|root|leaf:1", "identify sclerenchyma|identify xylem:5"]),
    "4.7": ("Plant fibres, starch and sustainability", ["sustainab\\w*:6", "bioplastics?|plant-based plastics?:8", "oil-based plastics?:8", "renewable:4", "biodegradable:6", "plant fibres?:3"]),
    "4.8": ("Water and mineral ions in plants", ["nitrates?:5", "magnesium( ions)?:6", "calcium( ions)?:4", "mineral deficienc\\w*:9", "deficien\\w*:4", "chlorophyll:2", "inorganic ions:5"]),
    "4.9": ("Core practical 8: tensile strength of plant fibres", ["tensile strength:10", "masses? (were )?added:4", "breaks?:2", "fibres?:2"]),
    "4.10": ("Conditions for bacterial growth", ["bacterial growth:6", "nutrient (agar|broth):5", "optimum temperature:3", "conditions (required|needed) for (the )?growth:6"]),
    "4.11": ("Plants as a source of medicines", ["antimicrobial:5", "therapeutic:6", "plant extracts?:6", "medicinal plants?|plant-derived:6"]),
    "4.12": ("Core practical 9: antimicrobial properties of plants", ["aseptic:7", "agar plates?:5", "zones? of inhibition|clear zones?:8", "inhibition:4", "garlic|mint:5", "Petri dish:4", "flame|Bunsen:3", "paper discs?|filter paper:4"]),
    "4.13": ("Drug testing", ["drug testing|drug trials?:7", "Withering:9", "digitalis:9", "double[- ]blind:8", "placebo:7", "phase (1|2|3|I|II|III):7", "three-phased:8", "clinical trials?:6"]),
    "4.14": ("Classification and the species concept", ["classification:6", "species concept:8", "domains?:5", "three-domain:8", "kingdoms?:4", "taxonom\\w*:5", "phylogen\\w*:5", "binomial:5", "genus:3", "peer review:5", "molecular phylogeny|DNA sequencing:4", "eukarya|archaea:6"]),
    "4.15": ("Biodiversity threatened by human activity", ["human activit\\w*:4", "threat\\w*:3", "extinct\\w*:4", "habitat (loss|destruction):5", "deforestation:4"]),
    "4.16": ("Biodiversity and endemism", ["biodiversity:4", "endemi\\w*:9"]),
    "4.17": ("Measuring biodiversity: species richness and heterozygosity", ["species richness:7", "heterozygosity( index)?:9", "genetic diversity:5"]),
    "4.18": ("Index of diversity", ["index of diversity|diversity index:9", "Σn ?\\(n ?- ?1\\)|N ?\\(N ?- ?1\\):8"]),
    "4.19": ("Niche and adaptations", ["niches?:6", "adaptations?:4", "behavioural:4", "anatomical:5", "physiological:4", "adapted:3"]),
    "4.20": ("Hardy-Weinberg and natural selection", ["Hardy[- ]Weinberg:10", "allele frequenc\\w*:6", "p ?\\+ ?q|p2|q2:5", "natural selection:4", "genetic drift:6", "founder effect:5", "selection pressure:4"]),
    "4.21": ("Zoos, seed banks and conservation", ["zoos?:7", "seed banks?:9", "captive breeding:8", "reintroduc\\w*:7", "conservation:5", "endangered:5", "studbook:7"]),
    # Topic 5 Energy flow, ecosystems and the environment
    "5.1": ("Photosynthesis overview", ["photosynthesis:4", "splitting? (of )?water|split(s)? (apart )?(the )?water:4", "light energy:3", "fuel:2"]),
    "5.2": ("ATP and photophosphorylation", ["photophosphorylation:7", "ATP:3", "ADP:3", "hydrolysis of ATP:6", "immediate (supply|source) of energy:6", "inorganic phosphate|Pi\\b:3"]),
    "5.3": ("Light-dependent reactions", ["light-dependent:8", "photosystems?|PSI|PSII:7", "photolysis:8", "excited electrons?|excit\\w*:4", "chlorophyll:3", "NADP:5", "electron (transport|carrier)s?:3", "cyclic:5", "non-cyclic:6", "thylakoids?:4"]),
    "5.4": ("Light-independent reactions: the Calvin cycle", ["light-independent:8", "Calvin cycle:9", "RuBP|ribulose bisphosphate:8", "RUBISCO|rubisco:8", "GP\\b|glycerate 3-phosphate:7", "GALP|glyceraldehyde 3-phosphate:7", "carbon fixation:7", "stroma:4", "reduced NADP:4"]),
    "5.5": ("Chloroplast structure", ["chloroplasts?:5", "grana|granum:7", "thylakoids?:4", "stroma:4", "lamella\\w*:3"]),
    "5.6": ("Absorption and action spectra", ["absorption spectr\\w*:9", "action spectr\\w*:9", "wavelengths?:4", "accessory pigments?:6"]),
    "5.7": ("Chromatography of chloroplast pigments", ["chromatograph\\w*:8", "Rf values?:9", "solvent front:8", "pigments?:3", "carotene|xanthophyll|chlorophyll [ab]:6"]),
    "5.8": ("Core practical 10: rate of photosynthesis", ["rate of photosynthesis:7", "light intensity:5", "aquatic plant|pondweed|Elodea|Cabomba:7", "oxygen (bubbles|production)|bubbles:5", "hydrogencarbonate:4", "lamp:3", "distance from (the )?(lamp|light):5", "limiting factors?:5"]),
    "5.9": ("Productivity: GPP and NPP", ["gross primary productivity|GPP:9", "net primary productivity|NPP:9", "productivity:5", "plant respiration:3"]),
    "5.10": ("Efficiency of energy transfer", ["trophic levels?:6", "efficiency of (energy|biomass) transfer:8", "energy transfer:5", "food chains?:4", "food webs?:4", "biomass:3", "percentage efficiency:5", "primary consumers?|secondary consumers?:4", "producers?:2"]),
    "5.11": ("Populations, communities, habitats and ecosystems", ["population:3", "community:4", "habitat:3", "ecosystem:4"]),
    "5.12": ("Biotic and abiotic factors", ["biotic:5", "abiotic:6", "distribution and abundance:5", "predation|competition:4", "density-?(in)?dependent:6"]),
    "5.13": ("Niche, distribution and abundance", ["niches?:7", "distribution:2", "abundance:2"]),
    "5.14": ("Core practical 11: ecology fieldwork", ["quadrats?:8", "transects?:8", "percentage cover:7", "random\\w* sampl\\w*:5", "systematic sampl\\w*:5", "light meter|anemometer:5", "kick sampl\\w*:7", "capture-?recapture|mark-?release:7"]),
    "5.15": ("Succession", ["succession:8", "climax community:9", "pioneer species:8", "colonis\\w*:5", "seral stages?:8", "deflected succession:9"]),
    "5.16": ("Evidence for climate change", ["climate change:4", "dendrochronology:9", "pollen (in peat|records|grains)|peat bogs?:8", "ice cores?:8", "temperature records:6", "tree rings?:7", "carbon dioxide (levels|concentration):3"]),
    "5.17": ("Anthropogenic climate change and greenhouse gases", ["anthropogenic:8", "greenhouse (gases|effect):7", "methane:4", "fossil fuels?:4", "global warming:5", "infrared|long-?wave radiation:4"]),
    "5.18": ("The carbon cycle and reducing atmospheric CO2", ["carbon cycle:8", "carbon sinks?:7", "carbon (dioxide )?(capture|sequestration):7", "reduc\\w* (atmospheric )?(levels of )?carbon dioxide:5", "carbon neutral:6"]),
    "5.19": ("Extrapolation and climate models", ["extrapolat\\w*:7", "models? (of|for) (future )?climate:8", "predictions?:3", "limitations:2"]),
    "5.20": ("Effects of climate change on organisms", ["rainfall patterns?:6", "seasonal cycles?:6", "distribution of species|species distribution:5", "life ?cycles?:4", "migrat\\w*:3", "flowering time|bud burst:5"]),
    "5.21": ("Temperature, enzymes and Q10", ["Q10|Q ?10:10", "temperature coefficient:9", "rate of enzyme activity:5", "denatur\\w*:3"]),
    "5.22": ("Core practical 12: temperature and development", ["brine shrimp:9", "hatch(ing)? rates?:8", "seedling growth:8", "development of organisms:5"]),
    "5.23": ("Evolution by natural selection", ["evolution:5", "natural selection:6", "selection pressure:5", "change in allele frequenc\\w*:6", "advantageous (allele|mutation)s?:5", "survive and reproduce:5", "antibiotic resistance:2"]),
    "5.24": ("Isolation and speciation", ["speciation:8", "allopatric:9", "sympatric:9", "reproductive isolation|reproductively isolated:8", "gene flow:6", "geographical(ly)? (isolation|isolated|barrier):6", "new species:5", "interbreed:4"]),
    "5.25": ("Controversy and scientific conclusions", ["controvers\\w*:7", "peer review:5", "scientific community:5", "conflicting:3", "vested interest\\w*|funding:4"]),
    "5.26": ("Reforestation, biofuels and sustainable resources", ["reforestation:8", "biofuels?:8", "sustainab\\w*:5", "carbon neutral:4", "renewable:3"]),
    # Topic 6 Microbiology, immunity and forensics
    "6.1": ("Culturing microorganisms with aseptic technique", ["aseptic:7", "cultur\\w*:4", "inoculat\\w*:6", "nutrient (agar|broth):5", "steril\\w*:5", "contaminat\\w*:4", "Bunsen|flame:3"]),
    "6.2": ("Measuring microbial growth", ["cell counts?:6", "dilution plating:9", "serial dilution:7", "turbidity:8", "haemocytometer:9", "colon(y|ies):4", "optical method:6", "colorimet\\w*:3", "dry mass:3"]),
    "6.3": ("Bacterial growth curves", ["growth curve:7", "lag phase:9", "exponential phase|log phase:9", "stationary phase:9", "death phase|decline phase:9", "growth rate constant:9", "generation time:6", "ln N|log10:4"]),
    "6.4": ("Core practical 13: growth in liquid culture", ["liquid culture:9", "broth:4", "absorbance:3", "turbidity:3"]),
    "6.5": ("Bacteria and viruses compared", ["viruses?:4", "capsid:8", "envelope:5", "Ebola:8", "tobacco mosaic virus|TMV:9", "HIV:3", "lambda phage|bacteriophage|phage:7", "lytic:7", "lysogenic|latency:7", "reverse transcriptase:6", "retrovirus:6"]),
    "6.6": ("TB and HIV infection", ["tuberculosis|TB\\b:8", "Mycobacterium:8", "HIV:6", "AIDS:7", "T helper cells?:3", "opportunistic infections?:6", "tubercles?:7", "granuloma:7"]),
    "6.7": ("Routes of entry and barriers to infection", ["routes? (of entry|pathogens)|enter(ing)? the body:6", "skin flora|gut flora:8", "stomach acid:7", "barriers?:5", "skin:2", "mucous membranes?:4"]),
    "6.8": ("Non-specific responses", ["non-?specific:7", "inflammation:7", "lysozyme:8", "interferon:9", "phagocyt\\w*:6", "histamine:6", "neutrophils?:5", "fever:4"]),
    "6.9": ("Antigens, antibodies and antigen presentation", ["antigens?:4", "antibod(y|ies):4", "plasma cells?:6", "macrophages?:5", "antigen-?presenting cells?:8", "variable regions?:6", "agglutinat\\w*:5", "opsonin\\w*:5"]),
    "6.10": ("B cells and T cells", ["B cells?|B lymphocytes?:5", "T cells?|T lymphocytes?:5", "T helper:7", "T killer|cytotoxic:7", "memory cells?:6", "B effector|effector cells?:7", "cytokines?|interleukins?:5", "clonal (selection|expansion):6", "cell-mediated|humoral:6"]),
    "6.11": ("Types of immunity", ["natural (active|passive)|artificial (active|passive):9", "active immunity:7", "passive immunity:7", "vaccin\\w*:6", "immunity:3", "breast milk|placenta:3", "herd immunity:5"]),
    "6.12": ("Evolutionary race between pathogens and hosts", ["evolutionary race:10", "evasion mechanisms?:8", "evad\\w*:5", "antigenic (variation|drift|shift):7", "within (macrophages|phagocytes):4"]),
    "6.13": ("Bacteriostatic and bactericidal antibiotics", ["bacteriostatic:9", "bactericidal:9", "antibiotics?:4", "penicillin:4", "inhibit\\w* (cell wall|protein synthesis):4"]),
    "6.14": ("Core practical 14: effect of antibiotics", ["antibiotic discs?|multodisc|mast ring:8", "zones? of inhibition|clear zones?:6", "lawn:5", "agar plates?:3"]),
    "6.15": ("Hospital-acquired infections and antibiotic resistance", ["hospital-acquired:9", "HAIs?:8", "MRSA:8", "C\\.? ?difficile:8", "antibiotic resistan\\w*:6", "codes of practice:7", "hand ?washing|hand hygiene:6", "infection (prevention|control):6", "prescri\\w*:3"]),
    "6.16": ("Decomposers and the carbon cycle", ["decompos\\w*:5", "decomposers?:6", "saprotrophs?|saprobionts?:6", "recycling of carbon|carbon recycling:6", "detritivores?:5"]),
    "6.17": ("PCR", ["polymerase chain reaction|PCR:9", "Taq polymerase:8", "primers?:6", "denatur\\w*:2", "anneal\\w*:6", "thermocycler:7", "amplif\\w*:5", "72 ?°C|95 ?°C:4"]),
    "6.18": ("Gel electrophoresis", ["gel electrophoresis|electrophoresis:9", "agarose:6", "DNA fragments?:4", "bands?:3", "wells?:2", "negative(ly)? charged:3"]),
    "6.19": ("DNA profiling", ["DNA profil\\w*|genetic fingerprint\\w*|DNA fingerprint\\w*:9", "short tandem repeats?|STRs?:7", "variable number tandem|VNTRs?:7", "paternity:6", "suspect:5", "forensic:3"]),
    "6.20": ("Time of death", ["time of death:10", "rigor mortis:9", "forensic entomology:9", "body temperature:4", "decomposition:4", "blowfl\\w*|maggots?|larvae:5", "algor mortis:9"]),
    # Topic 7 Respiration, muscles and the internal environment
    "7.1": ("Aerobic respiration overview", ["cellular respiration:5", "aerobic respiration:5", "respiration:2", "respiratory substrate:5", "ATP:1"]),
    "7.2": ("Glycolysis", ["glycolysis:8", "pyruvate:5", "triose phosphate|GALP:4", "phosphorylat\\w* (of )?(glucose|hexoses?):5", "substrate-? ?level phosphorylation:4", "reduced (NAD|coenzyme)|NADH:3", "lactate:3", "anaerobic respiration:4", "ethanol:3"]),
    "7.3": ("Link reaction and Krebs cycle", ["Krebs cycle:8", "link reaction:8", "acetyl ?(CoA|coenzyme A):7", "oxaloacetate:7", "citrate:6", "decarboxylat\\w*:5", "dehydrogenat\\w*:5", "matrix:3", "FAD:4"]),
    "7.4": ("Oxidative phosphorylation and chemiosmosis", ["oxidative phosphorylation:8", "electron transport chain:7", "chemiosmo\\w*:8", "ATP synthase:7", "cristae:5", "proton gradient|hydrogen ion gradient|H\\+ ions?:5", "final electron acceptor:6", "inner (mitochondrial )?membrane:3"]),
    "7.5": ("Lactate after anaerobic respiration", ["lactate:6", "lactic acid:6", "oxygen debt:8", "liver:2", "converted (back )?(to|into) (pyruvate|glucose|glycogen):5"]),
    "7.6": ("Respiratory quotient", ["respiratory quotient|RQ\\b:10", "carbon dioxide produced.{0,30}oxygen (used|consumed):6"]),
    "7.7": ("Core practical 15: redox indicator in yeast", ["redox indicator:9", "artificial hydrogen (carrier|acceptor):9", "methylene blue|TTC|DCPIP:7", "yeast:4", "decolouri[sz]\\w*:4", "colour change:2"]),
    "7.8": ("Core practical 16: respirometer", ["respirometers?:9", "soda lime|potassium hydroxide:7", "capillary tube:5", "manometer|coloured liquid:5", "germinating seeds:5", "woodlice|maggots|invertebrates:3"]),
    "7.9": ("Muscles, joints and movement", ["antagonistic:8", "extensors?|flexors?:8", "tendons?:6", "ligaments?:6", "joints?:4", "skeleton:3", "synovial:6", "cartilage:3"]),
    "7.10": ("Muscle fibre structure and fast and slow twitch fibres", ["slow twitch|fast twitch:9", "myofibrils?:6", "sarcomeres?:5", "sarcoplasmic reticulum:5", "myoglobin:6", "muscle fibres?:4", "sarcolemma|T tubules?:5"]),
    "7.11": ("Sliding filament theory", ["sliding filament:9", "actin:5", "myosin:5", "troponin:8", "tropomyosin:8", "cross-?bridges?:7", "myosin heads?:7", "ATPase:4", "calcium ions?|Ca2\\+:3", "A band|I band|H zone|Z lines?:6", "contract\\w*:2"]),
    "7.12": ("Control of the heartbeat and ECGs", ["myogenic:8", "sinoatrial node|SAN:8", "atrioventricular node|AVN:8", "bundle of His:8", "Purkyne|Purkinje:7", "ECGs?|electrocardiogram:8", "QRS:7", "arrhythmia|fibrillation|tachycardia|bradycardia:6"]),
    "7.13": ("Cardiac output and ventilation in exercise", ["cardiac output:9", "stroke volume:8", "heart rate:4", "ventilation rate:5", "cardiovascular control centre|cardiovascular centre:8", "ventilation centre:8", "medulla:3", "chemoreceptors?:4", "baroreceptors?:4"]),
    "7.14": ("Adrenaline and fight or flight", ["adrenaline:7", "fight or flight:9"]),
    "7.15": ("Core practical 17: spirometer traces", ["spirometer:9", "tidal volume:8", "breathing rate:5", "minute ventilation:9", "oxygen consumption:5", "vital capacity:6"]),
    "7.16": ("Negative and positive feedback", ["negative feedback:7", "positive feedback:8", "narrow limits:5", "set point:4"]),
    "7.17": ("Homeostasis and thermoregulation", ["homeostasis:6", "thermoregulation:8", "body temperature:4", "dynamic equilibrium:6", "vasodilation|vasoconstriction:7", "sweat\\w*:4", "shiver\\w*:6", "hypothalamus:3", "core temperature:5"]),
    "7.18": ("Kidney structure", ["nephrons?:6", "Bowman'?s capsule:6", "glomerul\\w*:5", "cortex|medulla:3", "renal (artery|vein):4", "kidneys?:3", "collecting duct:4", "ureter:4"]),
    "7.19": ("Urea and ultrafiltration", ["urea:6", "deamination:8", "ultrafiltration:9", "excess amino acids:6", "basement membrane:5", "podocytes:6", "glomerular filtrate:5", "hydrostatic pressure:4"]),
    "7.20": ("Selective reabsorption and the loop of Henle", ["selective reabsorption:8", "proximal (convoluted )?tubule:7", "loop of Henle:8", "countercurrent:8", "descending limb|ascending limb:7", "reabsor\\w*:4", "microvilli:3"]),
    "7.21": ("ADH and osmoregulation", ["ADH|antidiuretic hormone:9", "osmoreceptors?:9", "pituitary:4", "aquaporins?:7", "osmoregulation:7", "plasma concentration:4", "collecting ducts?:4", "dehydrat\\w*:3"]),
    "7.22": ("Transcription factors and hormones", ["transcription factors?:9", "steroid hormones?:7", "peptide hormones?:7", "oestrogen|testosterone:3", "second messenger|cAMP:6", "switched (on|off)|turned (on|off):3", "promoter:4", "hormone-receptor complex:6"]),
    # Topic 8 Coordination, response and gene technology
    "8.1": ("Neurone structure", ["sensory neurones?:5", "relay neurones?:5", "motor neurones?:5", "Schwann cells?:7", "myelin\\w*:4", "dendrites?|dendrons?:4", "axons?:2", "cell body:3"]),
    "8.2": ("Stimulus to response", ["stimul(us|i):3", "effectors?:4", "receptors?:2", "responses?:2", "coordinat\\w*:2"]),
    "8.3": ("The spinal reflex arc", ["reflex arc:9", "reflex\\w*:5", "spinal cord:5", "grey matter|white matter:7"]),
    "8.4": ("Action potentials", ["action potentials?:6", "resting potential:7", "depolari[sz]\\w*:6", "repolari[sz]\\w*:6", "hyperpolari[sz]\\w*:4", "sodium(-| )potassium pump:6", "voltage-gated:6", "sodium ions?|Na\\+:3", "potassium ions?|K\\+:3", "refractory period:6", "threshold:4", "membrane potential:4", "mV|millivolts:3"]),
    "8.5": ("Myelination and saltatory conduction", ["saltatory:9", "nodes of Ranvier:9", "myelin\\w*:5", "speed of conduction|conduction velocity:5"]),
    "8.6": ("Synapses and the pupil reflex", ["synap\\w*:6", "neurotransmitters?:6", "acetylcholine:7", "acetylcholinesterase:7", "synaptic cleft:6", "presynaptic|postsynaptic:6", "calcium ions?:2", "pupils?:7", "iris:6", "radial muscles?|circular muscles?:6", "dilat\\w*:2"]),
    "8.7": ("Drugs and synaptic transmission", ["nicotine:7", "lidocaine:9", "cobra venom|alpha toxin:9", "L-DOPA:9", "MDMA|ecstasy:9", "dopamine:3", "serotonin:3", "drugs?:2", "receptors?:1"]),
    "8.8": ("Rods and the detection of light", ["rods?:6", "rhodopsin:9", "opsin:8", "retinal:8", "retina:5", "cation channels?:6", "bleach\\w*:5", "cones?:3", "bipolar cells?:6"]),
    "8.9": ("Habituation", ["habituat\\w*:10", "repeated stimul\\w*:5", "snails?:3"]),
    "8.10": ("Central and peripheral nervous systems", ["central nervous system|CNS:7", "peripheral nervous system:8", "autonomic|somatic:5", "sympathetic|parasympathetic:5"]),
    "8.11": ("Plant responses: phytochrome, auxin and gibberellins", ["phytochrome:9", "auxins?|IAA:7", "gibberellins?|GA\\b:7", "phototrop\\w*:6", "geotrop\\w*|gravitrop\\w*:6", "Pr|Pfr:6", "photoperiod\\w*:5", "far red|red light:5", "plant growth regulators?:6", "coleoptiles?:6", "stem elongation:5"]),
    "8.12": ("Core practical 18: amylase in germinating grains", ["germinating (cereal )?(grains|seeds|barley):7", "barley:5", "starch agar:8", "aleurone:8", "amylase:4"]),
    "8.13": ("Nervous and hormonal coordination", ["hormonal (control|coordination):6", "nervous (control|coordination):5", "endocrine:4", "hormones?:2", "target cells?:3"]),
    "8.14": ("Regions of the brain", ["cerebr(um|al hemispheres?)|cerebral cortex:7", "cerebellum:8", "medulla oblongata:8", "hypothalamus:4", "pituitary( gland)?:3", "frontal lobe|occipital|temporal lobe|parietal:6", "brain:2"]),
    "8.15": ("Brain imaging: MRI, fMRI, PET and CT", ["fMRI|functional magnetic:9", "MRI|magnetic resonance:8", "PET|positron emission:8", "CT scan\\w*|computed tomography|CAT scan:8", "brain imaging|scans?:3"]),
    "8.16": ("Brain chemicals and ill health", ["Parkinson'?s:8", "depression:7", "dopamine:5", "serotonin:6", "SSRIs?|reuptake:5"]),
    "8.17": ("Drugs from genetically modified organisms", ["genetically modified|GMOs?:5", "transgenic:6", "pharming:8", "insulin:2", "produce (drugs|medicines|proteins):3"]),
    "8.18": ("Making recombinant DNA", ["recombinant DNA:7", "restriction (endonuclease|enzyme)s?:8", "DNA ligase|ligase:7", "sticky ends:7", "reverse transcriptase:4", "cDNA:4"]),
    "8.19": ("Inserting recombinant DNA into cells", ["vectors?:5", "plasmids?:4", "Agrobacterium:8", "liposomes?:7", "gene gun|microinjection:8", "viral vectors?|viruses as vectors:6", "marker genes?:6", "transformed:4", "host cells?:3"]),
    "8.20": ("Microarrays", ["microarrays?:10", "DNA chips?|gene chips?:8", "fluorescent(ly)? (label|tag)\\w*:4", "active genes:6"]),
    "8.21": ("Bioinformatics", ["bioinformatics:10", "databases?:4", "genome sequenc\\w*:3", "computer software|computing:4"]),
    "8.22": ("Risks and benefits of GMOs", ["risks? and benefits?:5", "GM crops?:7", "genetically modified (crops?|plants?|organisms?):4", "herbicide resistan\\w*:6", "Bt toxin|Bt crops?:7", "superweeds?:7", "pest resistan\\w*:5"]),
}

TOPIC_TITLES = {
    "1": "Molecules, Transport and Health", "2": "Membranes, Proteins, DNA and Gene Expression",
    "3": "Cell Structure, Reproduction and Development", "4": "Plant Structure and Function, Biodiversity and Conservation",
    "5": "Energy Flow, Ecosystems and the Environment", "6": "Microbiology, Immunity and Forensics",
    "7": "Respiration, Muscles and the Internal Environment", "8": "Coordination, Response and Gene Technology",
}

ALL = ["1", "2", "3", "4", "5", "6", "7", "8"]
PAPER_TOPICS = {
    "WBI11/01": ["1", "2"], "WBI12/01": ["3", "4"], "WBI13/01": ["1", "2", "3", "4"],
    "WBI14/01": ["5", "6"], "WBI15/01": ["7", "8"], "WBI16/01": ALL,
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

# WBI13 June 2025 2(b): one "Additional guidance" diagram spans all three rows, so each part shows the table
_WBI13_J25_2B = [(11, 96.2, 498.7)]
SCHEME_REGIONS = {("WBI13/01", "June 2025", "2(b)(i)"): _WBI13_J25_2B,
                  ("WBI13/01", "June 2025", "2(b)(ii)"): _WBI13_J25_2B}
