"""Keyword lists for ElevateU's subdivisions of OCR Biology A (H420/H020).

Keys are ElevateU subdivision ids: the OCR outcome code plus the position of
the subdivision in src/lib/questionBankBiology.ts (2.1.1.1 is the first
subdivision of 2.1.1). Each term is a regular expression matched,
case-insensitively and on word boundaries, against a question's text and its
mark scheme. A term's weight defaults to 1; "term:3" weighs it 3.
"""

TOPICS = {
    # 2.1.1 Cell structure
    "2.1.1.1": ["light microscope", "microscop(e|y)", "slides?", "stain(s|ing|ed)?", "eyepiece graticule:3", "stage micrometer:3",
                "differential staining:3", "coverslip:2", "objective lens", "laser scanning", "confocal:2", "drawing"],
    "2.1.1.2": ["magnification:3", "resolution:3", "actual size:2", "image size:3", "scale bar:3", "µm", "micrometres?", "electron micrograph:2",
                "transmission electron:2", "scanning electron:2", "TEM", "SEM"],
    "2.1.1.3": ["organelles?:2", "nucleus", "nucleolus:2", "mitochondri(a|on)", "rough endoplasmic", "smooth endoplasmic", "ribosomes?",
                "lysosomes?:2", "chloroplasts?", "centrioles?:2", "cell wall", "vacuole", "ultrastructure:3", "eukaryotic:2", "nuclear envelope"],
    "2.1.1.4": ["golgi:3", "vesicles?", "secret(ed|ion|ory):2", "protein synthesis and", "exocytosis", "modif(y|ied|ies) proteins?"],
    "2.1.1.5": ["cytoskeleton:4", "microtubules?:3", "microfilaments?:3", "flagell(a|um):2", "cilia:2", "intermediate filaments?:3"],
    "2.1.1.6": ["prokaryot(e|es|ic):4", "bacteri(a|um|al) cells?:2", "plasmids?", "70S:3", "80S:3", "circular DNA:2", "murein", "peptidoglycan"],

    # 2.1.2 Biological molecules
    "2.1.2.1": ["water:1", "hydrogen bond(s|ing)?:2", "polar(ity)?:2", "specific heat:4", "latent heat:4", "solvent:2", "cohesion:3", "surface tension:3", "dipole:3"],
    "2.1.2.2": ["monomers?:3", "polymers?:2", "condensation reaction:3", "hydrolysis:2", "elements:2", "carbon, hydrogen"],
    "2.1.2.3": ["glucose", "α-glucose:3", "β-glucose:3", "alpha glucose:3", "beta glucose:3", "ribose:2", "starch:2", "glycogen:2", "cellulose:3",
                "amylose:3", "amylopectin:3", "glycosidic:4", "disaccharides?:3", "monosaccharides?:3", "polysaccharides?:3", "sucrose", "maltose:2", "lactose", "carbohydrates?:2"],
    "2.1.2.4": ["lipids?:3", "triglycerides?:4", "phospholipids?:2", "fatty acids?:3", "glycerol:2", "ester bonds?:4", "cholesterol:2", "saturated:2", "unsaturated:2", "steroid"],
    "2.1.2.5": ["amino acids?:2", "peptide bonds?:3", "primary structure:3", "secondary structure:3", "tertiary structure:3", "quaternary structure:3",
                "α-helix:3", "alpha helix:3", "β-pleated:3", "pleated sheet:3", "disulfide:3", "disulphide:3", "R group:2", "globular:3", "fibrous:3",
                "haemoglobin:1", "collagen:3", "keratin:3", "elastin:3", "ionic bonds?", "polypeptides?:2"],
    "2.1.2.6": ["inorganic ions?:4", "cations?:2", "anions?:2", "Ca2\\+", "phosphate ions?:2", "nitrate ions?:2", "hydrogencarbonate", "ammonium ions?"],
    "2.1.2.7": ["Benedict'?s?:4", "biuret:4", "iodine:3", "emulsion test:4", "reducing sugars?:3", "non-reducing:3", "chromatography:4", "Rf:4",
                "colorimet(er|ry):3", "biosensors?:3", "reagent test strips?:3", "solvent front:4", "ethanol emulsion:3"],

    # 2.1.3 Nucleotides and nucleic acids
    "2.1.3.1": ["nucleotides?:3", "ATP:2", "ADP:2", "phosphodiester:2", "pentose:3", "deoxyribose:2", "phosphorylated nucleotides?:3", "adenosine"],
    "2.1.3.2": ["DNA structure", "double helix:3", "base pairs?:2", "complementary base:3", "purines?:3", "pyrimidines?:3", "adenine:2", "thymine:2",
                "guanine:2", "cytosine:2", "uracil:2", "antiparallel:3", "DNA extraction|extract(ing)? DNA:4", "polynucleotides?:3"],
    "2.1.3.3": ["semi-?conservative:5", "replication:3", "DNA polymerase:3", "helicase:4", "DNA ligase", "Meselson:5", "replication fork"],
    "2.1.3.4": ["genetic code:4", "transcription:3", "translation:3", "codons?:3", "anticodons?:4", "mRNA:2", "tRNA:3", "triplet:3", "degenerate:4",
                "RNA polymerase:3", "non-overlapping:3", "start codon", "stop codon"],

    # 2.1.4 Enzymes
    "2.1.4.1": ["enzymes?:1", "intracellular:2", "extracellular:2", "catalase", "amylase", "trypsin", "metabolic reactions?:2", "biological catalysts?:3", "catalys(e|t)"],
    "2.1.4.2": ["active sites?:3", "lock and key:4", "induced fit:4", "specificity:2", "enzyme-substrate complex(es)?:3", "activation energy:3", "complementary shape:2"],
    "2.1.4.3": ["temperature coefficient:4", "Q10:5", "optimum:2", "denatur(e|ed|ation):3", "substrate concentration:3", "enzyme concentration:3", "pH:1", "kinetic energy:1"],
    "2.1.4.4": ["inhibitors?:3", "competitive:3", "non-competitive:4", "cofactors?:4", "coenzymes?:4", "prosthetic groups?:4", "end-product inhibition:4",
                "precursor activation:4", "allosteric:3", "irreversible:2", "reversible:2"],
    "2.1.4.5": ["initial rate:4", "rate of reaction:3", "tangent:3", "reaction rate:3", "product formed:2", "1/t", "volume of oxygen:2"],

    # 2.1.5 Plasma membranes
    "2.1.5.1": ["fluid mosaic:5", "phospholipid bilayer:3", "glycoproteins?:3", "glycolipids?:3", "channel proteins?:2", "carrier proteins?:1",
                "cholesterol:1", "intrinsic proteins?:3", "extrinsic proteins?:3", "membranes?:1", "cell signalling:1"],
    "2.1.5.2": ["permeability:4", "beetroot:5", "solvents?:1", "betalain|pigment leak", "membrane damage"],
    "2.1.5.3": ["diffusion:3", "facilitated diffusion:4", "concentration gradient:2", "surface area to volume:2", "rate of diffusion:3", "agar (cubes?|blocks?):3"],
    "2.1.5.4": ["active transport:4", "endocytosis:4", "exocytosis:3", "phagocytosis:1", "pinocytosis:4", "carrier proteins?:2", "sodium-potassium pump:3"],
    "2.1.5.5": ["osmosis:4", "water potential:4", "plasmolys(is|ed):4", "turgid:3", "haemoly(sis|sed):3", "crenated:3", "hypotonic:2", "hypertonic:2", "isotonic:2",
                "potato cylinders?|potato chips?:3", "sucrose solutions?:2", "kPa:1"],

    # 2.1.6 Cell division, cell diversity and cellular organisation
    "2.1.6.1": ["cell cycle:4", "mitosis:3", "mitotic:3", "interphase:3", "prophase:2", "metaphase:2", "anaphase:2", "telophase:2", "cytokinesis:3",
                "checkpoints?:3", "G1|G2:2", "S phase:3", "root tip:3", "chromatids?:2", "spindle:2", "mitotic index:5", "centromere:2"],
    "2.1.6.2": ["meiosis:4", "meiotic:4", "haploid:3", "diploid:2", "crossing over:4", "independent assortment:4", "homologous:3", "gametes?:2", "bivalents?:3", "chiasma(ta)?:4"],
    "2.1.6.3": ["specialis(ed|ation):3", "tissues?:2", "organs?:1", "organ systems?:3", "erythrocytes?:2", "neutrophils?:1", "squamous:3", "ciliated:3",
                "palisade:2", "guard cells?:2", "root hair cells?:2", "sperm cells?:2", "cartilage:3", "muscle tissue:2", "epithelium:2", "xylem:1", "phloem:1"],
    "2.1.6.4": ["stem cells?:5", "totipotent:5", "pluripotent:5", "multipotent:5", "unipotent:4", "differentiat(e|ion|ed):3", "bone marrow:2", "meristem:3", "cambium:3"],

    # 3.1.1 Exchange surfaces
    "3.1.1.1": ["surface area to volume:4", "SA ?: ?V(OL)?:4", "metabolic rate:2", "exchange surfaces?:3", "specialised exchange:3", "diffusion distance:2"],
    "3.1.1.2": ["alveol(i|us|ar):3", "gas exchange:3", "trachea:2", "bronchi(oles?)?:3", "goblet cells?:3", "cartilage:2", "smooth muscle:1", "elastic fibres?:3", "surfactant:3"],
    "3.1.1.3": ["ventilation:4", "spirometer:5", "vital capacity:5", "tidal volume:5", "breathing rate:3", "inspiration|inhalation:3", "expiration|exhalation:3",
                "diaphragm:3", "intercostal:3", "residual volume:4", "oxygen uptake:3", "lung volumes?:4"],
    "3.1.1.4": ["fish:3", "gills?:4", "lamellae:4", "filaments?:2", "operculum:4", "countercurrent:5", "insects?:2", "spiracles?:5", "tracheoles?:5", "tracheal:3", "buccal:4"],

    # 3.1.2 Transport in animals
    "3.1.2.1": ["circulatory system:4", "double circulation:4", "single circulation:4", "open circulat(ory|ion):4", "closed circulat(ory|ion):4",
                "arter(y|ies|ioles?):3", "veins?:2", "venules?:3", "capillar(y|ies):2", "blood vessels?:3", "elastic tissue:2", "lumen:2", "valves?:1"],
    "3.1.2.2": ["tissue fluid:5", "lymph:4", "plasma:2", "hydrostatic pressure:4", "oncotic:5", "lymphatic:3", "blood:1"],
    "3.1.2.3": ["heart:2", "cardiac cycle:5", "atri(a|um|al):3", "ventric(le|les|ular):3", "systole:4", "diastole:4", "atrioventricular valves?:3",
                "semilunar:4", "septum:3", "aorta:2", "pulmonary:2", "coronary:2", "dissection:1", "cardiac muscle:3"],
    "3.1.2.4": ["heart rate:4", "sinoatrial|SAN:5", "atrioventricular node|AVN:5", "bundle of His:5", "Purkyne|Purkinje:5", "ECG|electrocardiogram:5",
                "myogenic:5", "tachycardia:4", "bradycardia:4", "ectopic:4", "fibrillation:4", "cardiovascular centre:4"],
    "3.1.2.5": ["haemoglobin:3", "oxyhaemoglobin:4", "dissociation curve:5", "Bohr:5", "partial pressure:3", "carbonic anhydrase:4", "chloride shift:5",
                "fetal haemoglobin:5", "carbon dioxide transport", "hydrogencarbonate:2", "affinity:3"],

    # 3.1.3 Transport in plants
    "3.1.3.1": ["xylem:3", "phloem:3", "vascular bundles?:4", "sieve tubes?:4", "companion cells?:4", "lignin:3", "pits?:1", "vessel elements?:3", "dicotyledonous:3"],
    "3.1.3.2": ["transpiration:5", "potometer:6", "stomata:2", "stomatal:2", "cohesion-tension:5", "root pressure:4", "apoplast:4", "symplast:4",
                "Casparian strip:5", "endodermis:3", "root hair:2", "water uptake:3", "humidity:2", "wind speed|air movement:2"],
    "3.1.3.3": ["xerophytes?:6", "hydrophytes?:6", "marram:6", "sunken stomata:5", "rolled leaves:4", "hairs:1", "water lil(y|ies):4", "aerenchyma:5", "cactus|cacti:4", "succulent:3"],
    "3.1.3.4": ["translocation:6", "assimilates?:5", "sources?:2", "sinks?:2", "mass flow:3", "sucrose:2", "loading:2", "aphids?:4", "ringing:4"],

    # 4.1.1 Communicable diseases
    "4.1.1.1": ["pathogens?:3", "bacteria", "virus(es)?:2", "fungi|fungus|fungal:2", "protoctist(a|s)?:3", "tuberculosis|TB:3", "malaria:3", "HIV|AIDS:3",
                "influenza:3", "ring rot:4", "tobacco mosaic:4", "potato blight:4", "black sigatoka:5", "athlete'?s foot:4", "Plasmodium:4",
                "transmission:3", "vectors?:3", "communicable:3", "infect(ed|ion|ious):2", "spread:1"],
    "4.1.1.2": ["callose:5", "physical defences?:3", "chemical defences?:3", "plant defences?:4", "skin:2", "mucous membranes?:3", "blood clotting:4", "clotting:3",
                "inflammation:3", "expulsive reflexes:4", "lysozyme:3", "platelets?:3", "wound repair:3", "tylose:4", "necrosis:3", "stomatal closure:3"],
    "4.1.1.3": ["phagocytes?:4", "phagocytosis:4", "neutrophils?:3", "macrophages?:4", "phagosomes?:5", "phagolysosomes?:5", "opsonins?:4",
                "antigen-presenting:4", "cytokines?:3", "non-specific:3", "innate:3", "lysosom(e|al) enzymes:2"],
    "4.1.1.4": ["lymphocytes?:3", "T cells?:3", "B cells?:3", "T helper:4", "T killer:4", "T regulatory:4", "plasma cells?:4", "memory cells?:4",
                "clonal (selection|expansion):5", "primary (immune )?response:4", "secondary (immune )?response:4", "specific immune:3", "cell-mediated:4",
                "humoral:4", "autoimmune:4", "interleukins?:4"],
    "4.1.1.5": ["antibod(y|ies):3", "agglutinins?:5", "antitoxins?:5", "opsonins?:2", "variable region:5", "constant region:5", "antigen-binding:4",
                "active immunity:5", "passive immunity:5", "natural immunity:4", "artificial immunity:4", "antigens?:2", "colostrum|breast milk:3"],
    "4.1.1.6": ["vaccin(e|es|ation|ated):5", "herd immunity:5", "epidemics?:3", "pandemics?:3", "ring vaccination:5", "medicines?:3", "pharmacogenetics:5",
                "personalised medicine:4", "synthetic biology:4", "penicillin:2", "possible sources of medicines:5", "drugs?:2"],
    "4.1.1.7": ["antibiotics?:5", "resistan(t|ce):3", "MRSA:5", "C\\. ?difficile|Clostridium:5", "penicillin:3", "zones? of inhibition:4", "antibiotic resistance:5"],

    # 4.2.1 Biodiversity
    "4.2.1.1": ["biodiversity:3", "habitat diversity:5", "species diversity:5", "genetic diversity:5", "species richness:4", "species evenness:4"],
    "4.2.1.2": ["Simpson'?s?( index)?( of diversity)?:6", "index of diversity:5", "quadrats?:3", "transects?:3", "random sampling:4", "systematic sampling:4",
                "opportunistic sampling:4", "stratified:3", "pooters?:4", "sweep nets?:4", "pitfall traps?:4", "kick sampling:4", "Tullgren:4",
                "polymorphic:3", "proportion of polymorphic gene loci:6", "heterozygosity:4", "sampling:2", "Lincoln index|mark-release-recapture:3"],
    "4.2.1.3": ["human population growth:4", "monoculture:4", "climate change:3", "deforestation:3", "habitat loss|destruction:3", "biodiversity loss:4",
                "extinction:2", "endangered:2", "agriculture:2"],
    "4.2.1.4": ["in situ:5", "ex situ:5", "conservation:3", "seed banks?:5", "botanic gardens?:4", "zoos?:3", "captive breeding:5", "marine conservation zones?:5",
                "wildlife reserves?:4", "CITES:6", "Rio Convention|CBD:5", "Countryside Stewardship|CSS:5", "ecosystem services:4", "aesthetic:3", "economic reasons:2"],

    # 4.2.2 Classification and evolution
    "4.2.2.1": ["classification:4", "taxonomic:4", "taxonomy:4", "kingdoms?:3", "domains?:3", "genus:3", "binomial:5", "phylogen(y|etic|etics):5",
                "Archaea:4", "Eukarya:4", "Prokaryotae:4", "Protoctista:3", "hierarchy:2", "phylum:3", "family:1", "order:1"],
    "4.2.2.2": ["evolution:3", "fossils?:4", "comparative anatomy:5", "comparative biochemistry:5", "Darwin:4", "Wallace:4", "homologous structures?:3",
                "evidence for evolution:5", "cytochrome c:4"],
    "4.2.2.3": ["variation:3", "continuous variation:4", "discontinuous variation:4", "interspecific:4", "intraspecific:4", "adaptations?:3", "anatomical:3",
                "behavioural:3", "physiological:2", "convergent evolution:5", "natural selection:3", "t-test|Student'?s t:4", "Spearman'?s?:5", "standard deviation:2",
                "pesticide resistance:4", "marsupial|placental:3"],

    # 5.1.1 Communication and homeostasis
    "5.1.1.1": ["cell signalling:4", "communication systems?:4", "paracrine|endocrine:2", "neuronal and hormonal:3", "coordinat(e|ion):1"],
    "5.1.1.2": ["homeostasis:4", "negative feedback:5", "positive feedback:5", "receptors?:1", "effectors?:2", "set point|norm:2"],
    "5.1.1.3": ["thermoregulation:6", "ectotherms?:6", "endotherms?:6", "body temperature:4", "vasodilation|vasoconstriction:5", "shivering:5", "sweating|sweat:4",
                "hypothalamus:2", "basking:4", "hair erector|erector pili:4", "core temperature:4", "peripheral temperature receptors:5"],

    # 5.1.2 Excretion
    "5.1.2.1": ["excretion:4", "liver:3", "hepatocytes?:5", "deamination:5", "ornithine cycle:6", "urea:3", "detoxif(y|ication):5", "Kupffer:5", "hepatic:4",
                "sinusoids?:4", "alcohol dehydrogenase:4", "bile:3", "lobules?:4"],
    "5.1.2.2": ["kidneys?:3", "nephrons?:5", "glomerul(us|ar|i):5", "Bowman'?s capsule:5", "ultrafiltration:5", "selective reabsorption:5", "proximal convoluted:5",
                "loop of Henle:5", "distal convoluted:4", "podocytes?:5", "glomerular filtration rate|GFR:3", "collecting duct:3", "cortex|medulla:2"],
    "5.1.2.3": ["osmoregulation:6", "ADH|antidiuretic:6", "aquaporins?:5", "osmoreceptors?:5", "posterior pituitary:4", "collecting duct:3", "blood water potential:4"],
    "5.1.2.4": ["kidney failure:6", "renal failure:6", "dialysis:6", "haemodialysis:6", "peritoneal:5", "kidney transplants?:6", "GFR:3"],
    "5.1.2.5": ["pregnancy test:6", "hCG:6", "anabolic steroids?:6", "drug test(ing|s)?:5", "urine test(ing|s)?:4", "monoclonal antibod(y|ies):3", "gas chromatography:4"],

    # 5.1.3 Neuronal communication
    "5.1.3.1": ["sensory receptors?:4", "Pacinian:6", "transducers?:4", "generator potential:5", "neurones?:3", "sensory neurones?:3", "motor neurones?:3",
                "relay neurones?:3", "myelin(ated)?:2", "Schwann:3"],
    "5.1.3.2": ["resting potential:5", "action potential:4", "depolaris(e|ation|ed):4", "repolaris(e|ation|ed):4", "hyperpolaris(e|ation|ed):4",
                "voltage-gated:4", "sodium(-| )potassium pump:3", "refractory period:4", "all-or-nothing:4", "threshold:2", "mV:2"],
    "5.1.3.3": ["saltatory:6", "nodes of Ranvier:6", "myelin(ated)? sheath:4", "conduction velocity|speed of conduction:4", "impulse transmission:3"],
    "5.1.3.4": ["synapses?:4", "synaptic:4", "neurotransmitters?:5", "acetylcholine|ACh:4", "cholinergic:5", "acetylcholinesterase:5", "presynaptic:5",
                "postsynaptic:5", "summation:5", "spatial summation:5", "temporal summation:5", "synaptic cleft:5", "calcium ions?:2", "neuromuscular:3"],

    # 5.1.4 Hormonal communication
    "5.1.4.1": ["endocrine:4", "hormones?:2", "adrenal glands?:6", "adrenaline:4", "adrenal (cortex|medulla):6", "first messenger|second messenger:5",
                "cyclic AMP|cAMP:5", "adenylyl cyclase:5", "steroid hormones?:3", "glucocorticoids?|mineralocorticoids?|cortisol|aldosterone:4"],
    "5.1.4.2": ["pancreas:4", "islets of Langerhans:6", "alpha cells?|α cells?:4", "beta cells?|β cells?:4", "insulin:3", "glucagon:4", "blood glucose:4",
                "glycogenesis:5", "glycogenolysis:5", "gluconeogenesis:5", "exocrine:4", "acinar|acini:5"],
    "5.1.4.3": ["diabetes:6", "type 1:5", "type 2:5", "insulin resistan(t|ce):4", "insulin injections?:4", "stem cell therapy:3", "GM bacteria.*insulin|human insulin:3"],

    # 5.1.5 Plant and animal responses
    "5.1.5.1": ["tropisms?:5", "phototropism:6", "geotropism|gravitropism:6", "plant responses?:4", "abiotic stress:4", "herbivory:4", "chemical defences:3",
                "folding (of leaves|in response)|Mimosa:4", "tannins|alkaloids|pheromones:3"],
    "5.1.5.2": ["auxins?:5", "gibberellins?:6", "abscisic acid|ABA:5", "ethene:5", "cytokinins?:5", "apical dominance:6", "leaf loss|abscission:5",
                "stem elongation:5", "seed germination:3", "commercial use of plant hormones:5", "rooting powder|ripening:4", "IAA:5"],
    "5.1.5.3": ["central nervous system:3", "peripheral nervous:4", "autonomic:5", "sympathetic:4", "parasympathetic:4", "somatic:3", "cerebrum:5",
                "cerebellum:5", "medulla oblongata:5", "hypothalamus:3", "pituitary:3", "reflex(es)?:4", "knee jerk|blinking:5", "fight or flight:5", "brain:2"],
    "5.1.5.4": ["muscles?:2", "skeletal muscle:4", "smooth muscle:2", "sarcomeres?:6", "actin:4", "myosin:5", "sliding filament:6", "sarcoplasmic:5",
                "tropomyosin:6", "troponin:6", "creatine phosphate:5", "neuromuscular junction:5", "myofibrils?:5", "A band|I band|H zone|Z line:5", "muscle contraction:4", "involuntary:2"],

    # 5.2.1 Photosynthesis
    "5.2.1.1": ["photosynthesis:2", "autotrophs?:5", "heterotrophs?:5", "interrelationship:3", "compensation point:6"],
    "5.2.1.2": ["chloroplasts?:3", "grana|granum:5", "thylakoids?:4", "stroma:3", "photosynthetic pigments?:6", "chlorophyll:3", "carotenoids?:5",
                "accessory pigments?:5", "photosystems?:3", "absorption spectrum|action spectrum:5", "thin layer chromatography|TLC:4"],
    "5.2.1.3": ["light-dependent:6", "photolysis:6", "photophosphorylation:6", "cyclic:2", "non-cyclic:5", "electron transport chain:2", "NADP:4", "reduced NADP:4", "oxygen evolved:2"],
    "5.2.1.4": ["Calvin cycle:6", "light-independent:6", "RuBP:6", "RuBisCO:6", "GP|glycerate 3-phosphate:6", "TP|triose phosphate:5", "carbon fixation|fix(es|ed) carbon dioxide:5"],
    "5.2.1.5": ["limiting factors?:6", "light intensity:4", "carbon dioxide concentration:4", "Elodea|Cabomba|pondweed:5", "rate of photosynthesis:5", "photosynthometer:6",
                "hydrogencarbonate indicator:4", "DCPIP:4", "oxygen production:3", "inverse square:4"],

    # 5.2.2 Respiration
    "5.2.2.1": ["mitochondri(a|on|al):3", "cristae:5", "matrix:3", "inner membrane:2", "intermembrane space:3", "ATP synthase:2", "respiration:2"],
    "5.2.2.2": ["glycolysis:6", "pyruvate:3", "phosphorylation of glucose:4", "hexose bisphosphate:5", "triose phosphate:2", "net (gain|yield) of ATP:3"],
    "5.2.2.3": ["link reaction:6", "Krebs cycle:6", "acetyl ?CoA:5", "oxaloacetate:5", "citrate:5", "decarboxylation:4", "dehydrogenation:4", "coenzyme A:4", "reduced FAD|FAD:3", "reduced NAD|NAD:2"],
    "5.2.2.4": ["oxidative phosphorylation:6", "chemiosmosis:6", "electron transport chain:3", "proton gradient:4", "protons?:2", "final electron acceptor:5",
                "ATP synthase:3", "uncouplers?|cyanide:3"],
    "5.2.2.5": ["anaerobic respiration:6", "lactate:5", "lactic acid:5", "alcoholic fermentation:5", "ethanal:5", "ethanol:3", "yeast:3", "fermentation:3", "anaerobic:3", "oxygen debt:4"],
    "5.2.2.6": ["respiratory substrates?:6", "respiratory quotient|RQ:6", "respirometers?:6", "energy values?:4", "kJ ?g:4", "lipids? as respiratory:4", "soda lime:4",
                "rate of respiration:4"],

    # 6.1.1 Cellular control
    "6.1.1.1": ["mutations?:3", "point mutations?:5", "substitution:4", "insertion:3", "deletion:3", "frameshift:6", "silent mutation:5", "nonsense mutation:5",
                "missense mutation:5", "mutagens?:5", "sickle cell:3"],
    "6.1.1.2": ["gene expression:5", "lac operon:6", "operons?:5", "transcription factors?:5", "repressor:4", "promoter:3", "operator:4", "lactose:2", "β-galactosidase:4",
                "introns?:5", "exons?:5", "splicing:5", "post-transcriptional:5", "post-translational:5", "cyclic AMP|cAMP:3", "epigenetic:3"],
    "6.1.1.3": ["homeobox:7", "Hox:6", "body plan:5", "homeotic:6", "segmentation:4", "Drosophila:3"],
    "6.1.1.4": ["apoptosis:6", "programmed cell death:6", "development of body plan|morphogenesis:4", "stress.*development|internal and external stimuli:3"],

    # 6.1.2 Patterns of inheritance
    "6.1.2.1": ["monohybrid:6", "dihybrid:6", "codominan(t|ce):6", "multiple alleles:6", "epistasis:6", "epistatic:6", "genotypes?:3", "phenotypes?:2",
                "homozygous:3", "heterozygous:3", "dominant:3", "recessive:3", "F1|F2:3", "ratio:2", "test cross:4", "autosomal linkage|linkage:4", "genetic diagram:5"],
    "6.1.2.2": ["sex[- ]link(ed|age):7", "X chromosome:5", "Y chromosome:4", "haemophilia:5", "colour blind(ness)?:5", "carriers?:3", "X\\^?[A-Za-z] ?X:3"],
    "6.1.2.3": ["chi[- ]squared?:7", "χ2|χ²:7", "expected (values?|numbers?):3", "observed:2", "degrees of freedom:4", "critical value:4", "null hypothesis:3"],
    "6.1.2.4": ["allele frequenc(y|ies):6", "Hardy[- ]Weinberg:7", "genetic drift:6", "founder effect:6", "genetic bottleneck|bottleneck:6", "speciation:6",
                "allopatric:6", "sympatric:6", "reproductive isolation:5", "gene pool:5", "stabilising|directional|disruptive selection:5", "isolating mechanisms:5"],
    "6.1.2.5": ["artificial selection:6", "selective breeding:6", "inbreeding:4", "gene banks?:3", "domestic(ated)? (animals|breeds)|breeders?:3", "ethical considerations.*breeding:4"],

    # 6.1.3 Manipulating genomes
    "6.1.3.1": ["sequencing:5", "genome:3", "next[- ]generation:5", "Sanger:5", "bioinformatics:6", "computational biology:6", "proteome:5", "synthetic biology:4",
                "genome sequencing:5", "epidemiolog(y|ical):2", "sequence data:4"],
    "6.1.3.2": ["DNA profiling:6", "PCR|polymerase chain reaction:6", "electrophoresis:6", "primers?:4", "Taq polymerase:5", "short tandem repeats|STR:5", "forensic:4",
                "DNA fragments?:3", "gel:2", "VNTRs?:5", "satellite DNA:4", "annealing:4"],
    "6.1.3.3": ["genetic engineering:6", "genetically modified|GM:5", "recombinant:5", "restriction enzymes?|restriction endonucleases?:5", "sticky ends:5", "DNA ligase:4",
                "vectors?:2", "plasmids?:3", "electroporation:5", "transformed:3", "marker genes?:4", "Bt crops?|Golden Rice|pathogen-resistant crops:5", "reverse transcriptase:4"],
    "6.1.3.4": ["gene therapy:7", "somatic cell gene therapy:7", "germ line:6", "germline:6", "liposomes:4", "ethical (issues|concerns|considerations):3", "cystic fibrosis:3", "patenting:4"],

    # 6.2.1 Cloning and biotechnology
    "6.2.1.1": ["natural cloning:6", "vegetative propagation:6", "cuttings?:5", "micropropagation:7", "tissue culture:6", "explants?:6", "callus:6", "suckers|runners|bulbs:4", "plant cloning:5"],
    "6.2.1.2": ["cloning animals|animal cloning:7", "artificial twinning:7", "somatic cell nuclear transfer|SCNT:7", "enucleated:6", "reproductive cloning:6", "Dolly:6", "clones?:2"],
    "6.2.1.3": ["biotechnology:5", "microorganisms?:3", "fermentation:3", "fermenters?:6", "batch culture:6", "continuous culture:6", "aseptic:6", "agar plates?:4",
                "standard growth curve|growth curve:5", "lag phase|log phase|stationary phase|death phase:6", "bioremediation:6", "serial dilution:5", "inoculat(e|ing|ion):4",
                "colonies:4", "yeast:2", "penicillin production|insulin production:4", "culturing:5", "Quorn|mycoprotein:5"],
    "6.2.1.4": ["immobilised enzymes?:8", "immobilis(ed|ation):6", "alginate:6", "beads:4", "lactose-free|glucose isomerase|penicillin acylase:6"],

    # 6.3.1 Ecosystems
    "6.3.1.1": ["ecosystems?:3", "succession:6", "pioneer species:6", "climax community:6", "seral stages?:6", "deflected succession:6", "biotic factors?:4", "abiotic factors?:4",
                "primary succession|secondary succession:6", "sand dunes?:3"],
    "6.3.1.2": ["food chains?:5", "food webs?:5", "trophic levels?:6", "biomass:5", "energy transfer:5", "efficiency of energy transfer:6", "producers?:3", "consumers?:3",
                "primary productivity|net productivity|NPP|GPP:6", "pyramids?:3"],
    "6.3.1.3": ["nitrogen cycle:7", "carbon cycle:7", "nitrogen fixation:6", "nitrification:6", "denitrification:6", "ammonification:6", "Rhizobium:5", "Nitrosomonas|Nitrobacter:6",
                "decomposers?:5", "decomposition:5", "recycling:3", "root nodules:5", "saprotrophs?|saprobionts?:5"],
    "6.3.1.4": ["distribution and abundance:6", "abundance:4", "percentage cover:5", "ACFOR:6", "belt transect:5", "line transect:5", "Lincoln index:6",
                "capture-recapture|mark-release-recapture:6", "estimated population|population size:3", "fieldwork:4", "quadrats?:3"],

    # 6.3.2 Populations and sustainability
    "6.3.2.1": ["population growth:4", "carrying capacity:6", "limiting factors?:3", "predator[- ]prey:7", "predation:5", "interspecific competition:6",
                "intraspecific competition:6", "competition:3", "sigmoid:4", "density-dependent|density-independent:5", "Paramecium:4"],
    "6.3.2.2": ["sustainab(le|ility):4", "sustainable management:6", "coppicing:7", "rotational felling|selective felling:6", "fishing quotas?|fish stocks:6", "timber production:5",
                "mesh size:5", "fish farming:5", "managing ecosystems:5", "preservation:4", "conservation:2"],
    "6.3.2.3": ["Galapagos:7", "Masai Mara:7", "Terai:7", "Lake District:6", "Snowdonia:6", "Antarctic:5", "Peat bogs?:5", "conflict between conservation:6",
                "human activities:3", "ecotourism|tourism:5", "environmental impact:4", "management of an environmentally sensitive:6"],
}
