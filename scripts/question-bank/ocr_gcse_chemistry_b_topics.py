"""OCR GCSE (9-1) Chemistry B (Twenty First Century Science, J258) sections, as
the specification numbers them ("C1.1" ... "C6.4"), each with the words that
file a question under it (see gcse_chemistry_terms). Terms are regular
expressions; "term:3" weighs a term 3.

Every paper may assess every chapter. C7 (Ideas about Science) is filed only
on its own strong wording; parts with a practical skill are also filed under
C8 (Practical skills).
"""
import json
import sys

from gcse_chemistry_terms import terms

CHAPTERS = {
    "C1": "Air and water", "C2": "Chemical patterns", "C3": "Chemicals of the natural environment",
    "C4": "Material choices", "C5": "Chemical analysis", "C6": "Making useful chemicals",
}

SECTIONS = {
    "C1.1": ("How has the Earth’s atmosphere changed over time, and why?", terms("4.9.1")),
    "C1.2": ("Why are there temperature changes in chemical reactions?", terms("4.5.1")),
    "C1.3": ("What is the evidence for climate change, why is it occurring?", terms("4.9.2", "4.9.3", extra=[
        "incomplete combustion:5", "ice cores?:6", "peer review\\w*:2"])),
    "C1.4": ("How can scientists help improve the supply of potable water?", terms("4.10.1.2", "4.10.1.3", extra=[
        "desalination:6", "reverse osmosis:6", "ground ?water|reservoirs?|aquifers?:4", "fluorid\\w*:4"])),
    "C2.1": ("How have our ideas about atoms developed over time?", terms("4.1.1.3", "4.1.1.4", "4.1.1.5", "4.1.1.6", extra=["Dalton:7"])),
    "C2.2": ("What does the Periodic Table tell us about the elements?", terms("4.1.1.7", "4.1.2.1", "4.1.2.2", "4.1.2.4", "4.1.2.5", "4.1.2.6")),
    "C2.3": ("How do metals and non-metals combine to form compounds?", terms("4.1.2.3", "4.2.1.1", "4.2.1.2", "4.2.1.3", "4.2.1.4", "4.2.2.3")),
    "C2.4": ("How are equations used to represent chemical reactions?", terms("4.1.1.1", "4.2.2.2", "4.3.1.1", "4.4.1.4", extra=[
        "balanced (symbol )?equation:5", "half equations?:5", "ionic equations?:5"])),
    "C2.5": ("What are the properties of the transition metals?", terms("4.1.3")),
    "C3.1": ("How are the atoms held together in a metal?", terms("4.2.1.5", "4.2.2.7", "4.2.2.8")),
    "C3.2": ("How are metals with different reactivities extracted?", terms("4.4.1.1", "4.4.1.2", "4.4.1.3", "4.10.1.4")),
    "C3.3": ("What are electrolytes and what happens during electrolysis?", terms("4.4.3")),
    "C3.4": ("Why is crude oil important as a source of new materials?", terms("4.7.1", "4.7.2.1", extra=["homologous series:5"])),
    "C4.1": ("How is data used to choose a material for a particular use?", terms("4.10.3.2", "4.10.3.3", extra=[
        "properties? (of|for) .{0,20}(use|material):3", "tensile strength|stiffness|hardness|toughness|density:4", "choose (a|the) material:6"])),
    "C4.2": ("What are the different types of polymers?", terms("4.7.3", "4.2.2.5", "4.7.2.2", extra=["cross-?links?:5", "plasticisers?:5"])),
    "C4.3": ("How do bonding and structure affect properties of materials?", terms("4.2.2.4", "4.2.2.6", "4.2.3", "4.2.1.4")),
    "C4.4": ("What are nanoparticles and how are they used?", terms("4.2.4")),
    "C4.5": ("What happens to products at the end of their useful lives?", terms("4.10.2", "4.10.1.1", extra=["landfill:5", "incinerat\\w*:5"])),
    "C5.1": ("How are the amounts of substances in reactions calculated?", terms("4.3.1.2", "4.3.1.3", "4.3.2.1", "4.3.2.2", "4.3.2.3", "4.3.2.4", extra=[
        "empirical formula:5"])),
    "C5.2": ("How are the purity and the identities of substances checked?", terms("4.8.1", "4.1.1.2", "4.8.2", "4.8.3", extra=[
        "Rf values?:6", "thin[- ]layer chromatography|TLC:6", "melting point:3"])),
    "C5.3": ("How do chemists find the composition of unknown samples?", terms("4.8.3", extra=["precipitat\\w*:3"])),
    "C5.4": ("How are the amounts in solution measured?", terms("4.3.2.5", "4.3.4", "4.4.2.5", extra=["standard solution:6", "volumetric flask:5"])),
    "C6.1": ("How do chemists make useful products from acids?", terms("4.4.2.1", "4.4.2.2", "4.4.2.3", "4.4.2.4", "4.4.2.6", extra=[
        "pure,? dry (sample|crystals):5", "salts?:2"])),
    "C6.2": ("How do chemists control the rate of reactions?", terms("4.6.1", extra=["gas syringe:5", "disappearing cross:6"])),
    "C6.3": ("What factors affect the yield of chemical reactions?", terms("4.6.2", "4.3.3")),
    "C6.4": ("How are chemicals made on an industrial scale?", terms("4.10.4", "4.3.5", extra=[
        "industrial scale:6", "feedstocks?:5", "sustainab\\w*:3", "Contact process:5"])),
}

IDEAS = "C7"
IDEAS_TERMS = ["peer review\\w*:8", "correlat\\w*:4", "cause:2", "hypothes[ie]s:4", "\\bmodels?\\b:3", "risks?:2", "ethical:2", "outliers?:4",
               "repeatab\\w*|reproducib\\w*:4", "sample size:4", "scientists? (disagree|accept\\w*):5", "evidence:1", "theory:2", "uncertaint\\w*:3"]
PRACTICAL = "C8"

PAPER_TOPICS = {f"J258/0{n}": set(CHAPTERS) | {IDEAS} for n in (1, 2, 3, 4)}

TOPICS = {code: t for code, (_, t) in SECTIONS.items()} | {IDEAS: IDEAS_TERMS}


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
