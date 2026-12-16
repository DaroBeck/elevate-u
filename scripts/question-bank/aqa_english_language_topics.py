"""AQA GCSE English Language 8700: each question of a paper assesses one skill, so its paper and number
file it (1.1.2 is Paper 1 question 2, language analysis). The codes are ElevateU's, under the
specification's four sections.

AQA withholds some reading sources for copyright: the reading questions on a source that is not
printed cannot be answered, so they stay out of the bank (WITHHELD); the paper's writing task stays."""

TOPICS = {}

SKILLS = {
    "1": {"1": "1.1.1", "2": "1.1.2", "3": "1.1.3", "4": "1.1.4", "5": "1.2"},
    "2": {"1": "2.1.1", "2": "2.1.2", "3": "2.1.3", "4": "2.1.4", "5": "2.2"},
}

TITLES = {
    "1.1": ("Reading fiction", ["Identifying information (Q1)", "Language analysis (Q2)", "Structure analysis (Q3)", "Critical evaluation (Q4)"]),
    "1.2": ("Description or narrative", []),
    "2.1": ("Reading and comparing non-fiction viewpoints", ["True statements (Q1)", "Summarising differences (Q2)", "Language analysis (Q3)", "Comparing viewpoints (Q4)"]),
    "2.2": ("Writing to present a viewpoint", []),
}


def section_code(code, q, **_):
    return SKILLS[code.split("/")[1][0]][str(int(q))]


# Reading questions whose source AQA did not reproduce (the insert says so), by paper.
PAPER1_READING = {"1", "2", "3", "4"}
WITHHELD = {
    ("8700/1", "June 2022"): PAPER1_READING,
    ("8700/1", "November 2022"): PAPER1_READING,
    ("8700/1", "November 2023"): PAPER1_READING,
    ("8700/1", "November 2025"): PAPER1_READING,
    ("8700/2", "November 2025"): {"1", "2", "4"},      # Source A withheld; question 3 is on Source B
}


BOOKLET_RUNS = True     # a source runs on over pages with no heading of their own


def booklet_labels(text):
    """Paper 2 names its sources ("Source A", "Source B"); Paper 1 has one, "the source"."""
    import re
    found = {f"Source {x}" for m in re.finditer(r"\bSources?\s+([AB])((?:\s*(?:,|and)\s*(?:Source\s+)?[AB]\b)*)", text)
             for x in [m.group(1)] + re.findall(r"\b([AB])\b", m.group(2))}
    if not found and re.search(r"\bthe (?:whole of the )?source\b|\bpart of the source\b|\bof the source\b|\bthis extract\b|\bfrom lines? \d+", text, re.I):
        found = {"Source A"}
    return found
