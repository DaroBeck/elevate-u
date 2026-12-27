"""CCEA GCSE Mathematics additions to the AQA 8300 keyword table (aqa_maths_topics).

The skill codes are the same (src/lib/questionBankFurtherMaths.ts,
gcseMathsQuestionBankDetails), less Vectors (G3), which CCEA's GCSE does not
examine: no paper from 2018 to 2025 asks about one. CCEA words a few things its
own way, and sets more questions in an everyday setting (a timetable, a table of
prices, compass directions), so it has more terms of its own.
"""
import re

LEAVE_OUT = ("G3.",)

# Extra terms, as in aqa_maths_topics.TOPICS: {code: ["term", "term:3"]}.
EXTRA_TERMS = {
    "N1.1": ["binary( number)?:7", "decimal form:4", "base (2|two|10|ten):6", "day of the week:5", "in figures|in words:5",
             "which shop:4", "cheaper:3", "by how much:2", "more expensive:3", "how old:2", "years old:3", "born:2",
             "deposit:3", "each week:2", "per week:2", "points:1", "scored?:1", "lowest (total )?score:3", "difference between the scores:4",
             "fill in the blanks:1", "3 \\+ 4 × 5|BIDMAS:5", "written as \\d+ \\+ \\d+:5", "increase the number|decrease the number:5"],
    "N1.3": ["√ ?\\d+(\\.\\d+)? ?\\+:3", "can equal:2", "square root:4"],
    "N1.4": ["[a-z] ?\\d+ ?[×÷] ?[a-z] ?\\d+ ?= ?[a-z]:6", "value of a:2", "\\(−2\\)−2|\\(-2\\)-2:6", "\\d+–\\d|\\d+−\\d:2", "zero power|power of zero:6"],
    "N1.5": ["irrational:7", "rational:4"],
    "N2.2": ["what percentage:6", "\\d+ out of \\d+:3", "best result|best mark:4"],
    "N2.3": ["of the (children|customers|teachers|pupils|adults|guests):4", "the rest:2", "increase .{0,40}by \\d+ ?\\d* ?(%|/):3", "pay by (card|cash|cheque):3"],
    "N3.2": ["°C:3", "thermometer:5", "scale reads|reading on the scale:5", "temperature shown:5"],
    "R1.2": ["(North|South|East|West)( (East|West))? of:6", "compass:6", "correct direction:6"],
    "R2.4": ["per dive|per hour|per day:3", "oysters per:4", "fixed charge:4", "hire fee:5"],
    "A3.1": ["twice as old:6", "sum of their ages:6", "\\d+ more than \\w+\\. Together:6", "together they have:5"],
    "P2.1": ["menu:3", "three courses:5", "different (meals|combinations|outfits):6", "how many (different )?(ways|combinations):6"],
    "S1.2": ["the (chart|table|graph) shows:3", "rainy days:3", "driest|wettest:3", "based on the information:3", "information about .{0,30}cameras:3",
             "battery life:2", "write down the name of the:3"],
}

# A part whose mark scheme works it out with Pythagoras or trigonometry ("cos P = 5.4 ÷ 13",
# "AC² = 6² + 6²" read as "AC2 = 62 + 62") is that, whatever its wording names.
SCHEME_SIGNALS = [
    (re.compile(r"\b(sin|cos|tan)\s*(?:-1|⁻¹)?\s*\(?\s*(\d|[A-Zθx]\b)"), "G2.3"),
    (re.compile(r"sine rule|cosine rule|Pythagoras", re.I), "G2.3"),
    (re.compile(r"\b[A-Z]{1,2}\s*2\s*=\s*\d+(?:\.\d+)?\s*2\s*[+−–-]\s*\d+(?:\.\d+)?\s*2\b"), "G2.3"),
]

# A part no term names that asks for a calculation is the four operations.
FALLBACK = "N1.1"

# Parts whose wording names no topic keyword, filed by reading the question:
# (paper, session, part) -> codes.
TOPIC_OVERRIDES = {}

# Marks tokens the print does not give as text: (paper, session) -> [(page, y, marks)].
EXTRA_MARKS = {}

# A part the question paper prints with a mark its scheme and cover total disagree with:
# (paper, session) -> {part: marks}.
MARK_FIXES = {}
