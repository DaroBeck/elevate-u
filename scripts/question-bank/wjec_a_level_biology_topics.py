"""WJEC (2400/1400) and Eduqas (B400/A400) AS and A Level Biology topics, as the bank's outline numbers
them (each specification's own numbers: WJEC "1.1" ... "4.5" and options "4.A"-"4.C"; Eduqas core
concepts "C.1"-"C.5", "1.1" ... "3.5" and options "3.A"-"3.C"), each with the words that file a
question under it. The two specifications share their content, so one set of words serves both.
Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths).
Topic tags are ElevateU's estimates, not WJEC's.

The board is chosen with the environment variable BOARD (wjec, the default, or eduqas):

    TOPICS=wjec_a_level_biology_topics BOARD=eduqas python3 build_wjec_gcse_biology.py papers.json out.json
"""
import json
import os
import sys

WORDS = {
    "compounds": ("Chemical elements are joined together to form biological compounds", [
        "inorganic ions?:5", "magnesium|iron|calcium|phosphate ions?:4", "water:1", "dipole|polar:4", "hydrogen bond\\w*:3", "specific heat capacity|latent heat:6", "solvent:4", "cohesion:3",
        "carbohydrates?:4", "monosaccharides?|disaccharides?|polysaccharides?:6", "α-glucose|β-glucose|alpha[- ]glucose|beta[- ]glucose:5", "glycosidic:6", "starch|glycogen|cellulose|chitin:4",
        "amylose|amylopectin:5", "lipids?|triglycerides?|phospholipids?:5", "fatty acids?|glycerol:4", "ester bonds?:5", "saturated|unsaturated:4", "amino acids?:3", "peptide bonds?:5",
        "primary|secondary|tertiary|quaternary structure:5", "globular|fibrous:4", "Benedict'?s|biuret|emulsion test|iodine:5", "reducing sugars?:5", "condensation|hydroly\\w*:3", "disulfide|disulphide:5"]),
    "cells": ("Cell structure and organisation", [
        "organelles?:4", "nucleus|nucleolus|nuclear envelope:3", "rough endoplasmic reticulum|smooth endoplasmic reticulum|RER|SER:4", "Golgi:4", "lysosomes?:4", "mitochondri\\w*:3", "chloroplasts?:3",
        "ribosomes?|70S|80S:3", "centrioles?:5", "prokaryot\\w*|eukaryot\\w*:5", "virus\\w*:3", "plasmids?|capsule|flagell\\w*:3", "tissues?|organs?:2", "electron micrograph:4",
        "magnification:5", "graticule|stage micrometer:6", "actual (size|length|diameter):4", "µm|micrometres?:2", "ultrastructure:5", "epithelial|epithelium:3"]),
    "membranes": ("Cell membranes and transport", [
        "fluid mosaic:7", "phospholipid bilayer:5", "cell (surface )?membranes?|plasma membranes?:3", "glycoproteins?|glycolipids?|cholesterol:3", "channel proteins?|carrier proteins?:5",
        "diffusion|facilitated diffusion:4", "osmosis:5", "water potential:6", "active transport:6", "endocytosis|exocytosis|phagocytosis|pinocytosis:5", "plasmolys\\w*|turgid|flaccid:5",
        "incipient plasmolysis:8", "beetroot:6", "membrane permeability:6", "concentration gradient:3", "solute potential|pressure potential:6", "co-?transport:5"]),
    "enzymes": ("Biological reactions are regulated by enzymes", [
        "enzymes?:3", "active sites?:5", "activation energy:6", "induced[- ]fit|lock and key:6", "enzyme-substrate complex\\w*:6", "substrate:3", "competitive|non-?competitive:5", "inhibit\\w*:4",
        "denatur\\w*:4", "optimum (pH|temperature):4", "rate of (the )?reaction|initial rate:4", "immobilised enzymes?:8", "alginate beads?:7", "biosensors?:6", "catalase|amylase|trypsin|lipase|lactase:3",
        "end-?product inhibition|allosteric:6", "metabolic pathway:4"]),
    "nucleic": ("Nucleic acids and their functions", [
        "nucleotides?:4", "deoxyribose|ribose:4", "phosphodiester:6", "complementary base pair\\w*:4", "double helix:5", "purines?|pyrimidines?:4", "ATP:2", "DNA replication:6", "semi-?conservative:7",
        "DNA polymerase|helicase|ligase:5", "Meselson|Stahl:8", "genetic code:6", "triplets?|codons?:4", "anticodons?:6", "mRNA|tRNA|rRNA:5", "transcription:5", "translation:5", "ribosomes?:2",
        "introns?|exons?|splic\\w*:5", "polypeptides?:2", "degenerate|non-?overlapping|universal:4"]),
    "division": ("Genetic information is copied and passed on to daughter cells", [
        "mitosis:6", "meiosis:6", "cell cycle:6", "interphase|prophase|metaphase|anaphase|telophase:5", "cytokinesis:5", "chromatids?|centromeres?:4", "spindle:3", "homologous chromosomes?:4",
        "crossing over|chiasma\\w*|independent assortment:5", "haploid|diploid:4", "root tips?|squash:5", "mitotic index:8", "cancer|tumours?:3", "daughter cells:3"]),
    "evolution": ("All organisms are related through their evolutionary history", [
        "classif\\w*:5", "taxonom\\w*:5", "domains?|kingdoms?|phyl(um|a)|genus:4", "binomial:5", "phylogen\\w*:6", "species:2", "biodiversity:5", "Simpson'?s|diversity index:7",
        "DNA (sequenc\\w*|hybridisation)|genetic fingerprint\\w*:4", "adaptive radiation:7", "natural selection:4", "evolution\\w*:3", "homologous (structures?|features?)|pentadactyl:6", "convergent:5",
        "kick sampling|pitfall traps?|sweep net\\w*|quadrats?:5"]),
    "gas": ("Adaptations for gas exchange", [
        "gas exchange:6", "alveol\\w*:5", "trachea\\w*|tracheoles?|spiracles?:5", "bronch\\w*:3", "gills?|gill filaments?|lamellae:5", "counter-?current|parallel flow:7", "ventilation|inspiration|expiration:4",
        "intercostal|diaphragm:4", "Amoeba|flatworm|earthworm:4", "stomata|stoma|guard cells?:4", "spongy mesophyll|palisade:3", "surface area to volume|surface area:3", "amphibians?|frogs?:3", "operculum|buccal:5"]),
    "transport": ("Adaptations for transport", [
        "heart:2", "cardiac cycle:7", "atri(um|a)|ventricles?:4", "systole|diastole:5", "valves?:3", "sinoatrial node|SAN|atrioventricular node|AVN|Purkyne|Purkinje|bundle of His:6", "ECGs?:6",
        "arter(y|ies)|veins?|capillar(y|ies):4", "blood pressure:4", "haemoglobin:5", "oxygen dissociation curves?|dissociation curves?:7", "Bohr (effect|shift):7", "chloride shift|carbonic anhydrase:7",
        "tissue fluid:7", "hydrostatic pressure|oncotic:5", "lymph\\w*:5", "double circulat\\w*|single circulat\\w*|open circulat\\w*|closed circulat\\w*:6", "erythrocytes?|red blood cells?:3",
        "xylem:5", "phloem:5", "transpiration:6", "potometer:8", "translocation:6", "mass flow:5", "sieve tubes?|companion cells?:6", "root hair cells?:4", "apoplast|symplast|vacuolar:6",
        "Casparian strip|endodermis:6", "cohesion-?tension|root pressure:6", "xerophyt\\w*|hydrophyt\\w*|marram:6", "sources?|sinks?:2"]),
    "nutrition": ("Adaptations for nutrition", [
        "nutrition:5", "autotroph\\w*|heterotroph\\w*|saprotroph\\w*|saprobiont\\w*:7", "holozoic:7", "parasit\\w*:5", "tapeworm|Taenia|tick|head lice:6", "digest\\w*:5", "ileum|villi|villus|microvilli:5",
        "duodenum|stomach|oesophagus|colon:4", "peristalsis:6", "amylase|maltase|protease|lipase|endopeptidases?|exopeptidases?|pepsin|trypsin:4", "bile:4", "absor\\w*:2", "dentition|teeth|incisors?|molars?|canines?:6",
        "herbivores?|carnivores?|ruminants?|rumen|cellulase:6", "gut:3"]),
    "atp": ("Importance of ATP", [
        "ATP:4", "ADP:4", "ATP synthase:6", "chemiosmo\\w*:7", "proton gradient|proton motive|H\\+ ions? .{0,20}membrane:6", "phosphorylat\\w*:4", "electron (carrier|transport)\\w*:3", "inorganic phosphate|\\bPi\\b:3"]),
    "photosynthesis": ("Photosynthesis uses light energy to synthesise organic molecules", [
        "photosynthesis:4", "light-?dependent|light-?independent:7", "Calvin cycle:7", "RuBP|ribulose bisphosphate:7", "rubisco|RUBISCO:7", "GP|glycerate 3-phosphate|TP|triose phosphate:4",
        "photolysis|photophosphorylation|photosystems?|PSI|PSII:6", "cyclic|non-?cyclic:5", "chlorophyll|carotenoids?|pigments?:4", "chromatography|Rf:5", "absorption spectr\\w*|action spectr\\w*:7",
        "thylakoids?|grana|stroma:5", "NADP:5", "limiting factors?:6", "DCPIP|Hill reaction:6", "compensation point:6", "light intensity:3", "pondweed|Elodea|Cabomba:5",
        "nitrogen|magnesium|phosphate .{0,20}(plants?|deficien\\w*):3"]),
    "respiration": ("Respiration releases chemical energy in biological processes", [
        "respiration:3", "glycolysis:7", "link reaction:7", "Krebs cycle:7", "electron transport chain:6", "oxidative phosphorylation:7", "pyruvate:4", "acetyl ?(CoA|coenzyme A):6", "NAD|FAD:4",
        "anaerobic:5", "lactate|ethanol:4", "respirometers?:7", "respiratory quotient|RQ:7", "respiratory substrates?:6", "yeast:3", "mitochondri\\w*:3", "TTC|methylene blue:6", "decarboxylat\\w*|dehydrogenat\\w*:5"]),
    "microbiology": ("Microbiology", [
        "bacteri(a|um|al):3", "Gram stain\\w*|Gram-?(positive|negative):8", "aseptic:7", "agar:4", "culture\\w*|broth:4", "serial dilution:8", "colon(y|ies):5", "haemocytometer:7", "turbidity|optical density:6",
        "viable (count|cells)|total count:7", "incubat\\w*:4", "lag phase|log phase|exponential|stationary phase|death phase:6", "cocci|bacilli|spirilla:6", "obligate|facultative:5", "Petri dish:3",
        "inoculat\\w*:5", "sterili[sz]\\w*:4", "growth curve:5", "log ?10|logarithm\\w*:3"]),
    "populations": ("Population size and ecosystems", [
        "population (size|growth):5", "carrying capacity:7", "density-?dependent|density-?independent:7", "predat\\w*|prey:4", "competition|competitive exclusion:4", "succession:6", "pioneer|climax:6",
        "trophic levels?:5", "food (chains?|webs?):4", "productivity|NPP|GPP:6", "energy transfer|efficiency:4", "biomass:3", "pyramids?:4", "decomposers?|detritivores?:4",
        "carbon cycle:6", "nitrogen cycle:7", "nitrif\\w*|denitrif\\w*|nitrogen fixation|ammonification|Rhizobium|Nitrosomonas|Nitrobacter:7", "mark-?release-?recapture|Lincoln index:8",
        "quadrats?|transects?:4", "ecosystems?:3", "abiotic|biotic:3", "exponential growth:3", "sigmoid:5"]),
    "impact": ("Human impact on the environment", [
        "extinct\\w*|endangered:5", "conservation:5", "biodiversity:3", "deforestation:6", "agricultur\\w*|farming|monoculture|hedgerows?:4", "climate change|global warming|greenhouse:6",
        "pollution|pollutants?:5", "eutrophication|algal bloom:7", "fertilis\\w*:3", "sustainab\\w*:5", "overfishing|fish stocks?|quotas?:7", "planetary boundar\\w*:8", "CITES|SSSI|ESA|zoos?|seed banks?:6",
        "invasive species|alien species:6", "biofuels?|bioplastics?:4", "habitat (loss|destruction):6", "carbon footprint:6", "mesh size:6"]),
    "kidney": ("Homeostasis and the kidney", [
        "homeosta\\w*:6", "negative feedback:5", "kidneys?:5", "nephrons?:6", "glomerul\\w*:6", "Bowman'?s capsule:7", "ultrafiltration|selective reabsorption:7", "loop of Henle:8",
        "collecting duct|distal|proximal convoluted tubule:6", "ADH|antidiuretic:7", "osmoregulat\\w*|osmoreceptors?:7", "urea|urine|ammonia|uric acid:4", "dialysis|kidney (failure|transplant):6",
        "excret\\w*:4", "countercurrent multiplier:7", "desert|kangaroo rat:4", "hypothalamus|posterior pituitary:4"]),
    "nervous": ("The nervous system", [
        "neurones?:3", "nerve impulses?:5", "action potentials?:6", "resting potential:7", "depolari[sz]\\w*|repolari[sz]\\w*|hyperpolari[sz]\\w*:6", "sodium ions?|potassium ions?:4",
        "voltage-?gated:5", "refractory period:6", "myelin\\w*|saltatory|nodes? of Ranvier|Schwann cells?:6", "synap\\w*:6", "neurotransmitters?|acetylcholine|noradrenaline:5",
        "acetylcholinesterase:6", "summation:5", "reflex\\w*:6", "Hydra|nerve net:7", "organophosphates?|nicotine|cobra venom|curare|drugs?:3", "threshold|all-?or-?nothing:5", "axons?|dendrites?:3"]),
    "humanrepro": ("Sexual reproduction in humans", [
        "testes|testis|seminiferous|epididymis|ovar(y|ies)|oviducts?|uterus:5", "gametogenesis|oogenesis|spermatogenesis:8", "oocytes?|sperm\\w*|ova|ovum:4", "follicles?|corpus luteum:6",
        "FSH|LH|oestrogen|progesterone|testosterone|hCG:6", "menstrual cycle:7", "fertilisation:4", "acrosome|zona pellucida|cortical:6", "implantation|blastocyst:6", "placenta:5", "pregnan\\w*:4", "Sertoli|Leydig:6"]),
    "plantrepro": ("Sexual reproduction in plants", [
        "flower\\w*:4", "pollinat\\w*:7", "pollen:5", "anthers?|stamens?|carpels?|stigma|style|ovule|ovary:4", "double fertilisation:9", "embryo sac:7", "seeds?:3", "germinat\\w*:5", "endosperm|cotyledons?:6",
        "wind-?pollinated|insect-?pollinated:7", "self-?pollination|cross-?pollination:7", "fruit:3", "gibberellin\\w*|amylase:3", "dormancy:4", "dispersal:5"]),
    "inheritance": ("Inheritance", [
        "monohybrid|dihybrid:7", "genotypes?|phenotypes?:4", "homozygo\\w*|heterozygo\\w*:5", "dominant|recessive:4", "codominan\\w*:7", "sex-?link\\w*:7", "X chromosome|Y chromosome:4",
        "genetic (crosses?|diagrams?):6", "pedigree:6", "linkage|linked:5", "chi[- ]squared|χ2|χ²:8", "expected (ratio|numbers?):5", "9 ?: ?3 ?: ?3 ?: ?1|3 ?: ?1:5", "mutations?:3",
        "Down'?s syndrome|non-?disjunction|aneuploid\\w*|polyploid\\w*:6", "epistasis:6", "carcinogens?|mutagens?:4", "epigenetic\\w*|methylat\\w*:5"]),
    "variation": ("Variation and evolution", [
        "continuous variation|discontinuous variation:7", "variation:3", "natural selection:6", "selection pressure:5", "stabilising|directional|disruptive selection:7", "gene pools?:6",
        "allele frequenc\\w*:6", "Hardy\\W{0,2}Weinberg:10", "genetic drift|founder effect|bottleneck:7", "speciation:7", "allopatric|sympatric:7", "isolat\\w*:4", "adaptations?:3",
        "antibiotic resistan\\w*|warfarin resistan\\w*|peppered moth:5", "p ?\\+ ?q|2pq:6"]),
    "application": ("Application of reproduction and genetics", [
        "Human Genome Project|genome sequencing:7", "genetic engineering|genetically modified|GM:6", "recombinant:6", "restriction (endo)?nucleases?|restriction enzymes?:6", "ligase:5",
        "plasmids?|vectors?:4", "PCR|polymerase chain reaction:7", "electrophoresis:6", "genetic fingerprint\\w*|genetic profil\\w*|DNA profil\\w*:7", "gene therapy:7", "stem cells?:6",
        "totipoten\\w*|pluripoten\\w*|multipoten\\w*:6", "cloning|clones?:5", "therapeutic cloning:7", "CRISPR:7", "genetic screening:6", "DNA sequencing:5", "SNPs?:5", "golden rice|Bt|insect resistan\\w*:5",
        "personalised medicine|genomics:6", "short tandem repeats?|STRs?|VNTRs?:7"]),
    "immunology": ("Immunology and disease", [
        "pathogens?:4", "cholera|tuberculosis|TB|smallpox|influenza|malaria|HIV|AIDS|rotavirus:6", "antibiotics?:5", "penicillin|tetracycline:5", "antibiotic resistan\\w*|MRSA:6", "bactericidal|bacteriostatic:6",
        "immune (system|response):4", "phagocyt\\w*:5", "B cells?|T cells?|lymphocytes?:5", "antigens?|antibod(y|ies):5", "plasma cells?|memory cells?:6", "vaccin\\w*:6", "herd immunity:6",
        "active immunity|passive immunity:6", "epidemic|pandemic|endemic:5", "Plasmodium|mosquito\\w*|vector:4", "transmission:3", "toxins?:3", "cell wall synthesis|peptidoglycan:5"]),
    "musculoskeletal": ("Human musculoskeletal anatomy", [
        "skeleton|skeletal:4", "bones?:4", "cartilage:6", "osteoblasts?|osteoclasts?|osteocytes?:7", "Haversian|osteons?:7", "compact bone|spongy bone:6", "osteoporosis|osteoarthritis|rheumatoid arthritis|arthritis|rickets:7",
        "joints?:4", "synovial:7", "ligaments?|tendons?:5", "antagonistic:6", "sliding filament:7", "actin|myosin:6", "sarcomeres?|myofibrils?:6", "fast twitch|slow twitch:7", "vertebra\\w*|axial|appendicular:6",
        "hinge|ball and socket|pivot:6", "flexor|extensor|biceps|triceps:5", "calcium|vitamin D:3"]),
    "neurobiology": ("Neurobiology and behaviour", [
        "brain:3", "cerebrum|cerebellum|medulla|hypothalamus|cerebral cortex|corpus callosum:6", "frontal|occipital|parietal|temporal (lobe)?:5", "Broca|Wernicke:8", "fMRI|MRI|CT scans?|PET|brain imaging:7",
        "neural plasticity|plasticity:7", "behaviour\\w*:5", "innate|learned:5", "habituation|imprinting|classical conditioning|operant conditioning|insight learning|latent learning:8",
        "taxis|taxes|kinesis|kineses:7", "reflex\\w*:3", "courtship|territor\\w*|dominance hierarch\\w*|social behaviour|altruism:6", "Pavlov|Skinner:7", "stroke|aphasia:5"]),
}

BOARDS = {
    "wjec": {
        "units": {"1": "Basic Biochemistry and Cell Organisation", "2": "Biodiversity and Physiology of Body Systems",
                  "3": "Energy, Homeostasis and the Environment", "4": "Variation, Inheritance and Options"},
        "codes": {"1.1": "compounds", "1.2": "cells", "1.3": "membranes", "1.4": "enzymes", "1.5": "nucleic", "1.6": "division",
                  "2.1": "evolution", "2.2": "gas", "2.3": "transport", "2.4": "nutrition",
                  "3.1": "atp", "3.2": "photosynthesis", "3.3": "respiration", "3.4": "microbiology", "3.5": "populations", "3.6": "impact",
                  "3.7": "kidney", "3.8": "nervous",
                  "4.1": "humanrepro", "4.2": "plantrepro", "4.3": "inheritance", "4.4": "variation", "4.5": "application",
                  "4.A": "immunology", "4.B": "musculoskeletal", "4.C": "neurobiology"},
        "papers": {"2400U10": "1", "2400U20": "2", "1400U30": "3", "1400U40": "4"},
        "totals": {"2400U10": 80, "2400U20": 80, "1400U30": 90, "1400U40": 90},
    },
    "eduqas": {
        "units": {"C": "Core concepts", "1": "Energy for life", "2": "Continuity of life", "3": "Requirements for life"},
        "codes": {"C.1": "compounds", "C.2": "cells", "C.3": "membranes", "C.4": "enzymes", "C.5": "nucleic",
                  "1.1": "atp", "1.2": "photosynthesis", "1.3": "respiration", "1.4": "microbiology", "1.5": "populations", "1.6": "impact",
                  "2.1": "evolution", "2.2": "division", "2.3": "humanrepro", "2.4": "plantrepro", "2.5": "inheritance", "2.6": "variation", "2.7": "application",
                  "3.1": "gas", "3.2": "transport", "3.3": "nutrition", "3.4": "kidney", "3.5": "nervous",
                  "3.A": "immunology", "3.B": "musculoskeletal", "3.C": "neurobiology"},
        "papers": {"B400U10": ["C.1", "C.2", "C.3", "C.4", "C.5", "2.2"], "B400U20": ["2.1", "3.1", "3.2", "3.3"],
                   "A400U10": ["C", "1"], "A400U20": ["C", "2"], "A400U30": ["C", "3"]},
        "totals": {"B400U10": 75, "B400U20": 75, "A400U10": 100, "A400U20": 100, "A400U30": 100},
    },
}

BOARD = os.environ.get("BOARD", "wjec")
_b = BOARDS[BOARD]

SECTIONS = {code: WORDS[key] for code, key in _b["codes"].items()}
TOPICS = {code: terms for code, (_, terms) in SECTIONS.items()}
PRACTICAL = None

# Marks tokens the print does not give as text: (paper, session) -> [(page, y, marks)].
EXTRA_MARKS = {
    ("2400U20", "Sample assessment papers"): [(1, 263, 2)],   # 1(a): its "[2]" is not in the text
}


def topic_of(code):
    return code


def _allowed(spec):
    spec = spec if isinstance(spec, list) else [spec]
    return {c for c in SECTIONS if c in spec or c.split(".")[0] in spec}


PAPER_TOPICS = {code: _allowed(units) for code, units in _b["papers"].items()}
PAPER_TOTALS = _b["totals"]

# The paper whose last questions are its options, in order, and their codes.
OPTION_PAPERS = {"wjec": ("1400U40",), "eduqas": ("A400U30",)}[BOARD]
OPTION_CODES = [c for c in SECTIONS if c[-1] in "ABC"]


def spec_nodes():
    """The bank outline's sections for questionBankSpecData, keyed by unit (component) title."""
    return {title.lower().replace(",", ""): [{"title": t, "code": c} for c, (t, _) in SECTIONS.items() if c.split(".")[0] == unit]
            for unit, title in _b["units"].items()}


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)

# Mark-scheme rows the schemes label wrongly or not at all
_A20_N20_GRAPH = (14, 284.0, 457.0)          # the plotted graph that 6(b)(ii) I-III mark
SCHEME_REGIONS = {
    # November 2021 A400U30 prints 9(a)(ii)(II) as "(iii) II" and 9(a)(iii) as a second "(i)"
    ("A400U30", "November 2021", "9(a)(i)"): [(20, 104.0, 135.0)],
    ("A400U30", "November 2021", "9(a)(ii)(II)"): [(20, 167.0, 224.0)],
    ("A400U30", "November 2021", "9(a)(iii)"): [(20, 224.0, 268.0)],
    # November 2020 A400U20 numbers 6(b)(iv) and (v) as "(v)" and "(vi)", and its question 7 has no number
    ("A400U20", "November 2020", "6(b)(ii)(I)"): [_A20_N20_GRAPH, (14, 457.0, 474.0)],
    ("A400U20", "November 2020", "6(b)(ii)(II)"): [_A20_N20_GRAPH, (14, 474.0, 492.0)],
    ("A400U20", "November 2020", "6(b)(ii)(III)"): [_A20_N20_GRAPH, (14, 492.0, 537.0)],
    ("A400U20", "November 2020", "6(b)(iv)"): [(15, 214.0, 257.0)],
    ("A400U20", "November 2020", "6(b)(v)"): [(15, 257.0, 333.0)],
    ("A400U20", "November 2020", "7"): [(16, 89.0, 537.0), (17, 89.0, 537.0)],
    # June 2017 A400U10 prints 3(e)'s label halfway down its cell, below the start of its answer
    ("A400U10", "June 2017", "3(d)"): [(5, 404.0, 531.0)],
    ("A400U10", "June 2017", "3(e)"): [(6, 97.0, 531.0)],
    # June 2025 B400U10's question 6 (extended response) has no number
    ("B400U10", "June 2025", "6"): [(13, 96.0, 531.0), (14, 96.0, 531.0)],
}
