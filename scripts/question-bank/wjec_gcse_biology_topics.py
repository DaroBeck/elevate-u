"""WJEC GCSE Biology (3400, Wales) sections, numbered as the specification
numbers them ("1.1" ... "2.8"), each with the words that file a question under
it. Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths).

Unit 1 papers (3400U10, 3400UA0) assess sections 1.1-1.6 and Unit 2 papers
(3400U20, 3400UB0, and the 2022 contingency papers 3400U40, 3400UD0) sections
2.1-2.8. Parts with a practical skill are also filed under P (Practical skills).
"""
import json
import sys

UNITS = {
    "1": "Unit 1 · Cells, Organ Systems and Ecosystems",
    "2": "Unit 2 · Variation, Homeostasis and Micro-organisms",
}

SECTIONS = {
    "1.1": ("Cells and movement across membranes", [
        "cells?:1", "nucleus:2", "mitochondri\\w*:3", "cell walls?:3", "chloroplasts?:2", "vacuoles?:3", "cell membranes?:3", "cytoplasm:3",
        "light microscopes?|microscop\\w*:3", "stain\\w*:3", "magnification:4", "specialised cells?:5", "tissues?:2", "organs?:1",
        "diffusion|diffuse\\w*:4", "concentration gradient:5", "osmosis:6", "partially permeable|selectively permeable:6", "Visking tubing:6",
        "active transport:6", "enzymes?:4", "active sites?:6", "substrates?:5", "lock and key:7", "denatur\\w*:5", "optimum:3",
        "catalysts?:4", "amylase|protease|lipase:2", "starch:1", "iodine:2", "potato|cylinders?:2"]),
    "1.2": ("Respiration and the respiratory system in humans", [
        "respiration:4", "aerobic:5", "anaerobic:6", "lactic acid:6", "oxygen debt:7", "yeast:2", "ethanol:3", "ATP:3", "energy:1",
        "lungs?:4", "trachea:5", "bronch\\w*:5", "alveol\\w*:6", "ribs?|intercostal:5", "diaphragm:5", "breath\\w*|inhal\\w*|exhal\\w*:4",
        "gas exchange:5", "smok\\w*:5", "tar:4", "nicotine:5", "emphysema:7", "lung cancer:5", "carbon monoxide:4", "limewater|lime water:4",
        "respirometer:7"]),
    "1.3": ("Digestion and the digestive system in humans", [
        "digest\\w*:5", "oesophagus:5", "stomach:4", "small intestine:5", "large intestine:5", "liver:3", "pancreas:3", "gall bladder:6",
        "bile:6", "villi|villus:7", "absor\\w*:3", "peristalsis:7", "amylase:4", "protease:4", "lipase:4", "fatty acids?:4", "glycerol:4",
        "amino acids?:3", "glucose:2", "balanced diet:6", "diet:3", "obes\\w*|overweight:5", "BMI:5", "food tests?:5", "Benedict'?s:5",
        "biuret:5", "vitamins?|minerals?|fibre:3", "carbohydrates?|proteins?|fats?|lipids?:2", "energy content|kJ:4", "Visking:2"]),
    "1.4": ("Circulatory system in humans", [
        "heart:5", "atri(a|um):6", "ventricles?:6", "valves?:5", "aorta:6", "vena cava:6", "pulmonary:6", "arter(y|ies):5", "veins?:5",
        "capillar(y|ies):5", "blood vessels?:4", "plasma:5", "red blood cells?:4", "white blood cells?|phagocytes?|lymphocytes?:3",
        "platelets?:5", "haemoglobin:5", "clot\\w*:4", "pulse|heart rate:5", "blood pressure:4", "coronary:6", "cholesterol:4",
        "heart disease|heart attack:6", "stents?|bypass:5", "double circulation|circulatory:6", "blood:2"]),
    "1.5": ("Plants and photosynthesis", [
        "photosynth\\w*:6", "chlorophyll:5", "light intensity:5", "limiting factors?:6", "carbon dioxide concentration:5", "leaf|leaves:3",
        "stomata|stoma:6", "guard cells?:6", "palisade:6", "spongy mesophyll|mesophyll:6", "xylem:6", "phloem:6", "transpiration:7",
        "potometer:7", "root hair cells?:6", "translocation:6", "minerals?:3", "nitrates?|magnesium:4", "starch test|test for starch:6",
        "pondweed|Elodea:6", "glucose:1", "greenhouse:2", "variegated:6", "hydrogencarbonate indicator:6", "wilt\\w*:4"]),
    "1.6": ("Ecosystems, nutrient cycles and human impact on the environment", [
        "ecosystems?:5", "food chains?:6", "food webs?:6", "producers?:4", "consumers?:4", "herbivores?|carnivores?:3", "predators?|prey:4",
        "pyramids? of (numbers|biomass):7", "biomass:4", "energy (transfer|flow):5", "trophic levels?:6", "decompos\\w*:5", "decay:4",
        "carbon cycle:7", "nitrogen cycle:7", "nitrogen[- ]fixing:6", "nitrif\\w*|denitrif\\w*:6", "fertilisers?:4", "eutrophication:7",
        "algae|algal bloom:5", "pollut\\w*:4", "bioaccumulat\\w*:6", "pesticides?:5", "indicator species:7", "lichens?:5", "mayfly|stonefly:5",
        "sewage:4", "global warming|climate change:4", "deforestation:5", "habitats?:3", "populations?:2", "microplastics?|plastics?:4",
        "competition|compete:3", "sampling|transects?:3"]),
    "2.1": ("Classification and biodiversity", [
        "classif\\w*:6", "kingdoms?:6", "species:2", "binomial:7", "genus:6", "vertebrates?|invertebrates?:5", "keys?\\b:2", "dichotomous:7",
        "biodiversity:7", "quadrats?:6", "transects?:5", "capture[- ]recapture|mark[- ]release[- ]recapture:7", "estimate the population:5",
        "conservation:5", "endangered:5", "extinct\\w*:3", "adaptations?|adapted:4", "competition:3", "habitats?:2", "abundance:4"]),
    "2.2": ("Cell division and stem cells", [
        "mitosis:7", "meiosis:7", "cell division:6", "chromosomes?:3", "diploid:6", "haploid:6", "gametes?:4", "stem cells?:7",
        "embryonic:5", "adult stem:6", "differentiat\\w*:6", "growth:2", "cancer:4", "tumours?:5", "replicat\\w*:3", "zygote:4",
        "sperm|eggs?|ova:3", "fertilisation:4", "bone marrow:5", "ethic\\w*:2"]),
    "2.3": ("DNA and inheritance", [
        "DNA:5", "genes?:3", "alleles?:5", "genome:5", "base pairs?|bases?:3", "double helix:6", "nucleotides?:5", "proteins? synthesis:6",
        "amino acids?:2", "genetic (cross|diagram)s?:7", "Punnett squares?:7", "monohybrid:7", "homozygous:7", "heterozygous:7", "dominant:6",
        "recessive:6", "genotypes?:6", "phenotypes?:6", "inherit\\w*:5", "carriers?:5", "probability:3", "cystic fibrosis:6",
        "sex chromosomes?|XX|XY:6", "(determines|determination of) the sex|sex of the offspring:7", "genetic (profil|fingerprint)\\w*:7", "genetic engineering|genetically modified|\\bGM\\b:6",
        "genetic (test|screen)\\w*:6", "Mendel\\w*:6", "pedigree|family tree:6", "Huntington\\w*:5", "clon\\w*:3", "gel electrophoresis:7"]),
    "2.4": ("Variation and evolution", [
        "variation:5", "continuous:5", "discontinuous:6", "mutations?:5", "evolution|evolve\\w*:6", "natural selection:7", "Darwin:7",
        "survival of the fittest:7", "adapt\\w*:3", "resistan(t|ce):4", "antibiotic resistan\\w*:6", "MRSA:6", "selective breeding:7",
        "fossils?:6", "extinct\\w*:4", "speciation|new species:6", "peppered moths?:7", "warfarin:7", "rats?:2", "environmental:3",
        "sexual reproduction|asexual reproduction:4", "clones?:3", "heritable:5", "competition:3"]),
    "2.5": ("Response and regulation", [
        "stimul\\w*:5", "receptors?:5", "effectors?:6", "nervous system:5", "neurones?:6", "synapses?:7", "reflex\\w*:7", "spinal cord:5",
        "brain:3", "eye:5", "retina:6", "lens:5", "iris|pupil:5", "cornea:5", "hormones?:5", "endocrine:6", "insulin:6", "glucagon:6",
        "blood (sugar|glucose):6", "diabetes|diabetic:6", "pancreas:4", "homeostasis:4", "body temperature:6", "thermoregulat\\w*:7",
        "sweat\\w*:5", "vasodilat\\w*|vasoconstrict\\w*:7", "shiver\\w*:6", "skin:3", "phototropism|tropism|geotropism|gravitropism:7",
        "auxins?:7", "plant hormones?:6", "shoots?|roots?:2", "coordinat\\w*:4", "reaction times?:6"]),
    "2.6": ("Kidneys and homeostasis", [
        "kidneys?:7", "nephrons?:7", "glomerulus|glomeruli:7", "Bowman'?s capsule:7", "filtration|filtered:5", "reabsor\\w*:7", "urea:6",
        "urine:6", "bladder:4", "ureters?|urethra:5", "renal:6", "ADH|anti-diuretic:7", "dialysis:7", "kidney transplants?|transplant\\w*:6",
        "excret\\w*:5", "water balance|osmoregulat\\w*:6", "pituitary:5", "liver:2", "homeostasis:3", "tubules?:6", "collecting ducts?:7"]),
    "2.7": ("Micro-organisms and their applications", [
        "micro-?organisms?:4", "bacteri\\w*:3", "fung\\w*:3", "yeast:4", "agar:6", "aseptic:7", "Petri dish(es)?:5", "inoculat\\w*:6",
        "incubat\\w*:5", "colon(y|ies):5", "culture\\w*:4", "ferment\\w*:6", "fermenters?:7", "industrial:3", "yoghurt:6", "penicillin:5",
        "mycoprotein|Quorn:7", "biogas:6", "sterili[sz]\\w*:5", "contaminat\\w*:4", "Fusarium:7", "growth curve:6", "bread|brewing|beer:4",
        "antibiotic production:6", "lag phase|log phase|stationary phase:7"]),
    "2.8": ("Disease, defence and treatment", [
        "disease\\w*:2", "pathogens?:5", "infect\\w*:4", "vir(us|uses|al):4", "communicable:5", "immun\\w*:5", "antibod(y|ies):7",
        "antigens?:7", "lymphocytes?:6", "phagocyt\\w*:6", "vaccin\\w*:7", "memory cells?:7", "herd immunity:7", "antibiotics?:5",
        "antivirals?:6", "antiseptics?:6", "drugs?:3", "clinical trials?:7", "placebo:7", "double[- ]blind:7", "side effects?:5",
        "MMR|measles|mumps|rubella:6", "HIV|AIDS:5", "chlamydia|gonorrhoea|STI:6", "skin|mucus|cilia:3", "white blood cells?:4",
        "monoclonal:6", "inflammation:4", "spread:2"]),
}

PRACTICAL = "P"

PAPER_TOPICS = {code: {"1"} for code in ("3400U10", "3400UA0")} | {code: {"2"} for code in ("3400U20", "3400UB0", "3400U40", "3400UD0")}

TOPICS = {code: terms for code, (_, terms) in SECTIONS.items()}


def topic_of(code):
    return code.split(".")[0]


def spec_nodes(unit3="Unit 3 · Practical Assessment"):
    """The bank outline's topics, keyed by the course overview's unit titles; the
    units' own sections are replaced by the specification's (see REPLACE)."""
    out = {key(title): [{"code": s, "title": t} for s, (t, _) in SECTIONS.items() if topic_of(s) == u] for u, title in UNITS.items()}
    out[key(unit3)] = [{"code": PRACTICAL, "title": "Practical skills"}]
    return out


def key(title):
    return " ".join("".join(c if c.isalnum() else " " for c in title.lower()).split())


REPLACE = [key(t) for t in UNITS.values()]


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)

# Mark-scheme rows whose label shares a span with its answer ("II 10000", "II Benedict's")
SCHEME_REGIONS = {
    ("3400U20", "June 2025", "6(d)(ii)(I)"): [(9, 346.1, 374.5)],
    ("3400U20", "June 2025", "6(d)(ii)(II)"): [(9, 374.5, 402.5)],
    ("3400U20", "June 2025", "6(d)(ii)(III)"): [(9, 402.5, 443.2)],
    ("3400U20", "June 2018", "5(b)(iii)(I)"): [(8, 179.1, 217.0)],
    ("3400U20", "June 2018", "5(b)(iii)(II)"): [(8, 217.0, 247.2)],
}
