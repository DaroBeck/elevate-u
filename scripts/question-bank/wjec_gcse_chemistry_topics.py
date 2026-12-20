"""WJEC GCSE Chemistry (3410, Wales) sections, numbered as the specification
numbers them ("1.1" ... "2.6"), each with the words that file a question under
it (see gcse_chemistry_terms). Terms are regular expressions; "term:3" weighs a
term 3.

Unit 1 papers (3410U10, 3410UA0) assess sections 1.1-1.6 and Unit 2 papers
(3410U20, 3410UB0, and the 2022 contingency papers 3410U40, 3410UD0) sections
2.1-2.6. Parts with a practical skill are also filed under P (Practical skills).
"""
import json
import sys

from gcse_chemistry_terms import terms

UNITS = {
    "1": "Unit 1 · Chemical Substances, Reactions and Essential Resources",
    "2": "Unit 2 · Chemical Bonding, Application of Chemical Reactions and Organic Chemistry",
}

SECTIONS = {
    "1.1": ("The nature of substances and chemical reactions", terms(
        "4.1.1.1", "4.1.1.2", "4.2.2.2", "4.3.1.1", "4.3.1.2", "4.3.1.3", "4.3.2.1", "4.3.2.2", "4.3.2.4", "4.8.1.3", "4.8.2", extra=[
            "percentage composition:6", "empirical formula|formula of (the|a) compound:5", "reacting mass\\w*:5", "balanced (symbol )?equation:4",
            "ionic compounds?:2", "formulae? of:3"])),
    "1.2": ("Atomic structure and the Periodic Table", terms(
        "4.1.1.3", "4.1.1.4", "4.1.1.5", "4.1.1.6", "4.1.1.7", "4.1.2", "4.8.3.1", "4.8.3.4", extra=[
            "alkali metals?:6", "halogens?:6", "noble gases:6"])),
    "1.3": ("Water", terms("4.10.1.2", extra=[
        "hard water|hardness:7", "temporary hardness|permanent hardness:8", "soap|scum|lather:6", "ion[- ]exchange:6", "boiler|kettle|limescale:5",
        "desalination:7", "fluorid\\w*:7", "solubility( curves?)?:6", "saturated solution:5", "water (supply|treatment):5", "sedimentation:4",
        "distillation:3", "chlorination:5"])),
    "1.4": ("The ever-changing Earth", terms("4.9", extra=[
        "plate tectonics|tectonic plates?:8", "Wegener:9", "continental drift:8", "crust|mantle|(inner|outer) core:5",
        "plate boundar\\w*:7", "earthquakes?|volcan\\w*:4", "convection currents?:5", "fractional distillation of (liquid )?air:6"])),
    "1.5": ("Rate of chemical change", terms("4.6.1", extra=[
        "enzymes?:4", "gas syringe:5", "disappearing cross:6", "sodium thiosulfate:5", "marble chips:5"])),
    "1.6": ("Limestone", terms(extra=[
        "limestone:8", "quicklime:8", "slaked lime:8", "calcium carbonate:6", "calcium oxide:6", "calcium hydroxide:6", "thermal decomposition:6",
        "metal carbonates?:4", "cement|concrete|mortar:5", "quarr\\w*:7", "lime ?water:3", "neutralis\\w* (soil|acid soil|lakes):5"])),
    "2.1": ("Bonding, structure and properties", terms("4.2.1", "4.2.2.3", "4.2.2.4", "4.2.2.6", "4.2.2.7", "4.2.2.8", "4.2.3", "4.2.4", extra=[
        "smart materials?:7", "shape memory|thermochromic|photochromic|hydrogels?:7"])),
    "2.2": ("Acids, bases and salts", terms("4.4.2", "4.3.4", "4.8.3.3", "4.8.3.5", extra=[
        "insoluble salts?:6", "precipitat\\w*:3", "mol ?/ ?dm ?3|mol dm[-−] ?3:4"])),
    "2.3": ("Metals and their extraction", terms("4.4.1", "4.4.3", "4.1.3", "4.10.3.2", "4.8.3.2", extra=[
        "blast furnace:7", "titanium:5", "electrolysis of water:6", "copper\\(II\\) chloride:4"])),
    "2.4": ("Chemical reactions and energy", terms("4.5.1")),
    "2.5": ("Crude oil, fuels and organic chemistry", terms("4.7", "4.9.3", extra=[
        "fire triangle:8", "isomers?|isomerism:7", "potassium dichromate:8", "hydrogen as a fuel:6", "energy (per|released per) gram:6",
        "alcoholic drinks?:5", "plastics?:3", "PTFE|poly\\(tetrafluoroethene\\)|PVC:4"])),
    "2.6": ("Reversible reactions, industrial processes and important chemicals", terms("4.6.2", "4.10.4", extra=[
        "Contact process:8", "sulfuric acid:4", "dehydrating agent:7", "ammonium (sulfate|nitrate):5", "test for ammonia|damp red litmus:6",
        "eutrophication:6", "ammonium ions?|NH4\\+:5"])),
}

PRACTICAL = "P"

PAPER_TOPICS = {code: {"1"} for code in ("3410U10", "3410UA0")} | {code: {"2"} for code in ("3410U20", "3410UB0", "3410U40", "3410UD0")}

TOPICS = {code: t for code, (_, t) in SECTIONS.items()}


def topic_of(code):
    return code.split(".")[0]


def spec_nodes(unit3="Unit 3 · Practical Assessment"):
    """The bank outline's topics, keyed by the course overview's unit titles."""
    out = {key(title): [{"code": s, "title": t} for s, (t, _) in SECTIONS.items() if topic_of(s) == u] for u, title in UNITS.items()}
    out[key(unit3)] = [{"code": PRACTICAL, "title": "Practical skills"}]
    return out


def key(title):
    return " ".join("".join(c if c.isalnum() else " " for c in title.lower()).split())


REPLACE = [key(t) for t in UNITS.values()]


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)
