"""OCR GCSE (9-1) Biology B (Twenty First Century Science, J257) sections, as
the bank's outline numbers them ("B1.1" ... "B6.4"), each with the words that
file a question under it. Terms are regular expressions; "term:3" weighs a
term 3 (see build_mei_maths).

Both papers (Breadth and Depth) may assess every chapter. B7 (Ideas about
Science) is filed only on its own strong wording; parts with a practical
skill are also filed under B8 (Practical skills).
"""
import json
import sys

CHAPTERS = {
    "B1": "You and your genes", "B2": "Keeping healthy", "B3": "Living together – food and ecosystems",
    "B4": "Using food and controlling growth", "B5": "The human body – staying alive",
    "B6": "Life on Earth – past, present and future",
}

SECTIONS = {
    "B1.1": ("What is the genome and what does it do?", ["genome:6", "DNA:2", "double helix:6", "nucleotides?:5", "bases?:2", "chromosomes?:3", "genes?:2",
             "alleles?:3", "genotype:3", "phenotype:3", "protein synthesis:6", "mRNA:5", "ribosomes?:3", "amino acids?:2", "mutations?:4", "variants?:3",
             "non-coding:6", "gene expression|expressed:4", "triplets?|codons?:5", "nucleus:2", "plasmids?:3", "polymers?:3"]),
    "B1.2": ("How is genetic information inherited?", ["inherit\\w*:4", "genetic (cross|diagram)s?:6", "Punnett squares?:6", "homozygous:6", "heterozygous:6",
             "dominant:5", "recessive:5", "gametes?:3", "probability:3", "ratio:2", "offspring:2", "carriers?:4", "sex determination:7", "XX:5", "XY:5",
             "Mendel\\w*:7", "single gene:5", "multiple genes:6", "cystic fibrosis|polydactyly|sickle[- ]cell:4"]),
    "B1.3": ("How can and should gene technology be used?", ["genetic(ally)? (engineer\\w*|modif\\w*):7", "\\bGM\\b:6", "restriction enzymes?:7", "sticky ends:7",
             "ligase:7", "vectors?:4", "plasmids?:3", "gene technology:7", "gene therapy:7", "genome sequenc\\w*:6", "human genome:6",
             "personalised medicine:7", "genetic test\\w*:6", "herbicide resistan\\w*:4", "transgenic:6"]),
    "B2.1": ("What are the causes of disease?", ["pathogens?:4", "communicable:5", "non-communicable:4", "virus\\w*:2", "bacteri\\w*:2", "fung\\w*:2",
             "protists?:4", "influenza|flu:4", "Salmonella:6", "athlete'?s foot:6", "malaria:5", "HIV|AIDS:4", "tobacco mosaic|TMV:6",
             "ash dieback:6", "crown gall:6", "spread\\w*:3", "transmi\\w*:4", "vectors?:3", "droplets?:4", "symptoms?:2", "\\bhealth:2", "chlamydia|gonorrh\\w*:5"]),
    "B2.2": ("How do organisms protect themselves against pathogens?", ["immune (system|response):5", "white blood cells?:5", "antibod(y|ies):5",
             "antigens?:5", "phagocyt\\w*:6", "lymphocytes?:6", "memory cells?:6", "antitoxins?:6", "platelets?:6", "clot\\w*:4", "skin:2", "mucus:5",
             "cilia:5", "stomach acid|hydrochloric acid:5", "lysozymes?:6", "non-specific:6", "cuticle:5", "antimicrobial:6", "plant defences?:6"]),
    "B2.3": ("How can we prevent the spread of infections?", ["vaccin\\w*:6", "herd immunity:7", "immunis\\w*:5", "prevent\\w* the spread:6",
             "reduc\\w* the spread:6", "hygiene:5", "hand[- ]?washing:5", "isolat\\w*:4", "quarantine:5", "condoms?:3", "crop rotation:5",
             "destroy\\w* (infected|the) (plants?|crops?):5", "insecticides?|mosquito nets?:4"]),
    "B2.4": ("How can we identify the cause of an infection?", ["aseptic:8", "agar:4", "Petri dish(es)?:5", "inoculating loop:7", "autoclav\\w*:7",
             "steril\\w*:3", "incubat\\w*:4", "zones? of inhibition|clear zones?:7", "πr2|πr²|cross-sectional area:6", "monoclonal antibod(y|ies):8",
             "hybridoma:8", "diagnos\\w*:4", "pregnancy tests?:6", "cultur\\w*:3", "colon(y|ies):4"]),
    "B2.5": ("How can lifestyle, genes and the environment affect health?", ["lifestyle:5", "risk factors?:6", "smok\\w*:4", "alcohol:4", "obes\\w*:4",
             "BMI:6", "exercise:3", "diet:2", "cardiovascular:4", "incidence:4", "cancer\\w*:3", "correlat\\w*:2", "non-communicable:3", "type 2 diabetes:3"]),
    "B2.6": ("How can we treat disease?", ["antibiotics?:5", "antivirals?:5", "medicines?:3", "drugs?:2", "clinical trials?:7", "preclinical:7",
             "double[- ]blind:7", "placebo:7", "side effects?:4", "statins?:7", "stents?:7", "bypass:5", "heart transplants?:6", "dosage:4",
             "efficacy:4", "toxicity:4", "antibiotic resistan\\w*:3", "painkillers?:4"]),
    "B3.1": ("What happens during photosynthesis?", ["photosynthesis:5", "chlorophyll:5", "chloroplasts?:4", "light intensity:4", "rate of photosynthesis:6",
             "limiting factors?:7", "inverse square:7", "carbon dioxide concentration:4", "endothermic:5", "glucose:1", "pondweed|Elodea|Cabomba:6",
             "bubbles?:3", "hydrogencarbonate indicator:6", "enzymes?:2", "active site:4", "denatur\\w*:4", "lock and key:5", "optimum:3"]),
    "B3.2": ("How do producers get the substances they need?", ["diffus\\w*:4", "osmosis:5", "active transport:6", "root hair( cells?)?:7",
             "mineral ions?:4", "xylem:6", "phloem:6", "transpiration:6", "translocation:6", "stomata?:5", "guard cells?:6", "potometers?:8",
             "nitrates?:4", "partially permeable:4", "concentration gradient:4", "water uptake:5", "water loss:4", "humidity:4", "lignin:5"]),
    "B3.3": ("How are organisms in an ecosystem interdependent?", ["interdependen\\w*:7", "food (chains?|webs?):5", "producers?:4", "consumers?:4",
             "trophic levels?:6", "pyramids? of biomass:8", "biomass:4", "efficiency:3", "decompos\\w*:5", "decay\\w*:5", "carbon cycle:8",
             "water cycle:8", "nitrogen cycle:7", "microorganisms?:3", "competition|compet\\w*:3", "predat\\w*:3", "prey:3", "mutualism:6",
             "parasit\\w*:5", "levels of organisation:6", "communit(y|ies):2", "compost\\w*:5", "rate of (decay|decomposition):6"]),
    "B3.4": ("How are populations affected by conditions in an ecosystem?", ["abiotic:6", "biotic:5", "quadrats?:7", "transects?:7",
             "capture[- ]recapture:8", "pooters?:7", "sweep nets?:6", "pitfall traps?:7", "sampl\\w*:3", "abundance:5", "distribution:4",
             "population size:5", "toxic chemicals?:4", "(identification|dichotomous) keys?:6", "estimat\\w*:2", "populations?:2"]),
    "B4.1": ("What happens during cellular respiration?", ["respiration:5", "aerobic:4", "anaerobic:6", "lactic acid:6", "ethanol:3", "yeast:3",
             "fermentation:5", "oxygen debt:6", "\\bATP\\b:6", "mitochondri\\w*:4", "exothermic:5", "respirometers?:6", "limewater:4"]),
    "B4.2": ("How do we know about mitochondria and other cell structures?", ["electron microscop\\w*:7", "light microscop\\w*:5", "microscop(e|y):3",
             "magnif\\w*:6", "resolution:5", "image size:5", "actual size:5", "stain\\w*:4", "slides?:3", "cover ?slips?:5", "eyepiece:4",
             "sub-?cellular:5", "organelles?:3", "micrometres?|µm:3", "eukaryot\\w*:4", "prokaryot\\w*:4", "cell membrane:2", "cell wall:2"]),
    "B4.3": ("How do organisms grow and develop?", ["mitosis:6", "cell cycle:7", "meiosis:7", "meiotic:7", "differentiat\\w*:6", "specialised cells?:5",
             "cancer\\w*:4", "uncontrolled (cell )?(division|growth):6", "tumou?rs?:4", "stem cells?:3", "meristems?:5", "haploid:5", "diploid:5",
             "daughter cells:4", "genetically identical:4", "chromosomes?:1", "(type of )?cell division:5", "zygote:3", "embryo:1"]),
    "B4.4": ("How is plant growth controlled?", ["auxins?:7", "gibberellins?:7", "ethene:7", "phototropism:7", "gravitropism|geotropism:7",
             "tropism:6", "plant hormones?:7", "rooting powder:7", "weedkillers?|herbicides?:5", "seedless:6", "ripen\\w*:4", "shoots?:2",
             "germination:4", "coleoptiles?:6"]),
    "B4.5": ("Should we use stem cells to treat damage and disease?", ["stem cells?:5", "embryonic stem cells?:6", "adult stem cells?:6",
             "rejection:4", "ethical:3", "bone marrow:4", "therapeutic:4", "tissue transplant\\w*:5"]),
    "B5.1": ("How do substances get into, out of and around our bodies?", ["heart:3", "arter\\w*:4", "veins?:4", "capillar\\w*:4", "valves?:4",
             "atri(um|a):5", "ventricles?:5", "aorta:5", "vena cava:5", "pulmonary:4", "circulatory system:5", "double circulat\\w*:7",
             "red blood cells?:5", "haemoglobin:6", "plasma:5", "alveol\\w*:5", "lungs?:2", "surface area ?: ?volume|volume ratio:7",
             "exchange surfaces?:5", "villi|villus:6", "small intestine:4", "diffus\\w*:2", "digest\\w*:3", "urea:3"]),
    "B5.2": ("How does the nervous system help us respond to changes?", ["nervous system:5", "neurones?:5", "sensory:3", "motor neurones?:5",
             "relay neurones?:5", "synapses?:6", "neurotransmitters?:6", "reflex\\w*:6", "receptors?:3", "effectors?:4", "impulses?:4",
             "spinal cord:4", "\\bCNS\\b:5", "brain:3", "cerebral cortex:7", "cerebellum:7", "medulla:7", "hypothalamus:3", "MRI|fMRI:5", "axon:4", "myelin:5"]),
    "B5.3": ("How do hormones control responses in the human body?", ["hormones?:3", "endocrine:6", "glands?:4", "thyroxine:7", "adrenaline:7",
             "thyroid:6", "TRH|TSH:6", "metabolic rate:4", "negative feedback:4", "target (organs?|cells?):5", "fight or flight:5"]),
    "B5.4": ("Why do we need to maintain a constant internal environment?", ["homeostasis:7", "constant internal environment:7", "body temperature:5",
             "sweat\\w*:4", "shiver\\w*:5", "vasodilat\\w*:7", "vasoconstrict\\w*:7", "thermoregulat\\w*:7", "kidneys?:5", "urine:5",
             "nephrons?:6", "\\bADH\\b:8", "anti-?diuretic:8", "water balance:5", "osmotic:4", "dehydrat\\w*:4", "lysis|lyse|burst:3",
             "collecting duct:6", "filtration:4", "reabsor\\w*:5", "glomerul\\w*:6", "dialysis:6"]),
    "B5.5": ("What role do hormones play in human reproduction?", ["menstrual cycle:6", "oestrogen:5", "progesterone:5", "\\bFSH\\b:5", "\\bLH\\b:6",
             "testosterone:5", "ovulation:5", "contracepti\\w*:7", "pill:3", "condoms?:5", "infertil\\w*:7", "IVF|in vitro fertilisation:7",
             "puberty:4", "uterus:3", "ovar(y|ies):4"]),
    "B5.6": ("What can happen when organs and control systems stop working?", ["insulin:6", "glucagon:8", "blood (sugar|glucose)( levels?| concentration)?:5",
             "pancreas:5", "diabet\\w*:7", "glycogen:3", "eyes?:2", "cornea:6", "iris:6", "retina:6", "lens:3", "optic nerve:6", "ciliary:6",
             "suspensory ligaments?:6", "short[- ]sight\\w*:7", "long[- ]sight\\w*:7", "cataracts?:7", "spinal (cord )?injur\\w*:5", "brain damage:4"]),
    "B6.1": ("How was the theory of evolution developed?", ["evolution|evolv\\w*:5", "natural selection:7", "Darwin:7", "Wallace:7", "fossils?:6",
             "antibiotic resistan\\w*:7", "resistant bacteria:6", "MRSA:6", "selective(ly)? breed\\w*:7", "artificial selection:6", "genetic variation:5",
             "variation:2", "survival of the fittest:5", "mutations?:2", "advantage\\w*:2", "inherited characteristics:4", "extinct\\w*:3"]),
    "B6.2": ("How do sexual and asexual reproduction affect evolution?", ["asexual:7", "sexual reproduction:7", "clones?:3", "runners|bulbs|tubers:4",
             "offspring:2"]),
    "B6.3": ("How does our understanding of biology help us classify the diversity of organisms on Earth?", ["classif\\w*:7", "phylogenetic:7",
             "evolutionary trees?:7", "binomial:6", "kingdoms?:5", "genus:5", "species:2", "Linnae\\w*:6", "DNA (analysis|sequenc\\w*):5", "domains?:4", "(closely|how) related:7", "related species:5", "common ancestors?:6"]),
    "B6.4": ("How is biodiversity threatened and how can we protect it?", ["biodiversity:6", "deforestation:5", "pollut\\w*:3", "habitat (loss|destruction):5",
             "conservation:5", "global warming|climate change:4", "eutrophication:6", "invasive species:5", "endangered:4", "seed banks?:6",
             "food security:7", "growing (human )?population:4", "hydroponics:6", "biological control:6", "fertilisers?:3", "pesticides?:3",
             "ecotourism:6", "forests?:3", "overfishing|hunting:4", "breeding programmes?:5", "sustainab\\w*:2"]),
}

IDEAS = "B7"
IDEAS_TERMS = ["peer review\\w*:8", "correlat\\w*:4", "cause:2", "hypothes[ie]s:4", "\\bmodels?\\b:3", "risks?:2", "ethical:2", "outliers?:4",
               "repeatab\\w*|reproducib\\w*:4", "sample size:4", "scientists? (disagree|accept\\w*):5", "evidence:1", "theory:2", "uncertaint\\w*:3"]
PRACTICAL = "B8"

PAPER_TOPICS = {f"J257/0{n}": set(CHAPTERS) | {IDEAS} for n in (1, 2, 3, 4)}

TOPICS = {code: terms for code, (_, terms) in SECTIONS.items()} | {IDEAS: IDEAS_TERMS}


def topic_of(code):
    return code[:2]


def spec_nodes():
    """The bank outline's topics, keyed by the course overview's chapter titles."""
    key = lambda title: " ".join("".join(c if c.isalnum() else " " for c in title.lower()).split())
    out = {key(title): [{"code": s, "title": t} for s, (t, _) in SECTIONS.items() if s[:2] == c] for c, title in CHAPTERS.items()}
    out["ideas about science"] = [{"code": IDEAS, "title": "Ideas about science"}]
    out["practical skills"] = [{"code": PRACTICAL, "title": "Practical skills"}]
    return out


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)
