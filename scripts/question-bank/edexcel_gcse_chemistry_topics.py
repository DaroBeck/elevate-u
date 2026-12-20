"""Pearson Edexcel GCSE Chemistry (1CH0) topics, divided into ElevateU's own
sections ("1.1" ... "9.7") of the specification's nine topics, each with a
learner-facing title and the words that file a question under it (see
gcse_chemistry_terms). Terms are regular expressions; "term:3" weighs a term 3.

Paper 1 assesses topics 1-5 and Paper 2 topics 1 and 6-9.
"""
import json
import sys

from gcse_chemistry_terms import terms

SECTIONS = {
    # Topic 1 Key concepts in chemistry
    "1.1": ("Atomic structure and isotopes", terms("4.1.1.3", "4.1.1.4", "4.1.1.5", "4.1.1.6")),
    "1.2": ("The periodic table and electronic configurations", terms("4.1.1.7", "4.1.2.1", "4.1.2.2", "4.1.2.3")),
    "1.3": ("Ionic bonding and ionic compounds", terms("4.2.1.2", "4.2.1.3", "4.2.2.3", extra=[
        "formulae? of (the )?ions?:5", "cations?|anions?:4", "sulfate|nitrate|hydroxide|carbonate|ammonium ions?:2"])),
    "1.4": ("Covalent bonding and simple molecules", terms("4.2.1.4", "4.2.2.4")),
    "1.5": ("Giant covalent structures and forms of carbon", terms("4.2.2.6", "4.2.3")),
    "1.6": ("Metals and comparing types of structure", terms("4.2.1.1", "4.2.1.5", "4.2.2.8", extra=[
        "types? of (structure|substance|bonding):5", "simple molecular:4", "giant (ionic|covalent|metallic):3"])),
    "1.7": ("Formulae, equations and conservation of mass", terms("4.1.1.1", "4.2.2.2", "4.3.1.1", "4.3.1.3", extra=[
        "balanced equation:4", "ionic equation:3", "state symbols?:5"])),
    "1.8": ("Relative masses, empirical formulae and moles", terms("4.3.1.2", "4.3.2.1", "4.3.2.2", "4.3.2.3", "4.3.2.4", "4.3.2.5", extra=[
        "empirical formula:7", "molecular formula:4", "reacting mass\\w*:5", "g ?dm ?[-−]? ?3:3"])),
    # Topic 2 States of matter and mixtures
    "2.1": ("States of matter", terms("4.2.2.1", extra=["melting|boiling|freezing|condens\\w*|sublim\\w*:2", "arrangement of (the )?particles:5"])),
    "2.2": ("Pure substances, mixtures and separating them", terms("4.8.1.1", "4.1.1.2", extra=[
        "Liebig condenser|condenser:4", "filtrate|residue:4", "separat\\w* (the )?mixture:5"])),
    "2.3": ("Chromatography", terms("4.8.1.3", extra=["paper chromatography:7", "spots?:2", "dyes?|inks?|food colourings?:3"])),
    "2.4": ("Drinking water", terms("4.10.1.2", extra=["sedimentation:4", "chlorination:5", "sea ?water:3", "distilled water:4"])),
    # Topic 3 Chemical changes
    "3.1": ("Acids, alkalis and pH", terms("4.4.2.4", "4.4.2.6", extra=[
        "hydrogen ions?|H\\+:4", "hydroxide ions?|OH[-−]:4", "dilute|concentrated:2", "indicators?|litmus|methyl orange|phenolphthalein:3"])),
    "3.2": ("Neutralisation and making salts", terms("4.4.2.1", "4.4.2.2", "4.4.2.3", extra=[
        "insoluble salts?:6", "precipitat\\w*:3", "solubility rules?|soluble|insoluble:2", "pure,? dry (sample|crystals):6",
        "titration:2"])),
    "3.3": ("Electrolysis", terms("4.4.3", extra=["copper electrodes:5", "purif\\w* copper:4", "inert electrodes?:5"])),
    # Topic 4 Extracting metals and equilibria
    "4.1": ("Reactivity and displacement", terms("4.4.1.1", "4.4.1.2", "4.4.1.4")),
    "4.2": ("Extracting metals, recycling and life cycle assessment", terms("4.4.1.3", "4.10.1.4", "4.10.2", extra=[
        "unreactive metals?:3", "native|found uncombined:4"])),
    "4.3": ("Reversible reactions and dynamic equilibrium", terms("4.6.2.1", "4.6.2.2", "4.6.2.3", "4.10.4.1", extra=[
        "dynamic equilibrium:7"])),
    # Topic 5 Separate chemistry 1
    "5.1": ("Transition metals, corrosion and alloys", terms("4.1.3", "4.10.3.1", "4.10.3.2", extra=["electroplat\\w*:6", "oxygen and water:3"])),
    "5.2": ("Yield, atom economy, titrations and molar volume", terms("4.3.3", "4.3.4", "4.3.5", "4.4.2.5")),
    "5.3": ("Equilibria and fertilisers", terms("4.6.2.4", "4.6.2.5", "4.6.2.6", "4.6.2.7", "4.10.4.2", extra=[
        "Contact process:7", "sulfuric acid:3", "vanadium( ?\\(V\\))? oxide:6", "sulfur (di|tri)oxide:3"])),
    "5.4": ("Chemical cells and fuel cells", terms("4.5.2")),
    # Topic 6 Groups in the periodic table
    "6.1": ("Group 1: the alkali metals", terms("4.1.2.5")),
    "6.2": ("Group 7: the halogens", terms("4.1.2.6", extra=["hydrogen halides?|hydrogen chloride:5"])),
    "6.3": ("Group 0: the noble gases", terms("4.1.2.4", extra=["inert:4", "balloons|light bulbs|filament:3"])),
    # Topic 7 Rates of reaction and energy changes
    "7.1": ("Rates of reaction", terms("4.6.1.1", "4.6.1.2", "4.6.1.3", extra=[
        "gas syringe:5", "disappearing cross:7", "sodium thiosulfate:6", "marble chips:5", "loss in mass:3"])),
    "7.2": ("Catalysts", terms("4.6.1.4")),
    "7.3": ("Heat energy changes", terms("4.5.1", extra=["temperature change:3", "heat energy:3"])),
    # Topic 8 Fuels and Earth science
    "8.1": ("Hydrocarbons and crude oil", terms("4.7.1.1", "4.7.1.2", "4.7.1.3", extra=[
        "petrol|kerosene|diesel( oil)?|fuel oil|bitumen|gases:3", "homologous series:6", "finite|non-renewable:3"])),
    "8.2": ("Combustion and pollutants", terms("4.9.3", extra=[
        "incomplete combustion:7", "complete combustion:5", "hydrogen as a fuel:6", "soot|carbon particles:4"])),
    "8.3": ("Cracking", terms("4.7.1.4")),
    "8.4": ("The atmosphere and climate change", terms("4.9.1", "4.9.2")),
    # Topic 9 Separate chemistry 2
    "9.1": ("Tests for ions and gases", terms("4.8.2", "4.8.3.1", "4.8.3.2", "4.8.3.3", "4.8.3.4", "4.8.3.5", extra=[
        "ammonium ions?:5", "damp red litmus:6", "test for ammonia:6"])),
    "9.2": ("Instrumental methods of analysis", terms("4.8.3.6", "4.8.3.7")),
    "9.3": ("Alkanes and alkenes", terms("4.7.2.1", "4.7.2.2", extra=["saturated:4", "structural formulae?|displayed formulae?:3"])),
    "9.4": ("Polymers", terms("4.7.3", extra=["biodegradable:5", "polyesters?:4", "disposal of polymers:6", "landfill|incinerat\\w*:2"])),
    "9.5": ("Alcohols and carboxylic acids", terms("4.7.2.3", "4.7.2.4", extra=["yeast:4", "combustion of alcohols:6", "spirit burner:4"])),
    "9.6": ("Nanoparticles", terms("4.2.4")),
    "9.7": ("Bulk and surface properties of materials", terms("4.10.3.3", extra=["composites?:5", "properties of materials:4"])),
}

TOPIC_TITLES = {
    "1": "Key concepts in chemistry", "2": "States of matter and mixtures", "3": "Chemical changes",
    "4": "Extracting metals and equilibria", "5": "Separate chemistry 1", "6": "Groups in the periodic table",
    "7": "Rates of reaction and energy changes", "8": "Fuels and Earth science", "9": "Separate chemistry 2",
}

PAPER_TOPICS = {
    "1CH0/1F": {"1", "2", "3", "4", "5"}, "1CH0/1H": {"1", "2", "3", "4", "5"},
    "1CH0/2F": {"1", "6", "7", "8", "9"}, "1CH0/2H": {"1", "6", "7", "8", "9"},
}

TOPICS = {code: t for code, (_, t) in SECTIONS.items()}


def spec_nodes():
    """The bank outline's sections for questionBankSpecData/gcse.json."""
    return {title.lower().replace(",", ""): [{"code": code, "title": t} for code, (t, _) in SECTIONS.items() if code.split(".")[0] == topic]
            for topic, title in TOPIC_TITLES.items()}


if __name__ == "__main__":
    json.dump(spec_nodes(), sys.stdout, indent=1, ensure_ascii=False)
