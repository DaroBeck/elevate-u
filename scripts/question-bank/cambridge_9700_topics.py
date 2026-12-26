"""Cambridge International AS & A Level Biology (9700), the 2025-2027 syllabus's subtopics
("1.1" ... "19.3", the syllabus's own numbers), each with the words that file a question under
it. Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths).
Topic tags are ElevateU's estimates, not Cambridge's. The topics and their numbers are the
same in the 2019-2021 and 2022-2024 syllabuses, so every paper from 2017 on is filed by them.

Papers 1 and 2 assess the AS topics 1-11, Paper 4 the A Level topics 12-19 (and may draw on
AS content), and Paper 5 (planning, analysis and evaluation) any topic. Paper 1 is 40
multiple-choice questions (see cambridge_split).
"""
import json
import sys

SUBTOPICS = {
    # 1 Cell structure
    "1.1": ("The microscope in cell studies", ["magnification:6", "resolution:6", "eyepiece graticule|graticule:8", "stage micrometer:8", "electron microscop\\w*:4", "light microscop\\w*:4", "actual size:5", "image size:4", "scale bar:4", "μm|micrometres?:2", "calibrat\\w*:3"]),
    "1.2": ("Cells as the basic units of living organisms", ["organelles?:3", "ultrastructure:4", "nucleolus:5", "endoplasmic reticulum|RER|SER:5", "Golgi( body| apparatus)?:5", "mitochondri(a|on):3", "lysosomes?:6", "centrioles?:6", "ribosomes?:2", "microvilli:4", "chloroplasts?:2", "plasmodesmata:5", "prokaryot\\w*:6", "eukaryot\\w*:5", "viruses?:3", "capsid:5", "cell wall:2", "70S|80S:5", "microtubules?:4", "cilia:4", "tonoplast|vacuole:3"]),
    # 2 Biological molecules
    "2.1": ("Testing for biological molecules", ["Benedict'?s:7", "biuret:8", "emulsion test:8", "iodine( solution)?:4", "reducing sugars?:5", "non-reducing sugars?:7", "semi-?quantitative:6", "colour standards?:5", "brick[- ]red:5", "purple|lilac:2", "acid hydrolysis:4"]),
    "2.2": ("Carbohydrates and lipids", ["monosaccharides?:5", "disaccharides?:5", "polysaccharides?:5", "glycosidic:7", "α-glucose|β-glucose|alpha glucose|beta glucose:6", "glycogen:4", "starch:3", "amylose|amylopectin:6", "cellulose:3", "triglycerides?:7", "phospholipids?:3", "ester bonds?:6", "fatty acids?:4", "glycerol:4", "condensation:3", "hydrolys\\w*:3", "sucrose|maltose|lactose:3", "ribose:2", "saturated|unsaturated:3"]),
    "2.3": ("Proteins", ["amino acids?:3", "peptide bonds?:6", "polypeptides?:3", "primary structure:6", "secondary structure:6", "tertiary structure:6", "quaternary structure:6", "globular:6", "fibrous:6", "collagen:5", "haemoglobin:2", "R groups?:4", "disulfide|disulphide:5", "ionic bonds?:3", "hydrophobic interactions?:4", "α-helix|alpha helix|β-pleated|beta pleated:6"]),
    "2.4": ("Water", ["water molecules?:4", "hydrogen bonds?:3", "dipole:6", "polar:4", "solvent:5", "specific heat capacity|heat capacity:7", "latent heat( of vaporisation)?:7", "cohesion:3"]),
    # 3 Enzymes
    "3.1": ("Mode of action of enzymes", ["active sites?:6", "enzyme-substrate complex(es)?:7", "induced fit:7", "lock and key:7", "activation energy:6", "specific\\w*:2", "catalys\\w*:2", "intracellular|extracellular:3", "enzymes?:2"]),
    "3.2": ("Factors that affect enzyme action", ["competitive inhibit\\w*:7", "non-competitive inhibit\\w*:7", "inhibitors?:5", "Vmax|V ?max:8", "Michaelis|Km\\b|K ?m:8", "affinity:3", "immobili[sz]ed:8", "alginate:7", "rate of (the )?reaction:3", "substrate concentration:5", "enzyme concentration:5", "optimum (temperature|pH):5", "denatur\\w*:3", "initial rate:5", "pH:2", "temperature:1"]),
    # 4 Cell membranes and transport
    "4.1": ("Fluid mosaic membranes", ["fluid mosaic:8", "phospholipid bilayer:6", "phospholipids?:3", "glycoproteins?|glycolipids?:5", "cholesterol:4", "cell signalling:7", "receptors?:2", "ligands?:4", "transmembrane:3", "membrane:1"]),
    "4.2": ("Movement into and out of cells", ["osmosis:6", "water potential:6", "facilitated diffusion:7", "active transport:6", "endocytosis|exocytosis|pinocytosis|phagocytosis:6", "diffusion:3", "surface area to volume|SA:V|surface area:volume:6", "plasmolys\\w*:6", "turgid|flaccid:5", "channel proteins?|carrier proteins?:5", "agar (cubes|blocks):6", "solute potential:5", "concentration gradient:3"]),
    # 5 The mitotic cell cycle
    "5.1": ("Replication and division of nuclei and cells", ["cell cycle:7", "interphase:6", "mitosis:4", "telomeres?:8", "stem cells?:6", "cancer|tumou?r:5", "uncontrolled (cell )?division:6", "chromosomes?:2", "chromatids?:3", "centromere:4", "G1|G2|S phase:5", "cytokinesis:4"]),
    "5.2": ("Chromosome behaviour in mitosis", ["prophase:6", "metaphase:6", "anaphase:6", "telophase:6", "spindle:5", "sister chromatids:5", "mitosis:3", "root tip|squash:5", "photomicrograph:2"]),
    # 6 Nucleic acids and protein synthesis
    "6.1": ("Structure of nucleic acids and replication of DNA", ["nucleotides?:4", "deoxyribose:5", "ribose:3", "phosphodiester:7", "purines?|pyrimidines?:6", "complementary base pair\\w*:5", "double helix:5", "antiparallel:6", "semi-?conservative:8", "DNA polymerase:6", "helicase:6", "ligase:3", "leading strand|lagging strand:7", "Okazaki:8", "replicat\\w*:4", "adenine|thymine|guanine|cytosine:2", "ATP:1"]),
    "6.2": ("Protein synthesis", ["transcription:6", "translation:6", "RNA polymerase:7", "mRNA|messenger RNA:5", "tRNA|transfer RNA:6", "ribosomes?:3", "codons?:4", "anticodons?:7", "introns?|exons?:6", "splic\\w*:6", "primary transcript:7", "genetic code:5", "gene mutations?:5", "substitution|insertion|deletion:4", "frame ?shift:6", "triplets?:3"]),
    # 7 Transport in plants
    "7.1": ("Structure of transport tissues", ["xylem:5", "phloem:5", "vascular bundles?:6", "sieve tubes?:6", "companion cells?:6", "lignin:5", "transverse sections?:4", "endodermis:4", "pericycle:5", "stem|root|leaf:1"]),
    "7.2": ("Transport mechanisms", ["transpiration:7", "potometer:9", "stomata:4", "cohesion-?tension:8", "cohesion:4", "adhesion:4", "apoplast(ic)?:8", "symplast(ic)?:8", "Casparian strip:8", "translocation:7", "mass flow:6", "sources?|sinks?:4", "assimilates:6", "xerophyt\\w*:8", "root hair:4", "proton pumps?:4", "co-?transport\\w*:5"]),
    # 8 Transport in mammals
    "8.1": ("The circulatory system", ["arter(y|ies)|arterioles?:4", "veins?|venules?:4", "capillar(y|ies):4", "tissue fluid:7", "lymph:6", "double circulation:7", "closed circulat\\w*:5", "elastic fibres:5", "smooth muscle:3", "lumen:3", "blood vessels?:4", "plasma:2", "red blood cells?|erythrocytes?|neutrophils?|lymphocytes?|monocytes?:3"]),
    "8.2": ("Transport of oxygen and carbon dioxide", ["haemoglobin:6", "oxygen dissociation:9", "dissociation curve:8", "Bohr (effect|shift):9", "carbonic anhydrase:8", "hydrogencarbonate:7", "chloride shift:9", "carbaminohaemoglobin:9", "haemoglobinic acid:7", "partial pressure:5", "saturat\\w*:3", "oxyhaemoglobin:6", "affinity for oxygen:6"]),
    "8.3": ("The heart", ["cardiac cycle:8", "sinoatrial node|SAN:8", "atrioventricular node|AVN:8", "Purkyne|Purkinje:7", "bundle of His:7", "atri(um|a):4", "ventricles?:4", "atrioventricular valves?:6", "semilunar valves?:6", "systole|diastole:6", "aorta:3", "myogenic:6", "septum:3", "heart:2"]),
    # 9 Gas exchange
    "9.1": ("The gas exchange system", ["alveol\\w*:5", "trachea:5", "bronch(us|i|ioles?):5", "cartilage:5", "cilia(ted)?:5", "goblet cells?:7", "mucus:4", "gas exchange:5", "surfactant:5", "elastic fibres:3", "squamous epithelium:4", "lungs?:3", "smooth muscle:2"]),
    # 10 Infectious diseases
    "10.1": ("Infectious diseases", ["cholera:8", "malaria:8", "tuberculosis|TB\\b:8", "HIV|AIDS:7", "measles:8", "Plasmodium:8", "Vibrio:7", "Mycobacterium:7", "morbillivirus:7", "pathogens?:4", "transmi\\w*:4", "Anopheles|mosquito\\w*:6", "infectious diseases?:5", "vectors?:3"]),
    "10.2": ("Antibiotics", ["antibiotics?:6", "penicillin:6", "antibiotic resistan\\w*:8", "resistant bacteria:6", "MRSA:7", "cell walls?:2", "bacteriostatic|bactericidal:7", "viruses are not affected:6"]),
    # 11 Immunity
    "11.1": ("The immune system", ["phagocyt\\w*:6", "neutrophils?:5", "macrophages?:5", "lymphocytes?:5", "B-lymphocytes?|B cells?:5", "T-lymphocytes?|T cells?:5", "T helper|T killer:7", "memory cells?:6", "plasma cells?:5", "clonal (selection|expansion):6", "self antigens?|non-self:6", "primary (immune )?response|secondary (immune )?response:6", "autoimmune|myasthenia gravis:7", "bone marrow:3", "thymus:5", "antigen presentation|antigen-presenting:5"]),
    "11.2": ("Antibodies and vaccination", ["antibod(y|ies):5", "variable regions?:7", "constant regions?:6", "heavy chains?|light chains?:6", "hinge region:6", "monoclonal antibod\\w*:8", "hybridoma:8", "vaccin\\w*:6", "active immunity|passive immunity:7", "natural immunity|artificial immunity:7", "herd immunity:7", "agglutinat\\w*:5", "neutralis\\w*:4", "antigens?:2", "smallpox:5"]),
    # 12 Energy and respiration
    "12.1": ("Energy", ["ATP:3", "ADP:3", "hydrolysis of ATP:6", "respiratory quotient|RQ\\b:9", "energy values?:6", "respiratory substrates?:7", "universal energy currency:8", "kJ ?g|kJ per gram:5", "carbohydrates?, lipids? and proteins?|lipids? and proteins?:4"]),
    "12.2": ("Respiration", ["glycolysis:8", "Krebs cycle:8", "link reaction:8", "oxidative phosphorylation:8", "electron transport chain:7", "chemiosmo\\w*:8", "ATP synthase:7", "pyruvate:5", "acetyl ?(CoA|coenzyme A):7", "oxaloacetate:7", "decarboxylat\\w*:5", "dehydrogenat\\w*:5", "NAD|FAD:4", "mitochondri(a|al):3", "cristae:5", "matrix:3", "anaerobic respiration:6", "lactate|ethanol:4", "alcoholic fermentation:6", "respirometers?:7", "redox indicator|DCPIP|methylene blue|TTC:6", "rice|aerenchyma:5", "yeast:3"]),
    # 13 Photosynthesis
    "13.1": ("Photosynthesis as an energy transfer process", ["light-dependent:7", "light-independent:7", "Calvin cycle:8", "photosystems?:7", "photophosphorylation:7", "cyclic|non-cyclic:5", "photolysis:7", "NADP:6", "RuBP|ribulose bisphosphate:8", "rubisco|RuBisCO:8", "GP\\b|glycerate 3-phosphate:7", "triose phosphate|TP\\b:6", "chloroplasts?:4", "thylakoids?|grana|stroma:5", "chlorophyll:4", "carotenoids?:6", "absorption spectr\\w*|action spectr\\w*:8", "chromatograph\\w*:7", "Rf values?:8"]),
    "13.2": ("Investigation of limiting factors", ["limiting factors?:9", "light intensity:5", "carbon dioxide concentration:5", "rate of photosynthesis:6", "redox indicator|DCPIP:5", "chloroplast suspension:7", "aquatic plants?|pondweed|Elodea|Cabomba:6", "glasshouse|greenhouse:4", "wavelength:3"]),
    # 14 Homeostasis
    "14.1": ("Homeostasis in mammals", ["homeostasis:6", "negative feedback:6", "kidneys?:3", "nephrons?:5", "glomerul\\w*:5", "Bowman'?s capsule:6", "ultrafiltration:7", "selective reabsorption:7", "loop of Henle:7", "collecting ducts?:5", "proximal convoluted tubule:6", "ADH|antidiuretic hormone:7", "aquaporins?:7", "osmoreceptors?:7", "urea:5", "deamination:7", "insulin:5", "glucagon:6", "blood glucose:6", "glycogenesis|glycogenolysis|gluconeogenesis:7", "cyclic AMP|cAMP|second messenger:6", "test strips?|biosensors?:7", "alpha cells?|beta cells?|islets of Langerhans:6", "body temperature|thermoregulation:4"]),
    "14.2": ("Homeostasis in plants", ["guard cells?:7", "stomata\\w*:5", "abscisic acid|ABA:9", "stomatal (opening|closure|aperture):7", "potassium ions:4", "water stress:6"]),
    # 15 Control and coordination
    "15.1": ("Control and coordination in mammals", ["neurones?:4", "action potentials?:6", "resting potential:7", "depolari[sz]\\w*:5", "repolari[sz]\\w*:5", "myelin\\w*:5", "saltatory:7", "nodes of Ranvier:7", "synap\\w*:5", "acetylcholine:6", "cholinergic:7", "neurotransmitters?:5", "sliding filament:8", "sarcomeres?:6", "actin|myosin:5", "troponin|tropomyosin:7", "neuromuscular junction:8", "reflex arc:6", "endocrine (system|glands?):5", "hormones?:2", "menstrual cycle:7", "FSH|LH\\b|oestrogen|progesterone:6", "contraceptive pills?|birth control:7", "receptors?:2", "sensory neurones?|motor neurones?|relay neurones?:5", "sodium(-| )potassium pump:5", "refractory period:6"]),
    "15.2": ("Control and coordination in plants", ["Venus fly ?trap|Dionaea:9", "auxins?|IAA:7", "gibberellins?|GA\\b:7", "elongation growth|cell elongation:5", "rapid response:4", "plant growth regulators?:6", "germination:4", "amylase:2", "aleurone:7", "expansins?:7"]),
    # 16 Inheritance
    "16.1": ("Passage of information from parents to offspring", ["meiosis:7", "homologous (chromosomes|pairs):5", "haploid|diploid:4", "crossing over:7", "chiasma(ta)?:8", "independent assortment:7", "random fertilisation:5", "gametes?:3", "bivalents?:6", "karyotype:5", "prophase I|metaphase I|anaphase I|telophase I:6"]),
    "16.2": ("The roles of genes in determining the phenotype", ["monohybrid:7", "dihybrid:7", "codominan\\w*:7", "multiple alleles:6", "sex-?linked|sex linkage:7", "autosomal linkage|linked genes|linkage:6", "epistasis:8", "chi-?squared|χ2|χ ?²:8", "test cross:6", "homozygo\\w*|heterozygo\\w*:5", "genotypes?:3", "phenotypes?:3", "dominant|recessive:3", "alleles?:2", "Punnett|genetic diagram:5", "expected ratio:5", "F1|F2:4", "albinism|sickle cell|Huntington:5", "tyrosinase|melanin:4"]),
    "16.3": ("Gene control", ["lac operon:9", "operon:7", "repressor:6", "operator:6", "promoter:5", "regulatory genes?:6", "structural genes?:6", "transcription factors?:7", "inducible|repressible:6", "DELLA:9", "gibberellin:3", "lactose:3", "β-galactosidase|beta-galactosidase:7", "lactose permease:7"]),
    # 17 Selection and evolution
    "17.1": ("Variation", ["continuous variation:7", "discontinuous variation:7", "variation:4", "t-test|t test:8", "standard deviation:6", "standard error:7", "polygenic:6", "environmental factors?:3", "normal distribution:4"]),
    "17.2": ("Natural and artificial selection", ["natural selection:6", "selection pressures?:6", "stabilising selection:8", "directional selection:8", "disruptive selection:8", "genetic drift:7", "founder effect:7", "bottleneck:6", "Hardy[- ]Weinberg:9", "allele frequenc\\w*:6", "artificial selection|selective breeding:7", "inbreeding|outbreeding|hybrid vigour:6", "antibiotic resistance:3", "maize|wheat|cattle:2"]),
    "17.3": ("Evolution", ["speciation:8", "allopatric:9", "sympatric:9", "reproductive(ly)? isolat\\w*:7", "geographical(ly)? isolat\\w*:6", "polyploid\\w*:6", "molecular comparisons?|DNA sequences?:4", "evolution\\w*:4", "common ancestor:5", "phylogen\\w*:4", "new species:5"]),
    # 18 Classification, biodiversity and conservation
    "18.1": ("Classification", ["domains?:5", "Archaea|Bacteria|Eukarya:6", "kingdoms?:5", "taxonom\\w*:6", "genus|genera:4", "phylum|class|order|family:3", "binomial:5", "classif\\w*:5", "protoctist\\w*|fungi|Plantae|Animalia:5", "viruses?:2"]),
    "18.2": ("Biodiversity", ["biodiversity:5", "species richness|species diversity:6", "Simpson'?s (index|diversity)|index of diversity|diversity index:9", "quadrats?:6", "transects?:6", "mark-?release-?recapture|Lincoln index:8", "Spearman'?s rank:9", "Pearson'?s (correlation|product)|correlation coefficient:8", "random\\w* sampl\\w*:5", "systematic sampl\\w*:6", "Kick sampl\\w*:6", "ecosystems?:2", "habitats?:2", "niches?:3", "abundance:3"]),
    "18.3": ("Conservation", ["conservation:6", "endangered:6", "extinct\\w*:5", "climate change:4", "national parks?|marine parks?:7", "zoos?|botanic gardens?:6", "seed banks?|frozen zoos?:7", "assisted reproduction|IVF|embryo transfer|surrogacy:5", "culling|contraceptive:4", "invasive (alien )?species:7", "CITES|WWF:8", "captive breeding:7", "habitat (loss|destruction):5", "deforestation:4"]),
    # 19 Genetic technology
    "19.1": ("Principles of genetic technology", ["recombinant DNA:7", "restriction (endonuclease|enzyme)s?:7", "sticky ends:7", "DNA ligase|ligase:5", "reverse transcriptase:6", "plasmids?:5", "vectors?:4", "promoter:3", "PCR|polymerase chain reaction:8", "Taq polymerase:7", "primers?:5", "gel electrophoresis|electrophoresis:8", "microarrays?:8", "bioinformatics:8", "marker genes?:6", "GFP|green fluorescent protein:7", "databases?:3", "genetic engineering:5", "transformed|transgenic:4"]),
    "19.2": ("Genetic technology applied to medicine", ["gene therapy:9", "genetic screening:7", "genetic testing:6", "insulin:3", "human proteins?:4", "recombinant (human )?(insulin|proteins?|factor VIII|adenosine deaminase):7", "SCID|ADA:7", "cystic fibrosis:5", "Huntington'?s:5", "BRCA:7", "liposomes?:6", "viral vectors?|adenovirus|retrovirus|lentivirus:6", "ethic\\w*:3", "IVF|embryo screening|PGD:5", "genetic counsell\\w*:7"]),
    "19.3": ("Genetically modified organisms in agriculture", ["GM crops?|GMOs?:7", "genetically modified (crops?|plants?|organisms?|animals?|salmon):6", "herbicide resistan\\w*:8", "Bt\\b|insect resistan\\w*:8", "salmon:5", "maize|soya|cotton:3", "golden rice:9", "vitamin A:5", "superweeds?:7", "pest resistan\\w*:6", "food production|food security:4"]),
}

TOPIC_TITLES = {
    "1": "Cell structure", "2": "Biological molecules", "3": "Enzymes", "4": "Cell membranes and transport",
    "5": "The mitotic cell cycle", "6": "Nucleic acids and protein synthesis", "7": "Transport in plants",
    "8": "Transport in mammals", "9": "Gas exchange", "10": "Infectious diseases", "11": "Immunity",
    "12": "Energy and respiration", "13": "Photosynthesis", "14": "Homeostasis", "15": "Control and coordination",
    "16": "Inheritance", "17": "Selection and evolution", "18": "Classification, biodiversity and conservation",
    "19": "Genetic technology",
}

AS = [str(n) for n in range(1, 12)]
A2 = [str(n) for n in range(12, 20)]
ALL = AS + A2
PAPERS = {"1": (AS, None, 40), "2": (AS, None, 60), "4": (ALL, A2, 100), "5": (ALL, None, 30)}
CODES = [f"9700/{p}{v}" for p in PAPERS for v in (1, 2, 3)]
PAPER_TOPICS = {c: PAPERS[c[5]][0] for c in CODES}
PRIMARY = {c: PAPERS[c[5]][1] for c in CODES if PAPERS[c[5]][1]}
PAPER_TOTALS = {c: PAPERS[c[5]][2] for c in CODES}
MCQ_PAPERS = {c for c in CODES if c[5] == "1"}
EITHER_OR = {c for c in CODES if c[5] == "4"}     # Section B, until 2021: one of two 15-mark essays
PRACTICAL = None

TOPICS = {code: terms for code, (_, terms) in SUBTOPICS.items()}


# Parts whose wording names no topic keyword, filed by reading the question:
# (paper, session, part) -> codes.
TOPIC_OVERRIDES = {
    ("9700/12", "June 2017", "18"): ["6.1"],                  # semi-conservative replication
    ("9700/12", "March 2017", "26"): ["6.1"],                 # semi-conservative replication
    ("9700/12", "November 2017", "24"): ["6.1"],              # semi-conservative replication
    ("9700/11", "June 2018", "22"): ["6.1"],                  # semi-conservative replication (Meselson and Stahl)
    ("9700/11", "June 2018", "33"): ["9.1"],                  # nicotine narrows blood vessels
    ("9700/12", "June 2018", "6"): ["2.1"],                   # Benedict's test by proportional dilution
    ("9700/13", "June 2018", "14"): ["3.1"],                  # timing a catalase reaction
    ("9700/12", "March 2018", "7"): ["2.1"],                  # serial dilution of glucose
    ("9700/11", "November 2018", "17"): ["4.2"],              # diffusion into agar blocks
    ("9700/13", "November 2018", "5"): ["1.2"],               # nucleic acid in an animal cell
    ("9700/13", "November 2018", "30"): ["8.2"],              # haemoglobin in active tissues
    ("9700/11", "June 2019", "34"): ["9.1", "8.2"],           # nicotine and carbon monoxide
    ("9700/13", "June 2019", "27"): ["6.1"],                  # semi-conservative replication
    ("9700/43", "June 2019", "7"): ["18.2"],                  # mark-release-recapture
    ("9700/13", "November 2019", "2"): ["1.1"],               # nanometres in a millimetre
    ("9700/13", "November 2019", "22"): ["6.1"],              # semi-conservative replication
    ("9700/13", "November 2019", "37"): ["10.2"],             # percentage rise in resistant infections
    ("9700/11", "June 2020", "39"): ["11.2"],                 # immunity from an antitoxin
    ("9700/13", "November 2020", "23"): ["6.1"],              # semi-conservative replication
    ("9700/12", "June 2021", "24"): ["7.2"],                  # trunk diameter and transpiration
    ("9700/12", "June 2021", "31"): ["8.2"],                  # haemoglobin in active tissues
    ("9700/13", "June 2021", "16"): ["4.2"],                  # diffusion into agar blocks
    ("9700/13", "June 2021", "25"): ["7.2"],                  # water uptake and loss in a plant
    ("9700/12", "March 2021", "8"): ["2.2"],                  # structure of α-glucose
    ("9700/11", "November 2021", "4"): ["1.2"],               # nucleic acids in viruses
    ("9700/11", "June 2022", "17"): ["4.2"],                  # diffusion into agar blocks
    ("9700/11", "June 2022", "22"): ["6.1"],                  # semi-conservative replication
    ("9700/12", "March 2022", "40"): ["11.2"],                # immunity at birth
    ("9700/11", "November 2022", "18"): ["5.1"],              # mitosis makes identical cells
    ("9700/12", "November 2022", "7"): ["2.2"],               # the monomer of cellulose
    ("9700/13", "November 2022", "16"): ["4.2"],              # movement through dialysis tubing
    ("9700/13", "November 2022", "24"): ["6.1"],              # semi-conservative replication
    ("9700/11", "November 2023", "10"): ["2.2"],              # fatty acids in oils and fats
    ("9700/11", "November 2023", "16"): ["4.2"],              # surface area : volume ratio
    ("9700/11", "November 2023", "22"): ["6.1"],              # structure of DNA
    ("9700/11", "November 2023", "23"): ["6.1"],              # semi-conservative replication
    ("9700/12", "November 2023", "2"): ["1.1"],               # size from a micrograph
    ("9700/13", "November 2023", "19"): ["4.2"],              # surface area : volume ratio
    ("9700/11", "June 2024", "3"): ["1.2"],                   # nucleic acid in an animal cell
    ("9700/11", "June 2024", "36"): ["10.2"],                 # percentage rise in resistant infections
    ("9700/12", "June 2024", "17"): ["4.2"],                  # surface area : volume and diffusion
    ("9700/13", "June 2024", "7"): ["2.2"],                   # structure of glucose
    ("9700/13", "June 2024", "14"): ["4.2"],                  # surface area : volume and diffusion
    ("9700/11", "June 2025", "11"): ["2.3"],                  # bonds in proteins
    ("9700/12", "June 2025", "3"): ["1.1"],                   # size from a micrograph
    ("9700/12", "March 2025", "24"): ["6.1"],                 # DNA base pairs
    ("9700/12", "November 2025", "19"): ["4.2"],              # surface area : volume and diffusion
}


def topic_of(code):
    return code.split(".")[0]


def spec_nodes():
    """The bank outline's subtopics for questionBankSpecData."""
    out = {}
    for topic, title in TOPIC_TITLES.items():
        out[title.lower().replace(",", "")] = [{"code": code, "title": t}
                                               for code, (t, _) in SUBTOPICS.items() if topic_of(code) == topic]
    return out


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)
