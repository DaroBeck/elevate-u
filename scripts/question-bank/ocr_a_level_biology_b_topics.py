"""OCR AS and A Level Biology B, Advancing Biology (H022/H422), topics as the bank's outline numbers
them (the specification's own "2.1.1" ... "5.3.3"), each with a short title and the words that file a
question under it. Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths).
Topic tags are ElevateU's estimates, not OCR's.

Every component may assess every module; module 1 (practical skills, "1.1") is filed only when a part
needs a practical skill. Used with build_ocr_gcse_biology.py:

    python3 build_ocr_gcse_biology.py papers.json out.json ocr_a_level_biology_b_topics
"""
import json
import sys

MODULES = {
    "1": "Practical skills", "2": "Cells, chemicals for life, transport and gas exchange",
    "3": "Cell division, development and disease control", "4": "Energy, reproduction and populations",
    "5": "Genetics, control and homeostasis",
}

GROUPS = {
    "2.1": "Cells and chemicals for life", "2.2": "Transport and gas exchange systems",
    "3.1": "Cell division and development", "3.2": "Pathogens, immunity and disease control", "3.3": "Non-communicable diseases",
    "4.1": "Energy, metabolism and exercise", "4.2": "Mammalian reproduction", "4.3": "Photosynthesis, food production and populations",
    "4.4": "From flowers to food",
    "5.1": "Genetics in the twenty first century", "5.2": "Nervous control", "5.3": "Homeostasis",
}

SECTIONS = {
    "2.1.1": ("Cells and microscopy", ["microscop\\w*:4", "magnification:5", "resolution:4", "blood (smears?|films?):7", "differential staining|stain\\w*:4", "haemocytometer:8",
                                       "flow cytometry:9", "ultrastructure:5", "organelles?:4", "graticule:6", "stage micrometer:6", "plasma membrane:4", "fluid mosaic:7",
                                       "phospholipid bilayer:5", "diffusion|facilitated diffusion:4", "active transport:5", "endocytosis|exocytosis:5", "eukaryot\\w*|prokaryot\\w*:4",
                                       "nucleolus|Golgi|lysosomes?|ribosomes?|endoplasmic reticulum|mitochondri\\w*:3", "red blood cells?|white blood cells?|neutrophils?|lymphocytes?:2",
                                       "membrane permeability|beetroot:6", "electron micrograph:4", "actual (size|length|diameter):4", "µm|micrometres?:2"]),
    "2.1.2": ("Water and its importance in plants and animals", ["water:1", "hydrogen bond\\w*:3", "dipole|polar:4", "specific heat capacity|latent heat:6", "solvent:4",
                                                                  "cohesion:3", "glucose:2", "α-glucose|β-glucose|alpha glucose|beta glucose:5", "monosaccharides?|disaccharides?|polysaccharides?:5",
                                                                  "glycosidic:6", "condensation|hydroly\\w*:3", "starch|glycogen|cellulose:4", "Benedict'?s|reducing sugars?:6",
                                                                  "osmosis:5", "water potential:5", "blood glucose (concentration|levels?):2", "colorimet\\w*:4", "dehydration|rehydration|sports drinks?:5"]),
    "2.1.3": ("Proteins and enzymes", ["amino acids?:3", "peptide bonds?:5", "primary structure|secondary structure|tertiary structure|quaternary structure:5", "globular|fibrous:4",
                                        "chromatography:6", "Rf values?:7", "haemoglobin:2", "enzymes?:3", "active sites?:5", "activation energy:6", "inhibit\\w*:4", "competitive|non-?competitive:5",
                                        "denatur\\w*:4", "substrate:3", "rate of (the )?reaction:3", "blood clot\\w*|clotting|thrombin|fibrin\\w*|platelets?:6", "blood donation|blood groups?|transfusion:6",
                                        "first-?aid|bleeding:4", "biuret:6", "disulfide|disulphide|ionic bonds?:4", "warfarin|anticoagulants?|heparin:5", "coenzymes?|cofactors?:5"]),
    "2.1.4": ("Nucleic acids", ["nucleotides?:4", "ADP|ATP:3", "DNA purification|extract\\w* DNA|DNA extraction:7", "semi-?conservative:7", "DNA replication:6", "DNA polymerase|helicase:6",
                                 "genetic code:6", "triplets?|codons?:4", "anticodons?:6", "RNA:2", "mRNA|tRNA|rRNA:5", "transcription:5", "translation:5", "ribosomes?:2",
                                 "phosphodiester:6", "complementary base pair\\w*:4", "purines?|pyrimidines?:4", "polypeptide:2", "deoxyribose|ribose:4"]),
    "2.2.1": ("The heart and monitoring heart function", ["heart:2", "cardiac cycle:7", "atri(um|a)|ventricles?:4", "systole|diastole:5", "valves?:3", "sinoatrial node|SAN|atrioventricular node|AVN:7",
                                                           "Purkyne|Purkinje|bundle of His:7", "cardiac output:7", "stroke volume:6", "heart rate:4", "pulse:5", "ECGs?|electrocardiogram\\w*:8",
                                                           "arrhythmia|fibrillation|tachycardia|bradycardia:6", "defibrillat\\w*|CPR|cardiopulmonary:7", "dissect\\w* .{0,20}heart:6", "myogenic:6", "mass transport:4"]),
    "2.2.2": ("Transport systems in mammals", ["double circulat\\w*|closed circulat\\w*:7", "arter(y|ies)|veins?|capillar(y|ies):4", "tissue fluid:8", "hydrostatic pressure:6", "oncotic|osmotic pressure:5",
                                                "lymph\\w*:6", "blood pressure:6", "systolic|diastolic:6", "hypertension:6", "sphygmomanometer:8", "elastic (fibres|tissue)|smooth muscle:4", "lumen:3"]),
    "2.2.3": ("Gas exchange in mammals and plants", ["gas exchange:5", "alveol\\w*:5", "trachea|bronch\\w*:4", "ventilation:5", "tidal volume|vital capacity|breathing rate:6", "spirometer\\w*:8",
                                                      "pulmonary ventilation|minute volume:7", "expired air resuscitation|rescue breaths?:8", "stomata|stoma|guard cells?:5", "spongy mesophyll:4",
                                                      "intercostal|diaphragm:4", "Fick'?s law|diffusion distance|surface area:3", "peak flow:4"]),
    "2.2.4": ("Transport systems in plants", ["xylem:5", "phloem:5", "vascular bundles?:6", "transpiration:6", "potometer:8", "translocation:7", "mass flow:5", "sieve tubes?|companion cells?:6",
                                               "root hair cells?:4", "apoplast|symplast:7", "Casparian strip|endodermis:6", "cohesion-?tension|cohesion:4", "root pressure:6", "sources?|sinks?:3", "sucrose:2", "lignin:4"]),
    "3.1.1": ("Cell division and cell differentiation", ["cell cycle:6", "mitosis:6", "interphase|prophase|metaphase|anaphase|telophase:5", "cytokinesis:5", "apoptosis:8", "stem cells?:6",
                                                         "differentiat\\w*:5", "totipoten\\w*|pluripoten\\w*|multipoten\\w*:7", "root tips?|squash:5", "mitotic index:9", "checkpoints?:5", "chromatids?:3"]),
    "3.1.2": ("Meiosis, growth and development", ["meiosis:7", "crossing over|independent assortment:6", "haploid|diploid:4", "homologous:4", "antenatal:8", "pregnan\\w*:4", "fetus|fetal|foetal:5",
                                                  "folic acid|folate:6", "alcohol consumption|smoking:4", "ultrasound|amniocentesis|chorionic villus|CVS:7", "karyotypes?:8", "growth charts?|birth weight:5", "placenta:4"]),
    "3.1.3": ("Evolution and classification", ["classif\\w*:5", "taxonom\\w*:5", "domains?|kingdoms?:4", "DNA barcoding:9", "phylogen\\w*:6", "evolution\\w*:4", "natural selection:5", "adaptations?:4",
                                               "biodiversity:5", "species richness|species evenness:6", "Simpson'?s|diversity index:7", "genetic diversity:5", "polymorphi\\w*:6", "language:3", "FOXP2:8",
                                               "binomial:5", "convergent:5"]),
    "3.2.1": ("Pathogenic microorganisms", ["pathogens?:4", "bacteri(a|um|al):2", "virus\\w*|viral:3", "fung(us|i|al)|protoctist\\w*:4", "transmission:4", "HIV:5", "tuberculosis|TB:5", "malaria:5",
                                             "incidence:6", "prevalence:7", "notifiable:8", "epidemic|pandemic:5", "agar|aseptic|culture\\w*:4", "Gram stain\\w*|Gram-?(positive|negative):7",
                                             "symptoms:2", "cholera|influenza|measles:5"]),
    "3.2.2": ("The immune system", ["immune (system|response):4", "phagocyt\\w*:6", "neutrophils?|macrophages?:5", "B cells?|T cells?|lymphocytes?:5", "antigens?:4", "antibod(y|ies):5",
                                     "plasma cells?|memory cells?:6", "secondary immune response|primary immune response:6", "active immunity|passive immunity:7", "allerg\\w*:7",
                                     "hypersensitiv\\w*:7", "histamine:5", "inflammation:4", "clonal selection|clonal expansion:6", "non-specific defences|primary defences:7", "Mantoux|ELISA:6"]),
    "3.2.3": ("Controlling communicable diseases", ["vaccin\\w*:7", "herd immunity:7", "immunisation:6", "antibiotics?:5", "antibiotic resistan\\w*:7", "resistant bacteria|MRSA:6",
                                                     "zones? of inhibition|clear zones?:5", "bactericidal|bacteriostatic:6", "antigenic variation|antigenic drift|antigenic shift:7"]),
    "3.3.1": ("Cancer and its treatment", ["cancer\\w*:6", "tumours?:6", "proto-?oncogenes?|oncogenes?:8", "tumour suppressor genes?:8", "carcinogens?:6", "epidemiolog\\w*:6", "malignant|benign:6",
                                           "chemotherapy|radiotherapy:7", "metastas\\w*:7", "biopsy|screening|mammogra\\w*:5", "BRCA\\w*:7", "p53:7"]),
    "3.3.2": ("Respiratory diseases and treatment", ["asthma:7", "chronic bronchitis|bronchitis:8", "emphysema:7", "COPD:8", "smoking|tar|cigarettes?:4", "acute|chronic:3", "inhalers?|bronchodilators?:7",
                                                     "clinical trials?:6", "double-?blind|placebo:6", "NICE:8", "plants as .{0,20}sources|medicinal plants?|plant extracts?:5", "peak flow|FEV1?:6", "lung cancer:4"]),
    "4.1.1": ("Cellular respiration", ["glycolysis:7", "link reaction:7", "Krebs cycle:7", "oxidative phosphorylation:7", "electron transport chain:6", "chemiosmo\\w*:7", "ATP synthase:5",
                                       "anaerobic respiration:6", "lactate|ethanol:4", "pyruvate:4", "acetyl ?(CoA|coenzyme A):6", "respiratory substrates?:6", "respiratory quotient|RQ:7",
                                       "respirometers?:7", "NAD|FAD:4", "mitochondri\\w*:3", "yeast:2"]),
    "4.1.2": ("Metabolism and exercise", ["exercise:4", "aerobic fitness:7", "VO2 ?max|VO₂ ?max:9", "haemoglobin:4", "oxygen dissociation curves?:8", "dissociation curves?:6", "Bohr (effect|shift):8",
                                          "myoglobin|fetal haemoglobin:6", "oxygen (deficit|debt):7", "EPOC:8", "sliding filament:8", "actin|myosin:6", "sarcomeres?:6", "muscle (fibres?|tissue):4",
                                          "creatine|blood doping|EPO|erythropoietin|steroids?:6", "athlet\\w*:3", "training:3", "heart rate:2", "lactate threshold:6"]),
    "4.2.1": ("Fertility and assisted reproduction", ["urinogenital|testes|testis|ovar(y|ies):5", "gametogenesis|oogenesis|spermatogenesis:8", "oocytes?|sperm\\w*:4", "FSH|LH|oestrogen|progesterone|testosterone:6",
                                                      "menstrual cycle:7", "fertilisation:4", "acrosome|zona pellucida|cortical:6", "pregnancy test\\w*:7", "monoclonal antibod(y|ies):5", "hCG:7",
                                                      "IVF|in vitro fertilisation|assisted reproduction:8", "infertil\\w*|fertility:6", "contracepti\\w*:6", "follicles?|corpus luteum:6"]),
    "4.2.2": ("Ageing and the reproductive system", ["menopause:9", "ageing|aging:6", "HRT|hormone replacement:8", "osteoporosis:7", "prostate:7", "erectile:7"]),
    "4.3.1": ("Photosynthesis, food production and the environment", ["photosynthesis:4", "light-?dependent|light-?independent:7", "Calvin cycle:7", "RuBP|rubisco|RUBISCO:6", "GP|TP|triose phosphate:4",
                                                                       "photolysis|photophosphorylation|photosystems?:6", "chlorophyll|pigments?:4", "chromatography|Rf:4", "Hill reaction|DCPIP:7",
                                                                       "limiting factors?:6", "compensation point:7", "nitrogen cycle|nitrogen fixation|Rhizobium|nitrif\\w*|denitrif\\w*:7", "fertilisers?:4",
                                                                       "food chains?|trophic levels?:5", "biomass:4", "efficiency of (energy|biomass) transfer|energy transfer:6", "ruminants?:7",
                                                                       "productivity|NPP|GPP:6", "succession:4", "conservation|pesticides?|eutrophication:4", "greenhouses?:4", "light intensity:3"]),
    "4.3.2": ("The impact of population increase", ["birth rate|death rate:7", "population (growth|increase|size):5", "human population:6", "demographic|age pyramids?|population pyramids?:7",
                                                    "food security:8", "deforestation|habitat loss:5", "carrying capacity:6", "life expectancy:5"]),
    "4.4.1": ("Plant reproduction", ["flower\\w*:4", "pollinat\\w*:7", "pollen:5", "anthers?|stigma|style|ovary|ovule:4", "double fertilisation:9", "seeds?:3", "germinat\\w*:5", "endosperm:6",
                                     "phytochrome:7", "photoperiod\\w*|long-?day|short-?day:6", "cereals?|wheat|rice|maize:5", "gibberellin\\w*|amylase:4", "dormancy:5"]),
    "5.1.1": ("Patterns of inheritance", ["monohybrid|dihybrid:7", "genotypes?|phenotypes?:4", "homozygo\\w*|heterozygo\\w*:5", "dominant|recessive:4", "codominan\\w*:7", "sex-?link\\w*:7",
                                          "X chromosome|Y chromosome:4", "genetic (crosses?|diagrams?):6", "pedigree:6", "gene mutations?|mutations?:4", "chromosome mutations?|non-?disjunction|aneuploid\\w*:7",
                                          "Down'?s syndrome|trisomy:6", "model organisms?|Drosophila:6", "genetic counsell\\w*:8", "chi[- ]squared|χ2|χ²:7", "epistasis|linkage:5"]),
    "5.1.2": ("Population genetics and epigenetics", ["allele frequenc\\w*:7", "Hardy\\W{0,2}Weinberg:10", "natural selection:4", "genetic drift|founder effect|bottleneck:7", "gene flow:5",
                                                      "speciation:6", "geographical isolation|reproductive isolation|allopatric|sympatric:7", "epigenetic\\w*:8", "methylat\\w*:6", "histone\\w*:6",
                                                      "amino acid sequences?:3", "selection pressure:4", "p ?\\+ ?q|2pq:6"]),
    "5.1.3": ("Gene technologies", ["PCR|polymerase chain reaction:7", "gel electrophoresis|electrophoresis:7", "SNPs?|single nucleotide polymorphism\\w*:8", "haplotypes?:8", "genetic modification|genetically modified|GM:5",
                                    "recombinant:6", "restriction (endo)?nucleases?|restriction enzymes?:6", "ligase:5", "plasmids?|vectors?:4", "gene therapy|somatic|germ ?line:7",
                                    "RNA interference|RNAi|siRNA:8", "splic\\w*|introns?|exons?:6", "post-?transcriptional:6", "DNA sequencing|genome:4", "CRISPR:7", "primers?:4"]),
    "5.2.1": ("The nervous system and brain damage", ["brain:3", "cerebrum|cerebellum|medulla|hypothalamus|cerebral cortex:6", "neurones?:3", "motor|sensory|relay:3", "resting potential:7",
                                                      "action potentials?:6", "depolari[sz]\\w*|repolari[sz]\\w*:6", "synap\\w*:6", "neurotransmitters?|acetylcholine|dopamine|serotonin:6",
                                                      "reflex\\w*:6", "MRI|fMRI|CT scans?|PET|brain scans?:7", "spinal cord:5", "stroke|brain damage:5", "drugs?:2", "dependency|addiction:6",
                                                      "myelin\\w*|saltatory|nodes? of Ranvier:6", "sodium ions?|potassium ions?:4"]),
    "5.2.2": ("Monitoring visual function", ["eyes?:4", "retina\\w*:6", "rods?|cones?:5", "rhodopsin|iodopsin:7", "lens|cornea|iris|pupil:5", "fovea|blind spot:6", "visual acuity:7", "colour vision:6",
                                             "optic nerve:5", "light intensit\\w*:2", "visual field|eye test:6"]),
    "5.2.3": ("Ageing and the nervous system", ["Alzheimer\\w*:9", "dementia:8", "ageing|aging:5", "macular degeneration|glaucoma|cataracts?:7", "plaques|tangles|amyloid|tau:7", "reaction time:5", "hearing loss:6"]),
    "5.3.1": ("Principles of homeostasis", ["homeosta\\w*:7", "negative feedback|positive feedback:6", "thermoregulat\\w*|body temperature|core temperature:6", "hypothermia|hyperthermia:7",
                                            "thyroxine|thyroid:7", "TSH|TRH:7", "heart rate:3", "autonomic|sympathetic|parasympathetic:5", "vasodilation|vasoconstriction|shivering|sweat\\w*:5",
                                            "endotherm\\w*|ectotherm\\w*:6", "hypothalamus:3"]),
    "5.3.2": ("Blood glucose and diabetes", ["blood glucose:6", "insulin:6", "glucagon:7", "islets? of Langerhans|alpha cells?|beta cells?|β cells?:7", "diabet\\w*:7", "Type [12I]:5",
                                             "glucose tolerance test:8", "fasting blood glucose:8", "HbA1c:8", "glycogen\\w*:4", "pancreas:5"]),
    "5.3.3": ("Kidney functions and malfunctions", ["kidneys?:5", "nephrons?:6", "glomerul\\w*:6", "Bowman'?s capsule:7", "ultrafiltration|selective reabsorption:7", "loop of Henle:7", "collecting duct:6",
                                                    "ADH|antidiuretic:7", "osmoregulat\\w*:7", "urea|urine:4", "dialysis|haemodialysis|peritoneal:8", "kidney (failure|transplant)|transplant\\w*:6",
                                                    "erythropoietin|EPO:3", "creatinine:6", "excret\\w*:4"]),
}

PRACTICAL = "1.1"

# AS Level (H022) covers modules 1 to 3 only.
PAPER_TOPICS = {**{code: set(MODULES) for code in ("H422/01", "H422/02", "H422/03")},
                **{code: {"1", "2", "3"} for code in ("H022/01", "H022/02")}}

# Marks tokens the print does not give as text: (paper, session) -> [(page, y, marks)].
EXTRA_MARKS = {
    ("H422/01", "Sample assessment papers"): [(13, 746, 1)],   # 21: its "[1]" is drawn, not text
}

PAPER_TOTALS = {"H422/01": 110, "H422/02": 100, "H422/03": 60, "H022/01": 70, "H022/02": 70}

TOPICS = {code: terms for code, (_, terms) in SECTIONS.items()}


def topic_of(code):
    return code.split(".")[0]


def spec_nodes():
    """The bank outline's sections for questionBankSpecData, keyed by module title."""
    out = {"practical skills": [{"title": "Practical skills assessed in a written examination", "code": "1.1"}]}
    for module, title in MODULES.items():
        if module == "1":
            continue
        out[title.lower().replace(",", "")] = [
            {"title": gt, "code": g, "children": [{"title": t, "code": c} for c, (t, _) in SECTIONS.items() if c.startswith(g + ".")]}
            for g, gt in GROUPS.items() if g.split(".")[0] == module]
    return out


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)

# the June 2017 H022/02 scheme prints 4(b)'s parts as plain "(i)", "(ii)" under 4(a)'s levels table
SCHEME_ALIASES = {("H022/02", "June 2017"): {"4(a)(i)": "4(b)(i)", "4(a)(ii)": "4(b)(ii)"}}
