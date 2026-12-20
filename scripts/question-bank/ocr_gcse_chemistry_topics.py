"""OCR GCSE (9-1) Chemistry A (Gateway Science, J248) sub-topics, numbered as
the specification numbers them ("C1.1" ... "C6.3"), each with the words that
file a question under it (see gcse_chemistry_terms). Terms are regular
expressions; "term:3" weighs a term 3.

Papers 01 and 03 assess topics C1-C3; papers 02 and 04 assess C4-C6 and assume
knowledge of C1-C3 (PRIMARY). Parts with a practical skill are also filed under
C7 (Practical skills).
"""
import json
import sys

from gcse_chemistry_terms import terms

TOPIC_TITLES = {
    "C1": "Particles", "C2": "Elements, compounds and mixtures", "C3": "Chemical reactions",
    "C4": "Predicting and identifying reactions and products", "C5": "Monitoring and controlling reactions",
    "C6": "Global challenges",
}

SECTIONS = {
    "C1.1": ("The particle model", terms("4.2.2.1", extra=["particle model:7", "arrangement of (the )?particles:5", "changes? of state:5",
                                                           "physical change:4", "chemical change:3"])),
    "C1.2": ("Atomic structure", terms("4.1.1.3", "4.1.1.4", "4.1.1.5", extra=["Dalton:7"])),
    "C2.1": ("Purity and separating mixtures", terms("4.8.1", "4.1.1.2", "4.3.1.2", extra=[
        "empirical formula:6", "Rf values?:6", "thin[- ]layer|gas chromatography:6", "stationary phase:5"])),
    "C2.2": ("Bonding", terms("4.1.1.7", "4.1.2.1", "4.1.2.2", "4.1.2.3", "4.2.1", extra=["ball and stick|displayed formula:3"])),
    "C2.3": ("Properties of materials", terms("4.2.2.3", "4.2.2.4", "4.2.2.5", "4.2.2.6", "4.2.2.7", "4.2.2.8", "4.2.3", "4.2.4")),
    "C3.1": ("Introducing chemical reactions", terms("4.1.1.1", "4.2.2.2", "4.3.1.1", "4.3.1.3", "4.3.2.1", "4.3.2.2", "4.3.2.3", "4.3.2.4",
                                                      extra=["half equations?:3", "ionic equations?:4"])),
    "C3.2": ("Energetics", terms("4.5.1")),
    "C3.3": ("Types of chemical reactions", terms("4.4.1.1", "4.4.1.4", "4.4.2.1", "4.4.2.2", "4.4.2.3", "4.4.2.4", "4.4.2.6",
                                                  extra=["redox:6", "hydrogen ions?|H\\+:3"])),
    "C3.4": ("Electrolysis", terms("4.4.3", extra=["inert electrodes?:5", "copper electrodes?:4"])),
    "C4.1": ("Predicting chemical reactions", terms("4.1.2.4", "4.1.2.5", "4.1.2.6", "4.1.3", "4.4.1.2")),
    "C4.2": ("Identifying the products of chemical reactions", terms("4.8.2", "4.8.3")),
    "C5.1": ("Monitoring chemical reactions", terms("4.3.2.5", "4.3.3", "4.3.4", "4.3.5", "4.4.2.5")),
    "C5.2": ("Controlling reactions", terms("4.6.1", extra=["gas syringe:5", "disappearing cross:6", "sodium thiosulfate:5"])),
    "C5.3": ("Equilibria", terms("4.6.2")),
    "C6.1": ("Improving processes and products", terms("4.4.1.3", "4.10.1.4", "4.10.2", "4.10.3", "4.10.4", "4.5.2", extra=[
        "biological methods? of (metal )?extraction:6", "Contact process:6"])),
    "C6.2": ("Organic chemistry", terms("4.7", extra=["homologous series:6", "functional groups?:4"])),
    "C6.3": ("Interpreting and interacting with earth systems", terms("4.9", "4.10.1.2", "4.10.1.3", extra=["incomplete combustion:5"])),
}

PRACTICAL = "C7"

PAPER_TOPICS = {
    "J248/01": {"C1", "C2", "C3"}, "J248/03": {"C1", "C2", "C3"},
    "J248/02": set(TOPIC_TITLES), "J248/04": set(TOPIC_TITLES),
}
PRIMARY = {"J248/02": {"C4", "C5", "C6"}, "J248/04": {"C4", "C5", "C6"}}

TOPICS = {code: t for code, (_, t) in SECTIONS.items()}


def topic_of(code):
    return code[:2]


def spec_nodes():
    """The bank outline's topics, keyed by the course overview's topic titles."""
    key = lambda title: " ".join("".join(c if c.isalnum() else " " for c in title.lower()).split())
    out = {key(title): [{"code": s, "title": t} for s, (t, _) in SECTIONS.items() if s[:2] == c] for c, title in TOPIC_TITLES.items()}
    out["practical skills"] = [{"code": PRACTICAL, "title": "Practical skills"}]
    return out


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)
