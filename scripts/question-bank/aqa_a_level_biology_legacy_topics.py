"""AQA's legacy AS and A Level Biology (2410: BIOL1, BIOL2, BIOL4, BIOL5) for the question bank:
its questions filed under the current specification's topics (aqa_a_level_biology_topics), so the
legacy papers share the course's one outline, and split by aqa_legacy_split, which reads the
legacy layout (bold "1 (a) (i)" labels, "(2 marks)" tokens, the "Question | Marking Guidance"
scheme tables, Unit 5's either/or essay). Topic tags are ElevateU's estimates, not AQA's."""

from aqa_a_level_biology_topics import TOPICS  # noqa: F401  (the builder reads it from here)
from aqa_legacy_split import split_paper, split_scheme  # noqa: F401

AS = ["3.1", "3.2", "3.3", "3.4"]
ALL = AS + ["3.5", "3.6", "3.7", "3.8"]

# BIOL1 (Biology and disease) and BIOL2 (The variety of living organisms) cover the current AS
# content; BIOL4 (Populations and environment) and BIOL5 (Control in cells and in organisms)
# the A2 content, drawing on AS knowledge ("synoptic"), which counts at half weight. The EMPA
# written tests (BIO3X, BIO6X) ask about an investigation set in any of their level's topics.
PAPER_TOPICS = {"BIOL1": AS, "BIOL2": AS, "BIOL4": ALL, "BIOL5": ALL, "BIO3X": AS, "BIO6X": ALL}
PRIMARY = {"BIOL4": ["3.5", "3.7"], "BIOL5": ["3.6", "3.8"]}
PAPER_TOTALS = {"BIOL1": 60, "BIOL2": 85, "BIOL4": 75, "BIOL5": 100}
PRACTICAL = None


def topic_of(code):
    return ".".join(code.split(".")[:2])
