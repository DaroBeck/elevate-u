"""Pearson Edexcel AS and A Level Biology B (8BI0/9BI0) specification sections, as the bank's
outline numbers them ("1.1" ... "10.4", the specification's own numbers), each with a short
learner-facing title and the words that file a question under it.
Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths).
Topic tags are ElevateU's estimates, not Pearson's.

AS Paper 1 assesses topics 1-2 and AS Paper 2 topics 3-4. A level Paper 1 assesses topics
1-7, Paper 2 topics 1-4 and 8-10, and Paper 3 all ten.
"""
import json
import sys

STATEMENTS = {
    # Topic 1 Biological molecules
    "1.1": ("Carbohydrates", ["carbohydrates?:4", "monosaccharides?:6", "disaccharides?:6", "polysaccharides?:5", "glycosidic:6", "α-glucose|alpha[- ]glucose:5",
                              "β-glucose|beta[- ]glucose:5", "maltose|sucrose|lactose:4", "galactose|fructose:4", "starch:3", "glycogen:4", "cellulose:4",
                              "amylose|amylopectin:6", "reducing sugars?:5", "Benedict'?s:5", "condensation:2", "hydroly\\w*:2", "microfibrils?:4"]),
    "1.2": ("Lipids", ["lipids?:5", "triglycerides?:7", "phospholipids?:4", "ester bonds?:6", "glycerol:5", "fatty acids?:4", "saturated|unsaturated:5", "emulsion test:7", "hydrophobic:2"]),
    "1.3": ("Proteins", ["proteins?:2", "amino acids?:3", "peptide bonds?:5", "dipeptides?:5", "polypeptides?:3", "primary structure:5", "secondary structure:5",
                         "tertiary structure:5", "quaternary structure:5", "globular|fibrous:4", "collagen:4", "haemoglobin:2", "R groups?:4", "disulfide|disulphide:5",
                         "ionic bonds?:3", "biuret:6", "alpha helix|α-helix|beta[- ]pleated|β-pleated:5"]),
    "1.4": ("DNA and protein synthesis", ["nucleotides?:4", "deoxyribose:5", "ribose:4", "phosphodiester:6", "complementary base pair\\w*:4", "double helix:5", "purines?|pyrimidines?:5",
                                          "DNA replication:6", "semi-?conservative:7", "DNA polymerase:6", "helicase:5", "Meselson|Stahl:8", "transcription:5", "translation:5",
                                          "RNA polymerase:6", "mRNA|messenger RNA:4", "tRNA|transfer RNA:5", "codons?:4", "anticodons?:6", "ribosomes?:3", "genetic code:6",
                                          "triplet code|triplets?:4", "degenerate:6", "non-?overlapping:6", "mutations?:3", "substitution|deletion|insertion:3", "sickle cell:4", "gene mutation:4"]),
    "1.5": ("Enzymes", ["enzymes?:3", "active sites?:5", "activation energy:6", "specificity:3", "induced[- ]fit:6", "lock and key:5", "enzyme-substrate complex\\w*:6",
                        "intracellular|extracellular:3", "competitive inhibit\\w*:7", "non-?competitive inhibit\\w*:7", "end-?product inhibition:8", "inhibitors?:4",
                        "initial rates?:5", "enzyme concentration:5", "substrate concentration:5", "rate of (the )?reaction:3", "denatur\\w*:3", "trypsin|catalase|amylase|lipase:2"]),
    "1.6": ("Inorganic ions", ["inorganic ions?:6", "nitrate:4", "calcium ions?:3", "phosphate ions?:4", "magnesium:5", "mineral (ions|deficiency):5", "sodium ions?:2", "chloride ions?:3", "deficien\\w*:3", "chlorosis:5"]),
    "1.7": ("Water", ["water:1", "dipole:6", "polar:4", "hydrogen bond\\w*:3", "solvent:4", "cohesion:4", "specific heat capacity:6", "latent heat:6", "surface tension:5", "transport medium:4", "density:2"]),
    # Topic 2 Cells, viruses and reproduction of living things
    "2.1": ("Eukaryotic and prokaryotic cells", ["eukaryot\\w*:4", "prokaryot\\w*:5", "organelles?:3", "ultrastructure:5", "cell theory:7", "nucleolus:4", "rough endoplasmic reticulum|rER|RER:4",
                                                 "smooth endoplasmic reticulum|sER|SER:4", "Golgi:4", "mitochondri\\w*:2", "lysosomes?:4", "centrioles?:5", "ribosomes?:2", "plasmids?:3",
                                                 "capsule:3", "flagell\\w*:3", "pili:5", "mesosomes?:6", "circular DNA:4", "70S|80S:4", "electron micrograph:4", "magnification:4",
                                                 "microscop\\w*:3", "graticule:5", "Gram stain\\w*|Gram[- ](positive|negative):6", "cell walls?:2", "chloroplasts?:2", "vacuole:2", "tissues?:2"]),
    "2.2": ("Viruses", ["virus\\w*:5", "viral:3", "capsid:6", "envelope:3", "lytic:7", "lysogenic:7", "latency|latent:4", "bacteriophages?|phages?:6", "Baltimore:7",
                        "DNA virus|RNA virus|retrovirus\\w*:5", "reverse transcriptase:4", "Ebola:7", "antivirals?:6", "tobacco mosaic|TMV:6", "HIV:2"]),
    "2.3": ("The cell cycle, mitosis and meiosis", ["cell cycle:6", "mitosis:6", "meiosis:6", "interphase:5", "prophase|metaphase|anaphase|telophase:5", "cytokinesis:5", "mitotic index:9",
                                                    "root tips?:5", "squash:4", "chromatids?:4", "centromeres?:4", "spindle:3", "crossing over:4", "independent assortment|random assortment:4",
                                                    "homologous chromosomes?:4", "haploid|diploid:3", "chromosome mutations?|non-?disjunction:6", "polyploid\\w*:5", "daughter cells:3", "chiasma\\w*:5"]),
    "2.4": ("Sexual reproduction in mammals", ["oogenesis:8", "spermatogenesis:8", "acrosome:6", "zona pellucida:7", "cortical reaction:8", "cortical granules?:7", "fertilis\\w*:4", "sperm\\w*:3",
                                               "ova|ovum|egg cells?|oocytes?:4", "blastocyst:8", "zygote:3", "morula:7", "embryo:2", "seminiferous|follicles?:4", "polar bod(y|ies):6"]),
    "2.5": ("Sexual reproduction in plants", ["pollen:5", "pollen tubes?:7", "anthers?:5", "embryo sac:8", "ovule:5", "generative nucleus:8", "tube nucleus:8", "double fertilisation:9",
                                              "endosperm:7", "micropyle:6", "seeds?:2", "stigma|style:3", "germinat\\w*:2", "polar nuclei:7", "fruit:2"]),
    # Topic 3 Classification and biodiversity
    "3.1": ("Classification", ["classif\\w*:5", "domains?:4", "kingdoms?:4", "phyl(um|a):4", "genus|genera:4", "taxonom\\w*:5", "binomial:6", "hierarch\\w*:4", "Archaea|Bacteria|Eukarya:4",
                               "phylogen\\w*:5", "molecular phylogeny:7", "DNA sequencing|amino acid sequence:3", "species concept:6", "peer review:3", "three-domain:7", "five-kingdom|five kingdom:7"]),
    "3.2": ("Natural selection", ["natural selection:7", "evolution\\w*:4", "selection pressures?:5", "adaptations?:3", "speciation:5", "allopatric|sympatric:7", "reproductive isolation:6",
                                  "gene flow:4", "Hardy\\W{0,2}Weinberg:10", "allele frequenc\\w*:5", "survive and reproduce:4", "advantageous alleles?:4", "anatomical|physiological|behavioural adaptations?:5"]),
    "3.3": ("Biodiversity and conservation", ["biodiversity:5", "index of diversity|diversity index:8", "species richness:6", "gene pool:3", "genetic diversity:4", "ecosystem services?:7",
                                              "ex-?situ:8", "in-?situ:8", "conservation:4", "zoos?:5", "seed banks?:7", "captive breeding:6", "endemi\\w*:5", "reintroduc\\w*:5", "endangered:4", "N ?\\( ?N ?[-−] ?1:5"]),
    # Topic 4 Exchange and transport
    "4.1": ("Surface area to volume ratio", ["surface area to volume|surface area : volume|SA:V|SA ?/ ?V:8", "surface area:3", "volume:1", "agar (blocks?|cubes?):6", "diffusion distance:3", "metabolic rate:2"]),
    "4.2": ("Cell transport mechanisms", ["fluid mosaic:7", "phospholipid bilayer:5", "cell (surface )?membranes?:3", "channel proteins?:5", "carrier proteins?:5", "diffusion:3", "facilitated diffusion:6",
                                          "osmosis:5", "water potential:5", "active transport:6", "endocytosis|exocytosis:6", "pinocytosis|phagocytosis:4", "membrane permeability:6",
                                          "beetroot:6", "concentration gradient:3", "glycoproteins?|glycolipids?:3", "cholesterol:2", "plasmolys\\w*:4", "partially permeable:3", "aquaporins?:5"]),
    "4.3": ("Gas exchange", ["gas exchange:6", "trachea\\w*:3", "tracheoles?:6", "spiracles?:6", "gills?:5", "gill filaments?|lamellae:5", "counter-?current:7", "alveol\\w*:5", "bronch\\w*:3",
                             "ventilation:3", "Fick'?s law:7", "insects?:2", "fish:2", "lungs?:2", "stomata:3", "operculum:5", "diffusion distance:2"]),
    "4.4": ("Circulation", ["heart:2", "arter(y|ies):3", "veins?:3", "capillar(y|ies):3", "cardiac cycle:7", "atri(um|a):4", "ventricles?:4", "systole|diastole:6", "valves?:3",
                            "double circulation:7", "single circulation:7", "closed circulat\\w*|open circulat\\w*:6", "aorta:3", "blood pressure:3", "blood clotting|clot\\w*:4",
                            "thromb\\w*|fibrin\\w*|prothrombin:5", "atherosclero\\w*|atheroma:7", "plaque:4", "lumen:3", "elastic (fibres|tissue):4", "blood vessels?:3", "Daphnia:4"]),
    "4.5": ("Transport of gases in the blood", ["haemoglobin:5", "oxyhaemoglobin:6", "oxygen dissociation curves?:8", "dissociation curves?:6", "Bohr (effect|shift):8", "partial pressure:5",
                                                "affinity for oxygen:6", "fetal haemoglobin:7", "myoglobin:5", "carbonic anhydrase:7", "hydrogencarbonate|bicarbonate:5", "chloride shift:7", "saturation:3"]),
    "4.6": ("Tissue fluid and lymph", ["tissue fluid:8", "hydrostatic pressure:7", "oncotic pressure:8", "lymph\\w*:6", "oedema:6", "reabsor\\w*:2", "plasma proteins?:4"]),
    "4.7": ("Transport in plants", ["xylem:5", "phloem:5", "transpiration:6", "potometer:8", "cohesion-?tension:8", "translocation:7", "mass flow:5", "sieve tubes?:6", "companion cells?:6",
                                    "root pressure:6", "apoplast|symplast:7", "Casparian strip:7", "endodermis:5", "stomata|stoma:3", "sources? and sinks?|sink:4", "sucrose:2", "lignin:3",
                                    "root hair cells?:4", "water uptake:4", "vascular bundles?:4", "guard cells?:3", "aphids?:5", "ringing|ringed:5"]),
    # Topic 5 Energy for biological processes
    "5.1": ("Aerobic respiration overview", ["cellular respiration:5", "aerobic respiration:5", "respiration:2", "ATP:2", "respirometers?:6", "respiratory quotient|RQ:7", "oxygen (uptake|consumption):3"]),
    "5.2": ("Glycolysis", ["glycolysis:8", "pyruvate:5", "triose phosphate|GALP:4", "phosphorylat\\w* (of )?(glucose|hexose):5", "net (gain|yield)? ?of (two )?ATP:4", "reduced NAD|NADH:3", "cytoplasm:1"]),
    "5.3": ("Link reaction and Krebs cycle", ["Krebs cycle:8", "link reaction:8", "acetyl ?(CoA|coenzyme A):7", "oxaloacetate:7", "citrate:6", "decarboxylat\\w*:5", "dehydrogenat\\w*:5", "matrix:3", "FAD:4"]),
    "5.4": ("Oxidative phosphorylation", ["oxidative phosphorylation:8", "electron transport chain:6", "chemiosmo\\w*:8", "ATP synthase:6", "proton gradient|H\\+ gradient:6", "inner mitochondrial membrane:5",
                                          "final electron acceptor:6", "cristae:5", "intermembrane space:5", "cyanide:4"]),
    "5.5": ("Anaerobic respiration", ["anaerobic respiration:7", "lactate|lactic acid:5", "ethanol:4", "oxygen debt:6", "fermentation:5", "yeast:3", "regenerat\\w* NAD:6"]),
    "5.6": ("Photosynthetic pigments", ["photosynthetic pigments?:8", "chromatography:7", "Rf values?:8", "absorption spectr\\w*:8", "action spectr\\w*:8", "chlorophyll a|chlorophyll b:6", "carotenoids?|xanthophylls?:7", "pigments?:4", "solvent front:7"]),
    "5.7": ("Photosynthesis", ["photosynthesis:3", "light-?dependent:7", "light-?independent:7", "Calvin cycle:8", "photolysis:7", "photophosphorylation:7", "photosystems?|PSI|PSII:6", "NADP:5",
                               "RuBP|ribulose bisphosphate:7", "RUBISCO|rubisco:7", "GP|glycerate 3-phosphate:5", "GALP|triose phosphate:4", "chloroplasts?:3", "grana|granum|stroma|thylakoids?:4",
                               "limiting factors?:5", "light intensity:3", "DCPIP:6", "Hill reaction:8", "carbon fixation|fix\\w* carbon dioxide:5"]),
    # Topic 6 Microbiology and pathogens
    "6.1": ("Microbial techniques", ["aseptic:7", "culture\\w*:3", "agar:4", "broth:5", "serial dilution:7", "haemocytometer:8", "dilution plating:7", "colon(y|ies):4", "turbidity|optical density:6",
                                     "growth curve:7", "lag phase|log phase|exponential phase|stationary phase|death phase|decline phase:7", "incubat\\w*:3", "inoculat\\w*:5", "Petri dish:3",
                                     "bacterial growth|population of bacteria|number of bacteria:4", "generation time:6", "log ?10|logarithm\\w*:3", "sterilis\\w*:4"]),
    "6.2": ("Bacteria as pathogens", ["pathogenic bacteria|agents of infection:6", "endotoxins?:8", "exotoxins?:8", "toxins?:3", "Staphylococcus|Salmonella|Clostridium:5", "invad\\w*:2"]),
    "6.3": ("Action of antibiotics", ["bactericidal:8", "bacteriostatic:8", "antibiotics?:4", "penicillin:4", "tetracycline:6", "zones? of inhibition|clear zones?:4", "peptidoglycan|cell wall synthesis:5"]),
    "6.4": ("Antibiotic resistance", ["antibiotic resistan\\w*:7", "resistant bacteria:5", "MRSA:7", "hospital-?acquired:7", "resistance:3", "C\\. difficile:6", "superbugs?:5", "codes of practice:5"]),
    "6.5": ("Other pathogens: stem rust, influenza and malaria", ["stem rust:9", "Puccinia:9", "wheat|cereal crops?:3", "influenza|flu\\b:7", "malaria\\w*:6", "Plasmodium:8", "mosquito\\w*:6", "Anopheles:7", "fung(us|i|al):3", "spores?:2"]),
    "6.6": ("Controlling endemic diseases", ["endemic:7", "malaria control|control (of )?malaria:6", "bed ?nets?:7", "insecticides?:4", "control methods?:4", "DDT:5"]),
    "6.7": ("Response to infection", ["macrophages?:4", "neutrophils?:5", "lymphocytes?:4", "phagocyt\\w*:5", "antigens?:4", "antibod(y|ies):4", "B cells?|T cells?:5", "T helper|T killer|helper T|killer T:5",
                                      "plasma cells?:5", "memory cells?:5", "clonal selection:5", "inflammation:4", "interferon:5", "immunity:3", "vaccin\\w*:5", "active immunity|passive immunity:6",
                                      "immune response:3", "antigen-presenting:6", "lysozyme:4", "primary (immune )?response|secondary (immune )?response:4"]),
    # Topic 7 Modern genetics
    "7.1": ("Gene sequencing, PCR and DNA profiling", ["genome:4", "PCR|polymerase chain reaction:8", "gel electrophoresis:7", "DNA profil\\w*:8", "gene sequencing|DNA sequencing:6", "sequenc\\w*:2",
                                                       "primers?:4", "Taq polymerase:7", "paternity:6", "forensic\\w*:4", "short tandem repeats?|STRs?|VNTRs?:7", "electrophoresis:5", "amplif\\w*:4", "fragments?:2"]),
    "7.2": ("Factors affecting gene expression", ["transcription factors?:7", "gene expression:5", "splic\\w*:7", "introns?|exons?:6", "post-?transcription\\w*:7", "epigenetic\\w*:8", "methylat\\w*:6",
                                                  "histone\\w*:6", "acetylat\\w*:5", "non-coding RNA:7", "lac operon|operon:7", "lac repressor|repressor:5", "promoter|operator:3", "switched (on|off):4"]),
    "7.3": ("Stem cells", ["stem cells?:7", "totipoten\\w*:8", "pluripoten\\w*:8", "multipoten\\w*:7", "induced pluripotent|iPS:8", "embryonic stem:6", "differentiat\\w*:4", "specialis\\w*:2", "regenerat\\w*:2"]),
    "7.4": ("Gene technology", ["recombinant DNA:7", "restriction (endo)?nucleases?|restriction enzymes?:6", "DNA ligase|ligase:6", "sticky ends:7", "vectors?:4", "plasmids?:3", "genetically modified|GMOs?:5",
                                "transgenic:6", "gene therapy:8", "electroporation|microinjection|gene guns?|liposomes?:6", "Agrobacterium:7", "GM crops?:6", "insulin:2", "marker genes?:5", "reverse transcriptase:3"]),
    # Topic 8 Origins of genetic variation
    "8.1": ("Origins of genetic variation", ["genetic variation:6", "mutations? (are|is) the source:6", "random assortment|independent assortment:6", "crossing over:6", "random fertilisation:7", "new combinations of alleles:7"]),
    "8.2": ("Inheritance", ["genotypes?:4", "phenotypes?:3", "homozygo\\w*:5", "heterozygo\\w*:5", "dominan\\w*:3", "recessive:4", "codominan\\w*:6", "multiple alleles:6", "genetic (cross|diagram)s?:6",
                            "pedigree:6", "dihybrid:8", "monohybrid:6", "linkage|linked:5", "sex-?link\\w*:7", "X chromosome|Y chromosome:4", "chi[- ]squared|χ2|χ²:8", "ratio:2",
                            "expected (number|ratio)s?:4", "offspring:2", "autosomal:5", "recombinants?:5", "epistasis:6"]),
    "8.3": ("Gene pools", ["gene pools?:7", "allele frequenc\\w*:6", "Hardy\\W{0,2}Weinberg:10", "genetic drift:8", "founder effect:8", "genetic bottleneck|bottleneck:7", "p ?\\+ ?q:6", "2pq:7", "selection pressures?:3", "small populations?:3"]),
    # Topic 9 Control systems
    "9.1": ("Homeostasis", ["homeosta\\w*:7", "dynamic equilibrium:6", "negative feedback:6", "positive feedback:6", "set point:4"]),
    "9.2": ("Chemical control in mammals", ["endocrine:5", "hormones?:3", "peptide hormones?:6", "steroid hormones?:6", "adrenaline:4", "second messenger|cAMP|cyclic AMP:7", "hormone-receptor complex:6",
                                            "glands?:3", "insulin|glucagon:3", "blood glucose:3", "thyroxine:4", "transcription factors?:2"]),
    "9.3": ("Chemical control in plants", ["auxins?|IAA:7", "gibberellins?|GA\\b:7", "plant growth regulators?:7", "phytochrome:8", "Pr|Pfr:6", "phototropism:7", "apical dominance:7", "stem elongation:5",
                                           "germinat\\w*:3", "flowering:4", "red light|far[- ]red:5", "coleoptiles?|shoot tips?:5", "photoperiod\\w*:5", "abscisic acid|ABA:6", "ethene:6"]),
    "9.4": ("The mammalian nervous system", ["central nervous system|CNS:5", "peripheral nervous system:6", "autonomic:5", "sympathetic|parasympathetic:5", "somatic:4", "brain:3", "cerebrum|cerebellum|medulla|hypothalamus:5",
                                             "cerebral hemispheres?:6", "spinal cord:4", "reflex\\w*:4", "neurones?:2", "sensory neurones?|motor neurones?|relay neurones?:4", "pupil:4"]),
    "9.5": ("Nervous transmission", ["action potentials?:6", "resting potential:7", "depolari[sz]\\w*:6", "repolari[sz]\\w*:6", "hyperpolari[sz]\\w*:6", "sodium ions?|Na\\+:4", "potassium ions?|K\\+:4",
                                     "voltage-?gated:5", "refractory period:6", "threshold:4", "myelin\\w*:5", "saltatory:7", "nodes? of Ranvier:6", "synap\\w*:5", "neurotransmitters?:5", "acetylcholine:5",
                                     "presynaptic|postsynaptic:5", "summation:5", "Schwann cells?:5", "axons?:2", "mV|millivolts:3"]),
    "9.6": ("Effects of drugs on the nervous system", ["nicotine:7", "lidocaine:9", "cobra venom|venom:7", "drugs?:2", "mimic\\w*:4", "block\\w* .{0,30}(receptors?|channels?):3"]),
    "9.7": ("Detection of light by mammals", ["retina\\w*:5", "rhodopsin:8", "rods?:4", "cones?:4", "opsin|retinal:5", "bipolar cells?:6", "ganglion cells?:6", "light intensit\\w*:2", "fovea:6", "photoreceptors?:5", "bleach\\w*:4", "visual acuity:6"]),
    "9.8": ("Control of heart rate", ["sinoatrial node|SAN|\\bSA node:7", "atrioventricular node|AVN|\\bAV node:7", "bundle of His:8", "Purkyne|Purkinje:8", "myogenic:7", "ECGs?|electrocardiogram\\w*:7",
                                      "heart rate:4", "cardiac output:5", "stroke volume:5", "baroreceptors?|chemoreceptors?:6", "cardiovascular (control )?cent\\w*|cardiac cent\\w*:6", "vagus nerve:6", "medulla:2"]),
    "9.9": ("Osmoregulation and temperature regulation", ["kidneys?:4", "nephrons?:6", "Bowman'?s capsule:7", "glomerul\\w*:6", "ultrafiltration:7", "selective reabsorption:7", "loop of Henle:8", "collecting duct:6",
                                                          "ADH|antidiuretic:7", "osmoregulat\\w*:7", "osmoreceptors?:7", "urine:4", "distal|proximal convoluted tubule:6", "thermoregulat\\w*:7", "body temperature:4",
                                                          "vasodilation|vasoconstriction:5", "sweat\\w*:4", "shivering:4", "hypothalamus:3", "endotherm\\w*|ectotherm\\w*:5", "aquaporins?:3"]),
    # Topic 10 Ecosystems
    "10.1": ("The nature of ecosystems", ["ecosystems?:3", "trophic levels?:3", "biotic|abiotic:3", "food (chains?|webs?):3", "populations?:2", "communit(y|ies):3", "habitat:3", "niche:4", "carrying capacity:5"]),
    "10.2": ("Energy transfer through ecosystems", ["energy transfer:6", "net primary productivity|NPP:8", "gross primary productivity|GPP:8", "productivity:4", "efficiency of (energy|biomass) transfer:8",
                                                    "trophic levels?:4", "pyramids? of (biomass|energy|numbers):6", "biomass:3", "kJ ?m-2|kJ m⁻²:4", "percentage efficiency:5", "respiratory losses:5", "decomposers?:2"]),
    "10.3": ("Changes in ecosystems", ["succession:8", "colonis\\w*:5", "climax communit(y|ies):8", "pioneer species?:7", "population size:4", "quadrats?:6", "transects?:6", "distribution:3", "abundance:4",
                                       "percentage cover:6", "morphology:4", "sampl\\w*:2", "predator-prey|predat\\w*:3", "competition:3", "abiotic factors?:3", "Spearman:5", "rank correlation:5"]),
    "10.4": ("Human effects on ecosystems", ["climate change:5", "global warming:5", "greenhouse (gas\\w*|effect):5", "overfishing:8", "fish stocks?:7", "CITES:9", "sustainab\\w*:5", "depletion of (biological )?resources:6",
                                             "carbon dioxide (levels|concentration):3", "deforestation:4", "conservation:2", "fishing quotas?|mesh size:7", "human (activities|influences?):4", "biofuels?:4", "methane:3"]),
}

TOPIC_TITLES = {
    "1": "Biological molecules", "2": "Cells, viruses and reproduction of living things", "3": "Classification and biodiversity",
    "4": "Exchange and transport", "5": "Energy for biological processes", "6": "Microbiology and pathogens", "7": "Modern genetics",
    "8": "Origins of genetic variation", "9": "Control systems", "10": "Ecosystems",
}

PAPER_TOPICS = {
    "8BI0/1": ["1", "2"], "8BI0/2": ["3", "4"],
    "9BI0/1": ["1", "2", "3", "4", "5", "6", "7"], "9BI0/2": ["1", "2", "3", "4", "8", "9", "10"],
    "9BI0/3": [str(n) for n in range(1, 11)],
}

TOPICS = {code: terms for code, (_, terms) in STATEMENTS.items()}


def spec_nodes():
    """The bank outline's sections for questionBankSpecData."""
    out = {}
    for topic, title in TOPIC_TITLES.items():
        out[title.lower().replace(",", "")] = [{"code": code, "title": t}
                                               for code, (t, _) in STATEMENTS.items() if code.split(".")[0] == topic]
    return out


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)
